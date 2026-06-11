#!/bin/bash
# Build production Docker images and push to private registry
# Usage: ./scripts/build-and-push.sh [etebar|payroll|ai-print|ai-print-api|all]
set -e

REGISTRY="${REGISTRY:-registry.aatilis.ir/atlas}"
NPM_REGISTRY="${NPM_REGISTRY:-http://192.168.1.72:8081/repository/npm/}"
TARGET="${1:-all}"
PROJECT_ROOT="$(cd "$(dirname "$0")/.." && pwd)"
ENV_FILE="$PROJECT_ROOT/.env.production"

if [ ! -f "$ENV_FILE" ]; then
  echo "❌ .env.production not found at $PROJECT_ROOT"
  exit 1
fi

# Read NEXT_PUBLIC vars for build args
AIPRINT_PUBLIC_API_BASE_URL=$(grep '^AIPRINT_PUBLIC_API_BASE_URL=' "$ENV_FILE" | cut -d= -f2-)

echo "📦 Atlas Platform — Build & Push Production Images"
echo "Registry : $REGISTRY"
echo "Target   : $TARGET"
echo ""

build_app() {
  local APP_NAME="$1"
  local BUILD_ARGS="--build-arg APP_NAME=$APP_NAME --build-arg NPM_REGISTRY=$NPM_REGISTRY"
  
  echo "🔨 Building $APP_NAME..."
  
  # Clean .next to prevent cache issues
  if [ -d "$PROJECT_ROOT/apps/$APP_NAME/.next" ]; then
    echo "🧹 Cleaning .next directory for $APP_NAME..."
    sudo rm -rf "$PROJECT_ROOT/apps/$APP_NAME/.next" 2>/dev/null || rm -rf "$PROJECT_ROOT/apps/$APP_NAME/.next"
  fi
  
  if [ "$APP_NAME" = "ai-print" ]; then
    BUILD_ARGS="$BUILD_ARGS --build-arg NEXT_PUBLIC_API_BASE_URL=${AIPRINT_PUBLIC_API_BASE_URL}"
  fi
  
  docker build \
    --no-cache \
    --pull \
    --network=host \
    $BUILD_ARGS \
    -f "$PROJECT_ROOT/docker/prod/Dockerfile" \
    -t "$REGISTRY/$APP_NAME:latest" \
    "$PROJECT_ROOT"
  echo "⬆️  Pushing $APP_NAME..."
  docker push "$REGISTRY/$APP_NAME:latest"
  echo "✅ $APP_NAME done"
}

build_api() {
  echo "🔨 Building ai-print-api..."
  docker build \
    --no-cache \
    --pull \
    --network=host \
    --build-arg NPM_REGISTRY="$NPM_REGISTRY" \
    -f "$PROJECT_ROOT/docker/prod/Dockerfile.api" \
    -t "$REGISTRY/ai-print-api:latest" \
    "$PROJECT_ROOT"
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
