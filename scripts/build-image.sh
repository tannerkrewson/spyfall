#!/usr/bin/env bash
# Build committed source off-host; never reads production configuration.
set -euo pipefail
cd "$(dirname "$0")/.."
output=${1:-"$PWD/.local-build-artifacts/release-$(date -u +%Y%m%dT%H%M%SZ)"}
mkdir -p "$output"
output=$(realpath "$output")
if [[ $(stat -f -c %T "$output") == tmpfs ]]; then
  echo "Refusing RAM-backed artifact directory: $output" >&2
  exit 1
fi
exec 9>/tmp/dokku-cve-offhost-build.lock
flock 9
if (( $(awk '/MemAvailable:/ {print $2}' /proc/meminfo) < 4194304 )); then
  echo "At least 4 GiB available local RAM is required before a build." >&2
  exit 1
fi
revision=$(git rev-parse HEAD)
image="localhost/spyfall-node22:${revision}"
base='docker.io/gliderlabs/herokuish@sha256:475ba6ea9eaa02934eb694d842c61adcdd49a564f4003aa45dc6a81b276a7b74'
work=$(mktemp -d "$output/.work.XXXXXX")
builder="spyfall-build-${revision:0:12}-$$"
runtime="spyfall-smoke-${revision:0:12}-$$"
cleanup() {
  podman rm -f "$runtime" "$builder" >/dev/null 2>&1 || true
  rm -rf "$work"
}
trap cleanup EXIT
trap 'exit 130' INT TERM HUP
mkdir "$work/source"
git archive HEAD | tar -x -C "$work/source"
podman create --name "$builder" --memory 3g --cpus 2 --entrypoint /bin/bash "$base" -lc \
  '/build; result=$?; echo "MEMORY_PEAK_BYTES=$(</sys/fs/cgroup/memory.peak)"; test "$result" = 0 || exit "$result"; test ! -s /app/.profile.d/00_config_vars.sh && rm -f /app/.profile.d/00_config_vars.sh' >/dev/null
podman cp "$work/source/." "$builder:/tmp/app"
podman start -a "$builder"
test "$(podman inspect "$builder" --format '{{.State.ExitCode}}')" = 0
podman commit --change 'ENTRYPOINT ["/start"]' --change 'CMD ["web"]' \
  --change 'EXPOSE 5000' --change "LABEL org.opencontainers.image.revision=$revision" \
  "$builder" "$image"
podman run -d --name "$runtime" --memory 512m -e PORT=5000 "$image" >/dev/null
for attempt in {1..60}; do
  if podman logs "$runtime" 2>&1 | grep -q '> Ready'; then break; fi
  sleep 1
done
podman exec "$runtime" /app/.heroku/node/bin/node -e \
  'if(process.version!=="v22.23.4")process.exit(1); console.log(process.version)'
podman exec "$runtime" /exec npm --version
podman exec "$runtime" /exec node /app/scripts/smoke-runtime.cjs http://127.0.0.1:5000
podman logs "$runtime"
podman save --format docker-archive -o "$output/spyfall-image.tar" "$image"
printf '%s\n' "$image" > "$output/image-tag.txt"
image_id=$(podman image inspect "$image" --format '{{.Id}}')
printf 'sha256:%s\n' "${image_id#sha256:}" > "$output/image-id.txt"
printf '%s\n' "$revision" > "$output/source-revision.txt"
(cd "$output" && sha256sum spyfall-image.tar > spyfall-image.tar.sha256)
printf 'Validated image and archive: %s\n' "$output"
