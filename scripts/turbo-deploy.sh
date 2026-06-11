#!/bin/bash
# Selective deployment based on git diff
# Usage: ./scripts/turbo-deploy.sh [commit-range]

set -e

PROJECT_DIR="${ATLAS_DIR:-$HOME/projects/atlas-platform}"
COMPOSE="docker compose -f $PROJECT_DIR/docker-compose.prod.yml --env-file $PROJECT_DIR/.env.production"
RANGE="${1:-HEAD~1..HEAD}"

echo "🚀 Atlas Turbo Deploy"
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo "Commit range: $RANGE"
echo ""

cd "$PROJECT_DIR"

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

# Core packages affect all services
if echo "$CHANGED" | grep -qE "^packages/core/" || [ "$CHANGED" = "force-all" ]; then
  echo "📦 Core packages changed → deploying all services"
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
    $COMPOSE up -d --no-build "$svc"
    
    # Wait for health check
    echo "⏳ Waiting for $svc to be healthy..."
    sleep 5
    
    # Check container status
    if $COMPOSE ps "$svc" | grep -q "Up"; then
      echo "✅ $svc deployed successfully"
    else
      echo "❌ $svc failed to start"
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
