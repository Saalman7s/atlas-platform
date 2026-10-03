#!/bin/bash
# Single source of truth for the npm/pnpm registry URL used across the repo —
# updates every place that currently hardcodes it, in one shot, instead of
# editing .npmrc / Dockerfiles / docker-bake.hcl separately (which is how the
# scattered/inconsistent values crept in). Run this whenever you switch
# network, or fall back to public npmjs.org because your local Nexus is down.
#
# Give it the registry URL exactly as the HOST machine reaches it (i.e. if
# it's a local Nexus mirror running on this same machine, that's always
# "localhost:<port>" — Nexus is local, so this never changes no matter which
# LAN/wifi you're on). Where it lands depends on the network the consumer runs in:
#
#   - docker-bake.hcl builds with network=host, so the build sandbox's localhost
#     IS the build host — it gets the value exactly as given, like .npmrc.
#     (bake drops add-hosts under network=host, so host.docker.internal does not
#     resolve there on a host whose resolver doesn't serve /etc/hosts — see the
#     comment on target "common" in docker-bake.hcl.)
#   - Everything that runs on a Docker bridge network — dev containers that mount
#     docker/.npmrc, and plain `docker build --add-host=host.docker.internal:host-gateway`
#     falling back to a Dockerfile ARG default — gets "localhost"/"127.0.0.1"
#     rewritten to "host.docker.internal", which Docker maps to the host's
#     bridge gateway regardless of the host's current LAN IP.
#
# Usage:
#   ./scripts/dev/set-npm-registry.sh <registry-url-as-seen-from-host>
#
# Examples:
#   ./scripts/dev/set-npm-registry.sh http://localhost:8081/repository/npm/
#   ./scripts/dev/set-npm-registry.sh https://registry.npmjs.org/   # Nexus down/unreachable
#
# What it updates:
#   .npmrc                        (host/local pnpm)                 — value as given
#   docker/.npmrc                 (baked into Docker images)         — localhost -> host.docker.internal
#   docker/docker-bake.hcl        (NPM_REGISTRY variable default)    — value as given (network=host)
#   docker/core/Dockerfile        (dev image ARG default)            — localhost -> host.docker.internal
#   docker/prod/Dockerfile        (ARG default, top-level)           — localhost -> host.docker.internal
#   docker/prod/Dockerfile.api    (ARG defaults, both stages)        — localhost -> host.docker.internal
#   docker/prod/Dockerfile.static (ARG default, top-level)           — localhost -> host.docker.internal
#
# If the URL you give isn't localhost/127.0.0.1 (e.g. a public registry, or
# an already-reachable-from-anywhere host), it's used as-is everywhere — no
# rewrite needed, since only "the host's own loopback" is unreachable from
# inside a container.
#
# Docker builds can still override per-invocation with
# `--build-arg NPM_REGISTRY=...` (or `NPM_REGISTRY=... ./scripts/deploy/turbo-build.sh ...`,
# since buildx bake reads an env var of the same name as the HCL variable) —
# this script only changes the *default* everyone gets without passing anything.

set -e

HOST_REGISTRY="$1"
if [ -z "$HOST_REGISTRY" ]; then
  echo "Usage: $0 <registry-url-as-seen-from-host>"
  echo "  e.g. $0 http://localhost:8081/repository/npm/"
  echo "  e.g. $0 https://registry.npmjs.org/"
  exit 1
fi

PROJECT_ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
cd "$PROJECT_ROOT"

# Docker-side value: same URL, but localhost/127.0.0.1 -> host.docker.internal
# (a container can't reach the host's own loopback any other way).
DOCKER_REGISTRY=$(printf '%s\n' "$HOST_REGISTRY" | sed -E 's#^(https?://)(localhost|127\.0\.0\.1)([:/])#\1host.docker.internal\3#')

ESCAPE() { printf '%s\n' "$1" | sed 's/[\/&]/\\&/g'; }
HOST_ESCAPED=$(ESCAPE "$HOST_REGISTRY")
DOCKER_ESCAPED=$(ESCAPE "$DOCKER_REGISTRY")

echo "🔧 Host-side registry (.npmrc):        $HOST_REGISTRY"
echo "🔧 Bake default (network=host):        $HOST_REGISTRY"
echo "🔧 Bridge-network registry (docker/.npmrc, Dockerfile ARGs): $DOCKER_REGISTRY"

sed -i "s#^registry=.*#registry=${HOST_ESCAPED}#" .npmrc
sed -i "s#^registry=.*#registry=${DOCKER_ESCAPED}#" docker/.npmrc
sed -i "s#default = \"http[s]\?://[^\"]*\"#default = \"${HOST_ESCAPED}\"#" docker/docker-bake.hcl
sed -i "s#^ARG NPM_REGISTRY=.*#ARG NPM_REGISTRY=${DOCKER_ESCAPED}#" docker/core/Dockerfile
sed -i "s#^ARG NPM_REGISTRY=.*#ARG NPM_REGISTRY=${DOCKER_ESCAPED}#" docker/prod/Dockerfile
sed -i "s#^ARG NPM_REGISTRY=.*#ARG NPM_REGISTRY=${DOCKER_ESCAPED}#g" docker/prod/Dockerfile.api
sed -i "s#^ARG NPM_REGISTRY=.*#ARG NPM_REGISTRY=${DOCKER_ESCAPED}#" docker/prod/Dockerfile.static

echo "✅ Updated: .npmrc, docker/.npmrc, docker/docker-bake.hcl,"
echo "           docker/core/Dockerfile, docker/prod/Dockerfile{,.api,.static}"
echo ""
echo "برای pnpm محلی همین الان اعمال می‌شود. برای Docker build بعدی (بدون کش قدیمی رجیستری):"
echo "  pnpm install"
echo "  ./scripts/deploy/turbo-build.sh <app|all>"
