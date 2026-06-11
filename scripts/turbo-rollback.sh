#!/bin/bash
# Rollback a service to a specific tag
# Usage: ./scripts/turbo-rollback.sh <service> <tag>

set -e

PROJECT_DIR="${ATLAS_DIR:-$HOME/projects/atlas-platform}"
COMPOSE="docker compose -f $PROJECT_DIR/docker-compose.prod.yml --env-file $PROJECT_DIR/.env.production"

SERVICE="$1"
TAG="$2"
REGISTRY="${REGISTRY:-registry.aatilis.ir/atlas}"

if [ -z "$SERVICE" ] || [ -z "$TAG" ]; then
  echo "Usage: ./scripts/turbo-rollback.sh <service> <tag>"
  echo ""
  echo "Example:"
  echo "  ./scripts/turbo-rollback.sh etebar abc123"
  echo ""
  echo "Available services: etebar, payroll, ai-print, ai-print-api"
  exit 1
fi

VALID_SERVICES=("etebar" "payroll" "ai-print" "ai-print-api")
if [[ ! " ${VALID_SERVICES[@]} " =~ " ${SERVICE} " ]]; then
  echo "❌ Invalid service: $SERVICE"
  echo "Valid options: ${VALID_SERVICES[*]}"
  exit 1
fi

echo "🔙 Atlas Turbo Rollback"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo "Service  : $SERVICE"
echo "Tag      : $TAG"
echo "Registry : $REGISTRY"
echo ""

cd "$PROJECT_DIR"

# Pull specific tag
echo "📥 Pulling $REGISTRY/$SERVICE:$TAG..."
docker pull "$REGISTRY/$SERVICE:$TAG"

# Tag as latest locally
echo "🏷️  Tagging as latest..."
docker tag "$REGISTRY/$SERVICE:$TAG" "$REGISTRY/$SERVICE:latest"

# Stop current container
echo "🛑 Stopping current $SERVICE..."
$COMPOSE stop "$SERVICE"

# Start with rolled-back image
echo "🚀 Starting $SERVICE with tag $TAG..."
$COMPOSE up -d --no-build "$SERVICE"

# Wait and check health
echo "⏳ Waiting for service to start..."
sleep 5

if $COMPOSE ps "$SERVICE" | grep -q "Up"; then
  echo ""
  echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
  echo "✅ Rollback successful!"
  echo ""
  echo "$SERVICE is now running version $TAG"
else
  echo ""
  echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
  echo "❌ Rollback failed!"
  echo ""
  echo "Container logs:"
  $COMPOSE logs --tail 50 "$SERVICE"
  exit 1
fi
