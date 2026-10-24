#!/usr/bin/env bash
# Requires the coordinator's exclusive production slot. No app compilation.
set -euo pipefail
artifacts=$(realpath "${1:?Usage: bash scripts/deploy-image.sh ARTIFACT_DIRECTORY [root@host]}")
host=${2:-root@134.209.222.77}
ssh_options=(-o BatchMode=yes -o StrictHostKeyChecking=yes)
(cd "$artifacts" && sha256sum -c spyfall-image.tar.sha256)
image=$(<"$artifacts/image-tag.txt")
expected=$(<"$artifacts/image-id.txt")
expected="sha256:${expected#sha256:}"
revision=$(<"$artifacts/source-revision.txt")
[[ $image =~ ^localhost/spyfall-node22:[a-f0-9]{40}$ ]]
[[ $expected =~ ^sha256:[a-f0-9]{64}$ && $revision =~ ^[a-f0-9]{40}$ ]]
archive_sha=$(sha256sum "$artifacts/spyfall-image.tar" | cut -d ' ' -f 1)
archive_bytes=$(stat -c %s "$artifacts/spyfall-image.tar")
# Conservatively allow archive + another archive-sized layer footprint + 2 GiB.
required_bytes=$((archive_bytes * 2 + 2147483648))
remote="/var/tmp/spyfall-image-${revision}-$(date -u +%Y%m%dT%H%M%SZ).tar"
ssh "${ssh_options[@]}" "$host" bash -s -- "$required_bytes" <<'CHECK'
set -euo pipefail
test "$(df -B1 --output=avail /var/lib/docker | tail -1)" -gt "$1"
test "$(awk '/MemAvailable:/ {print $2}' /proc/meminfo)" -gt 614400
CHECK
scp "${ssh_options[@]}" "$artifacts/spyfall-image.tar" "$host:$remote"
ssh "${ssh_options[@]}" "$host" bash -s -- "$remote" "$archive_sha" "$image" "$expected" "$revision" <<'REMOTE'
set -euo pipefail
umask 077
archive=$1; checksum=$2; image=$3; expected=$4; revision=$5
printf '%s  %s\n' "$checksum" "$archive" | sha256sum -c -
test "$(awk '/MemAvailable:/ {print $2}' /proc/meminfo)" -gt 614400
stamp=$(date -u +%Y%m%dT%H%M%SZ)
backup="/root/spyfall-preimage-$stamp"
install -d -m 700 "$backup"
git --git-dir=/home/dokku/spyfall show-ref --verify refs/heads/prod > "$backup/source-ref"
git --git-dir=/home/dokku/spyfall bundle create "$backup/source.bundle" --all
git --git-dir=/home/dokku/spyfall bundle verify "$backup/source.bundle"
old=$(docker inspect --format '{{.Image}}' spyfall.web.1)
rollback="dokku/spyfall:rollback-$stamp"
docker tag "$old" "$rollback"
test "$(docker image inspect --format '{{.Id}}' "$rollback")" = "$old"
printf '%s\n' "$old" > "$backup/old-image.id"
printf '%s\n' "$rollback" > "$backup/rollback.tag"
printf '%s\n' "$revision" > "$backup/new-source.commit"
docker load -i "$archive"
test "$(df -B1 --output=avail /var/lib/docker | tail -1)" -gt 2147483648
test "$(awk '/MemAvailable:/ {print $2}' /proc/meminfo)" -gt 614400
test "$(docker image inspect --format '{{.Id}}' "$image")" = "$expected"
test "$(docker image inspect --format '{{index .Config.Labels "org.opencontainers.image.revision"}}' "$image")" = "$revision"
restore() {
    echo "Restoring preserved image $rollback (restores old vulnerable Node)." >&2
    dokku git:from-image spyfall "$rollback"
}
# FROM-only image import replaces the bare deploy ref; history is bundled above.
if ! dokku git:from-image spyfall "$image"; then
    restore
    exit 1
fi
# Verify the ACTUAL web container, not a one-off runtime.
verify() {
    test "$(docker inspect --format '{{.State.Running}}' spyfall.web.1)" = true &&
    test "$(docker inspect --format '{{index .Config.Labels "org.opencontainers.image.revision"}}' spyfall.web.1)" = "$revision" &&
    docker exec spyfall.web.1 /app/.heroku/node/bin/node -e 'console.log(process.version); if(process.version!=="v22.23.4")process.exit(1)' &&
    docker exec spyfall.web.1 /exec bash -c 'version=$(npm --version); echo "$version"; [[ $version == 10.* ]]' &&
    docker exec spyfall.web.1 /exec bash -c 'cd /app; node scripts/smoke-runtime.cjs "http://127.0.0.1:${PORT:-5000}"'
}
if ! verify; then
    echo 'Actual runtime or smoke verification failed.' >&2
    restore
    exit 1
fi
printf 'Source image: %s\nRollback reference: %s\nSource backup: %s\n' "$expected" "$rollback" "$backup"
rm -- "$archive"
REMOTE
# Also inspect startup/errors, public routing/TLS and unchanged sibling apps.
