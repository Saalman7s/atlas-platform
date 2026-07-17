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
VALID_SERVICES=("etebar" "payroll" "ai-print" "ai-print-api" "mizban" "aatilis-panel" "all")
if [[ ! " ${VALID_SERVICES[@]} " =~ " ${SERVICE} " ]]; then
  echo "❌ Invalid service: $SERVICE"
  echo "Valid options: ${VALID_SERVICES[*]}"
  exit 1
fi

# Build command
if [ "$SERVICE" = "all" ]; then
  echo "📦 Building all services..."
  docker buildx bake \
    --allow=network.host \
    -f docker/docker-bake.hcl \
    --set "*.tags=$REGISTRY/etebar:$TAG" \
    --set "*.tags=$REGISTRY/etebar:latest" \
    --set "*.tags=$REGISTRY/payroll:$TAG" \
    --set "*.tags=$REGISTRY/payroll:latest" \
    --set "*.tags=$REGISTRY/ai-print:$TAG" \
    --set "*.tags=$REGISTRY/ai-print:latest" \
    --set "*.tags=$REGISTRY/ai-print-api:$TAG" \
    --set "*.tags=$REGISTRY/ai-print-api:latest" \
    --set "*.tags=$REGISTRY/mizban:$TAG" \
    --set "*.tags=$REGISTRY/mizban:latest" \
    --set "*.tags=$REGISTRY/aatilis-panel:$TAG" \
    --set "*.tags=$REGISTRY/aatilis-panel:latest" \
    $PUSH_FLAG
else
  echo "📦 Building $SERVICE..."
  docker buildx bake \
    --allow=network.host \
    -f docker/docker-bake.hcl \
    "$SERVICE" \
    --set "$SERVICE.tags=$REGISTRY/$SERVICE:$TAG" \
    --set "$SERVICE.tags=$REGISTRY/$SERVICE:latest" \
    $PUSH_FLAG
fi

echo ""
echo "✅ Build complete!"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo "Images tagged:"
if [ "$SERVICE" = "all" ]; then
  for svc in etebar payroll ai-print ai-print-api mizban aatilis-panel; do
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
