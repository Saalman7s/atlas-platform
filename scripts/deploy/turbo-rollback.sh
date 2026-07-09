#!/bin/bash
# Rollback a service to a specific tag
# Usage: ./scripts/deploy/turbo-rollback.sh <service> <tag>

set -e

PROJECT_DIR="${ATLAS_DIR:-$HOME/projects/atlas-platform}"
COMPOSE="docker compose -f $PROJECT_DIR/docker-compose.prod.yml --env-file $PROJECT_DIR/.env.production"

SERVICE="$1"
TAG="$2"
REGISTRY="${REGISTRY:-registry.aatilis.ir/atlas}"

if [ -z "$SERVICE" ] || [ -z "$TAG" ]; then
  echo "Usage: ./scripts/deploy/turbo-rollback.sh <service> <tag>"
  echo ""
  echo "Example:"
  echo "  ./scripts/deploy/turbo-rollback.sh etebar abc123"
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

# Rollback = point IMAGE_TAG at the previous SHA and let compose pull/recreate that
# exact image — never re-tag it as `latest` locally (that would make the next
# ordinary deploy of `latest` ambiguous with this rollback tag).
export IMAGE_TAG="$TAG"

echo "📥 Pulling $REGISTRY/$SERVICE:$TAG..."
$COMPOSE pull "$SERVICE"

echo "🚀 Starting $SERVICE with tag $TAG..."
if $COMPOSE up -d --no-build --wait --wait-timeout 120 "$SERVICE"; then
  echo ""
  echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
  echo "✅ Rollback successful!"
  echo ""
  echo "$SERVICE is now running version $TAG"
  echo "⚠️  Keep IMAGE_TAG=$TAG set (e.g. in .env.production) until the next intentional"
  echo "   deploy, or a plain 'docker compose up' will fall back to latest."
else
  echo ""
  echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
  echo "❌ Rollback failed!"
  echo ""
  echo "Container logs:"
  $COMPOSE logs --tail 50 "$SERVICE"
  exit 1
fi
