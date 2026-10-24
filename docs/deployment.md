# Spyfall off-host image deployment

## Runtime and build path

Node **22.23.4 LTS** fixes CVE-2026-111497 ([official release](https://nodejs.org/en/blog/release/v22.23.4)). Brotli still reports `1.1.0` because the fix is backported. npm stays on 10.x; dependency resolutions are unchanged.

The frozen production herokuish inventory cannot resolve 22.23.4. `.buildpacks` pins the official Node buildpack to immutable revision `2d8736ee6d8417530b8ec99d9fcd550f323d87fc`, which verifies the Node archive checksum. The build script uses the exact existing production Ubuntu 24 herokuish image digest, without a host/global upgrade.

An initial full Next build used about 1.22 GiB peak cgroup memory, exceeding the shared droplet's available headroom. Builds must run **off-host**. `scripts/build-image.sh` requests 3 GiB/2 CPUs locally and holds `/tmp/dokku-cve-offhost-build.lock` through the complete build/smoke/archive process. Its exit/signal cleanup removes only its own containers. Use a sufficiently long harness timeout; after any interruption confirm its owned build container is stopped before allowing another heavy build.

## Build and verify

1. Review and commit scoped changes on a security branch based on the verified production source. The script builds **committed files only**, using `git archive HEAD`.
2. Run `bash scripts/build-image.sh` on a Podman-equipped machine. The default output and temporary source work directory are disk-backed under ignored `.local-build-artifacts/release-TIMESTAMP/`. An optional output directory must not be tmpfs. Do not store multi-GB archives in RAM-backed `/tmp`; at least 4 GiB available local RAM is required before starting.
3. Review the source revision, image ID/tag, archive checksum and build/smoke output. The build has no production configuration or secrets. The empty build-time config profile is removed; runtime settings remain in Dokku.
4. Preserve the artifacts: `spyfall-image.tar`, `spyfall-image.tar.sha256`, `image-id.txt`, `image-tag.txt`, `source-revision.txt`.

The final image retains herokuish `/start`, `/exec` and generated `/app/Procfile`, with ENTRYPOINT `[/start]`, CMD `[web]`, port 5000 and a source revision label. The exact image is started and checked for Node 22.23.4, npm, HTML/static assets, a disposable game and WebSocket join/state. A benign Brotli request is expected to return 415; its corresponding body-parser error log is expected.

The existing `prod` push workflow now **builds and uploads an artifact only**, with no SSH, no force push and no deployment. Manual dispatch is available once the workflow exists on the default branch; until then use the local script or `prod` push build. Downloading artifacts requires existing GitHub Actions read access. No registry/new credentials are needed; the old Actions `PRIVATE_KEY` is no longer used. Publishing source and deploying an image are separate actions; do not also push source directly to Dokku.

## Deployment: exclusive coordinator slot only

`SPYFALL_DEPLOY_SLOT=approved bash scripts/deploy-image.sh .local-build-artifacts/release-UNIQUE root@134.209.222.77`

Use existing admin SSH credentials and a preverified known-host entry; strict host checking is enabled. Do not run while another app deploys. No production Next compilation occurs.

The script checks local/remote archive SHA256 and requires disk space greater than **twice the archive size plus 2 GiB** (archive + conservative loaded-layer allowance + reserve), plus **600 MiB available RAM** for brief runtime overlap. These are gates, not guarantees; inspect current memory/disk and sibling container health immediately before the slot. Recheck after loading if circumstances change; do not prune or change host settings to force a deployment.

The long remote sequence runs independently under `nohup` in a private `/root/spyfall-deploy-job-TIMESTAMP` directory with `deploy.log` and an `exit-code` completion marker. Use an adequate polling/harness timeout. If SSH or polling stops, **inspect that job and container state before retrying**; disconnection does not mean deployment stopped. Do not launch duplicate jobs.

Before switching it records the actual effective proxy mapping (configured map, falling back to detected map), explicitly preserves those same app-only mappings with `dokku ports:set`, and verifies them after import and rollback. Spyfall preflight detected `http:80:5000 https:443:5000`; do not infer public ports from image EXPOSE. This prevents image-import port inference from routing the public domain to the wrong app.

Before switching it creates a private `/root/spyfall-preimage-TIMESTAMP` source bundle with all refs, verifies the existing `prod` ref and bundle, and protects the actual old running image with `dokku/spyfall:rollback-TIMESTAMP`. Missing recoverable refs fail closed. It loads the archive, verifies the exact source image ID/revision, then calls `dokku git:from-image spyfall UNIQUE_TAG`.

This is the documented [Dokku 0.36.3 image import](https://github.com/dokku/dokku/blob/v0.36.3/docs/deployment/methods/image.md): an already-local image skips pulling, and a tiny generated FROM-only Docker build performs no app compilation. **It replaces the app's bare deploy branch with generated image-source commits**, hence the bundle. GitHub application source remains intact. Do not treat resulting `GIT_REV` as the application revision; use the source image label/artifact record. The final Dokku wrapper image ID can differ from the loaded source image ID.

## Verification and rollback

The deployment script checks the **actual `spyfall.web.1` container** for running state, source label, Node 22.23.4, npm and loopback HTTP/game/WebSocket smoke tests. Deploy-command or post-deploy check failure attempts rollback to the protected image. It removes only the transfer archive after success, never images/backups.

Immediately afterward inspect actual startup/error logs, public HTTPS, static assets and routing, actual running image/revision/runtime, memory/disk/OOM status and sibling apps' unchanged healthy containers. Do not create games on other apps. Existing Spyfall in-memory games disconnect on the one-app restart; minimize the interruption. Do not report success from a build/import alone.

If external health fails, restore with `dokku git:from-image spyfall dokku/spyfall:rollback-TIMESTAMP`, then verify actual service health. **The old image restores Node 20 and the vulnerability.** Stop escalation and report any failure. Retain the rollback image and private source bundle until separately authorized to remove them. Never force-push the source bundle or trigger an unplanned source build.
