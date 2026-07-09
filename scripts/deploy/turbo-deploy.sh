#!/bin/bash
# Selective deployment based on git diff
# Usage: ./scripts/deploy/turbo-deploy.sh [commit-range] [tag]
#
# [tag] is the image tag to deploy (as produced by scripts/deploy/turbo-build.sh, i.e. the
# short git SHA). Defaults to the short SHA of the current HEAD. Exported as
# IMAGE_TAG so docker-compose.prod.yml (`image: .../<svc>:${IMAGE_TAG:-latest}`)
# picks it up — no local re-tagging as `latest` needed.

set -e

PROJECT_DIR="${ATLAS_DIR:-$HOME/projects/atlas-platform}"
COMPOSE="docker compose -f $PROJECT_DIR/docker-compose.prod.yml --env-file $PROJECT_DIR/.env.production"
RANGE="${1:-HEAD~1..HEAD}"

cd "$PROJECT_DIR"

export IMAGE_TAG="${2:-$(git rev-parse --short HEAD)}"

echo "🚀 Atlas Turbo Deploy"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo "Commit range: $RANGE"
echo "Image tag   : $IMAGE_TAG"
echo ""

# Get changed files
CHANGED=$(git diff --name-only $RANGE 2>/dev/null || echo "")

if [ -z "$CHANGED" ]; then
  echo "⚠️  No changes detected, deploying all services"
  CHANGED="force-all"
fi

echo "📝 Changed files:"
echo "$CHANGED" | head -10
if [ "$(echo "$CHANGED" | wc -l)" -gt 10 ]; then
  echo "   ... and $(( $(echo "$CHANGED" | wc -l) - 10 )) more"
fi
echo ""

# Detect which services need deployment
declare -A deploy
deploy[etebar]=0
deploy[payroll]=0
deploy[ai-print]=0
deploy[ai-print-api]=0

# Core packages, workspace-wide package graph pins, or the Docker build definitions
# affect all services — none of them are scoped to a single app.
if echo "$CHANGED" | grep -qE "^packages/core/|^packages/aatilis/|^pnpm-lock\.yaml$|^docker/" || [ "$CHANGED" = "force-all" ]; then
  echo "📦 Core packages / lockfile / docker config changed → deploying all services"
  deploy[etebar]=1
  deploy[payroll]=1
  deploy[ai-print]=1
  deploy[ai-print-api]=1
else
  # Check each app
  if echo "$CHANGED" | grep -qE "^apps/etebar/"; then
    echo "📱 Etebar changed"
    deploy[etebar]=1
  fi
  
  if echo "$CHANGED" | grep -qE "^apps/payroll/"; then
    echo "💰 Payroll changed"
    deploy[payroll]=1
  fi
  
  if echo "$CHANGED" | grep -qE "^apps/ai-print/|^packages/ai-print/"; then
    echo "🖼️  AI Print changed"
    deploy[ai-print]=1
  fi
  
  if echo "$CHANGED" | grep -qE "^services/ai-print-api/|^packages/ai-print/"; then
    echo "🔌 AI Print API changed"
    deploy[ai-print-api]=1
  fi
fi

# Check if any service needs deployment
NEEDS_DEPLOY=0
for svc in "${!deploy[@]}"; do
  if [ "${deploy[$svc]}" -eq 1 ]; then
    NEEDS_DEPLOY=1
    break
  fi
done

if [ "$NEEDS_DEPLOY" -eq 0 ]; then
  echo "✨ No services need deployment"
  exit 0
fi

echo ""
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo "🔄 Pulling and deploying services..."
echo ""

# Deploy each service
for svc in "${!deploy[@]}"; do
  if [ "${deploy[$svc]}" -eq 1 ]; then
    echo "📥 Pulling $svc..."
    $COMPOSE pull "$svc" || echo "⚠️  Failed to pull $svc (may not exist in registry)"
    
    echo "🔄 Restarting $svc..."
    if $COMPOSE up -d --no-build --wait --wait-timeout 120 "$svc"; then
      echo "✅ $svc deployed successfully"
    else
      echo "❌ $svc failed to become healthy"
      $COMPOSE logs --tail 50 "$svc"
      exit 1
    fi
    
    echo ""
  fi
done

echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo "🎉 Deployment complete!"
echo ""
echo "Deployed services:"
for svc in "${!deploy[@]}"; do
  if [ "${deploy[$svc]}" -eq 1 ]; then
    echo "  ✓ $svc"
  fi
done
