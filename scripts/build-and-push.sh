#!/bin/bash
# Build production Docker images and push to private registry
# Usage: ./scripts/build-and-push.sh [etebar|payroll|ai-print|ai-print-api|all]
set -e

REGISTRY="registry.aatilis.ir/atlas"
NPM_REGISTRY="${NPM_REGISTRY:-https://hub.megan.ir/npm/}"
TARGET="${1:-all}"
PROJECT_ROOT="$(cd "$(dirname "$0")/.." && pwd)"
ENV_FILE="$PROJECT_ROOT/.env.production"

if [ ! -f "$ENV_FILE" ]; then
  echo "❌ .env.production not found at $PROJECT_ROOT"
  exit 1
fi

# Read NEXT_PUBLIC vars for ai-print build-arg
AIPRINT_PUBLIC_API_BASE_URL=$(grep '^AIPRINT_PUBLIC_API_BASE_URL=' "$ENV_FILE" | cut -d= -f2-)

echo "📦 Atlas Platform — Build & Push Production Images"
echo "Registry : $REGISTRY"
echo "Target   : $TARGET"
echo ""

build_app() {
  local APP_NAME="$1"
  echo "🔨 Building $APP_NAME..."
  local BUILD_ARGS="--build-arg APP_NAME=$APP_NAME --build-arg NPM_REGISTRY=$NPM_REGISTRY"
  if [ "$APP_NAME" = "ai-print" ]; then
    BUILD_ARGS="$BUILD_ARGS --build-arg NEXT_PUBLIC_API_BASE_URL=${AIPRINT_PUBLIC_API_BASE_URL}"
  fi
  docker build \
    --network=host \
    $BUILD_ARGS \
    -f "$PROJECT_ROOT/docker/prod/Dockerfile" \
    -t "$REGISTRY/$APP_NAME:latest" \
    "$PROJECT_ROOT" \
    #--no-cache
  echo "⬆️  Pushing $APP_NAME..."
  docker push "$REGISTRY/$APP_NAME:latest"
  echo "✅ $APP_NAME done"
}

build_api() {
  echo "🔨 Building ai-print-api..."
  docker build \
    --network=host \
    --build-arg NPM_REGISTRY="$NPM_REGISTRY" \
    -f "$PROJECT_ROOT/docker/prod/Dockerfile.api" \
    -t "$REGISTRY/ai-print-api:latest" \
    "$PROJECT_ROOT" \
    #--no-cache
  echo "⬆️  Pushing ai-print-api..."
  docker push "$REGISTRY/ai-print-api:latest"
  echo "✅ ai-print-api done"
}

case "$TARGET" in
  etebar)       build_app etebar ;;
  payroll)      build_app payroll ;;
  ai-print)     build_app ai-print ;;
  ai-print-api) build_api ;;
  all)
    build_app etebar
    build_app payroll
    build_app ai-print
    build_api
    ;;
  *)
    echo "Usage: $0 [etebar|payroll|ai-print|ai-print-api|all]"
    exit 1
    ;;
esac

echo ""
echo "🎉 Done! Images pushed to $REGISTRY"
echo "   Run ./scripts/deploy.sh on the server to pull and restart."
