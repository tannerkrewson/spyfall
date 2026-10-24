#!/usr/bin/env bash
# Build committed source off-host; never reads production configuration.
set -euo pipefail
cd "$(dirname "$0")/.."
output=${1:?Usage: bash scripts/build-image.sh /absolute/output-directory}
mkdir -p "$output"
output=$(realpath "$output")
exec 9>/tmp/dokku-cve-offhost-build.lock
flock 9
revision=$(git rev-parse HEAD)
image="localhost/spyfall-node22:${revision}"
base='docker.io/gliderlabs/herokuish@sha256:475ba6ea9eaa02934eb694d842c61adcdd49a564f4003aa45dc6a81b276a7b74'
work=$(mktemp -d)
builder="spyfall-build-${revision:0:12}-$$"
runtime="spyfall-smoke-${revision:0:12}-$$"
cleanup() {
  podman rm -f "$runtime" "$builder" >/dev/null 2>&1 || true
  rm -rf "$work"
}
trap cleanup EXIT
mkdir "$work/source"
git archive HEAD | tar -x -C "$work/source"
podman create --name "$builder" --entrypoint /bin/bash "$base" -lc \
  '/build; result=$?; echo "MEMORY_PEAK_BYTES=$(</sys/fs/cgroup/memory.peak)"; exit "$result"' >/dev/null
podman cp "$work/source/." "$builder:/tmp/app"
podman start -a "$builder"
test "$(podman inspect "$builder" --format '{{.State.ExitCode}}')" = 0
podman commit --change 'ENTRYPOINT ["/start"]' --change 'CMD ["web"]' \
  --change 'EXPOSE 5000' --change "LABEL org.opencontainers.image.revision=$revision" \
  "$builder" "$image"
podman run -d --name "$runtime" -e PORT=5000 "$image" >/dev/null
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
podman image inspect "$image" --format '{{.Id}}' > "$output/image-id.txt"
printf '%s\n' "$revision" > "$output/source-revision.txt"
(cd "$output" && sha256sum spyfall-image.tar > spyfall-image.tar.sha256)
printf 'Validated image and archive: %s\n' "$output"
