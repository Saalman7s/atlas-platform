#!/bin/bash
# Build and optionally push Docker images using Docker Bake
# Usage: ./scripts/deploy/turbo-build.sh [service|all] [--push]

set -e

PROJECT_ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
cd "$PROJECT_ROOT"

# Parse arguments
SERVICE="${1:-all}"
PUSH_FLAG=""
if [ "$2" = "--push" ]; then
  PUSH_FLAG="--push"
fi

# Generate tag from git commit SHA
TAG=$(git rev-parse --short HEAD 2>/dev/null || echo "dev")
REGISTRY="${REGISTRY:-registry.aatilis.ir/atlas}"

echo "🚀 Atlas Turbo Build"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo "Service  : $SERVICE"
echo "Tag      : $TAG"
echo "Registry : $REGISTRY"
echo "Push     : ${PUSH_FLAG:-no}"
echo ""

# Validate service
VALID_SERVICES=("etebar" "payroll" "ai-print" "ai-print-api" "mizban" "aatilis-panel" "onboarding-uzify" "kalapix" "kalapix-api" "kalapix-worker" "all")
if [[ ! " ${VALID_SERVICES[@]} " =~ " ${SERVICE} " ]]; then
  echo "❌ Invalid service: $SERVICE"
  echo "Valid options: ${VALID_SERVICES[*]}"
  exit 1
fi

# Build command. Tags come from docker-bake.hcl's own per-target
# `tags = ["${REGISTRY}/<name>:${TAG}", "${REGISTRY}/<name>:latest"]` —
# just override the TAG/REGISTRY HCL *variables* here, via env vars of the
# same name (buildx bake reads env vars matching `variable` blocks the same
# way Terraform does — `--set` is for target *attributes*, not variables,
# and errors with "invalid override key ... expected target.name" if used
# this way). Do NOT use `--set "*.tags=..."` for the "all" case either: the
# `*` wildcard applies that single tag string to EVERY target, so by the
# last --set every target ends up with the identical final tag list, and
# whichever target's image is written to the local store last claims all 6
# apps' tags — the other 5 builds' real output gets silently overwritten
# (verified: an "etebar"-tagged image built this way actually had
# APP_NAME=payroll baked in).
# aatilis-panel only: client-visible base domain, inlined at build time.
# Override per-deployment, e.g.:
#   NEXT_PUBLIC_PANEL_BASE_DOMAIN=uzify.ir ./scripts/deploy/turbo-build.sh aatilis-panel --push
# Must match the AATILIS_PANEL_BASE_DOMAIN the built image will be deployed
# with (see .env.production on the target server), or the site-creation UI
# will silently show the wrong domain again.
NEXT_PUBLIC_PANEL_BASE_DOMAIN="${NEXT_PUBLIC_PANEL_BASE_DOMAIN:-aatilis.ir}"

export TAG
export REGISTRY
export NEXT_PUBLIC_PANEL_BASE_DOMAIN
if [ "$SERVICE" = "all" ]; then
  echo "📦 Building all services..."
  docker buildx bake \
    --allow=network.host \
    -f docker/docker-bake.hcl \
    $PUSH_FLAG
else
  echo "📦 Building $SERVICE..."
  docker buildx bake \
    --allow=network.host \
    -f docker/docker-bake.hcl \
    "$SERVICE" \
    $PUSH_FLAG
fi

echo ""
echo "✅ Build complete!"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo "Images tagged:"
if [ "$SERVICE" = "all" ]; then
  for svc in etebar payroll ai-print ai-print-api mizban aatilis-panel onboarding-uzify kalapix kalapix-api kalapix-worker; do
    echo "  - $REGISTRY/$svc:$TAG"
    echo "  - $REGISTRY/$svc:latest"
  done
else
  echo "  - $REGISTRY/$SERVICE:$TAG"
  echo "  - $REGISTRY/$SERVICE:latest"
fi

if [ -n "$PUSH_FLAG" ]; then
  echo ""
  echo "🎉 Images pushed to registry"
fi
