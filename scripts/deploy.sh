#!/bin/bash
# Deploy Atlas Platform on production server
# Run this ON THE SERVER after pushing images with build-and-push.sh
#
# Usage:
#   ./scripts/deploy.sh [pull|migrate|up|reset-seed|all]
#
# Targets:
#   pull        — Pull latest images from registry
#   migrate     — Run prisma migrate deploy for all apps
#   up          — Start / recreate containers (no build)
#   reset-seed  — Truncate etebar tables and re-seed (demo only)
#   all         — pull → migrate → up  (standard deploy)
#   demo        — pull → migrate → up → reset-seed  (demo deploy)

set -e

PROJECT_DIR="${ATLAS_DIR:-$HOME/projects/atlas-platform}"
COMPOSE="docker compose -f $PROJECT_DIR/docker-compose.prod.yml --env-file $PROJECT_DIR/.env.production"
TARGET="${1:-all}"

TRUNCATE_SQL='TRUNCATE TABLE "Promotion","Expense","Installment","PurchaseRequest","Introduction","CreditRequest","Contract","SupplierImport","PayrollExport","Notification","Supplier","Personnel","User","Organization" RESTART IDENTITY CASCADE;'

echo "🚀 Atlas Platform Deploy — target: $TARGET"
echo ""

pull_images() {
  echo "⬇️  Pulling latest images..."
  $COMPOSE pull etebar payroll ai-print ai-print-api
}

run_migrations() {
  echo "🗄️  Running Prisma migrations..."
  resolve_failed_migrations etebar ./prisma/etebar/schema.prisma
  $COMPOSE run --rm etebar node_modules/.bin/prisma migrate deploy --schema ./prisma/etebar/schema.prisma
  resolve_failed_migrations payroll ./prisma/payroll/schema.prisma
  $COMPOSE run --rm payroll node_modules/.bin/prisma migrate deploy --schema ./prisma/payroll/schema.prisma
  resolve_failed_migrations ai-print-api ./prisma/schema.prisma
  $COMPOSE run --rm ai-print-api node_modules/.bin/prisma migrate deploy --schema ./prisma/schema.prisma
  echo "✅ Migrations done"
}

resolve_failed_migrations() {
  local service="$1"
  local schema="$2"
  local status
  local failed

  status=$($COMPOSE run --rm --entrypoint sh "$service" -lc "node_modules/.bin/prisma migrate status --schema '$schema' 2>&1" || true)
  failed=$(printf '%s\n' "$status" | awk '/failed/ { while (match($0, /[0-9]{14}_[A-Za-z0-9_-]+/)) { print substr($0, RSTART, RLENGTH); $0 = substr($0, RSTART + RLENGTH) } }')

  for name in $failed; do
    echo "⚠️  Resolving failed migration for $service: $name"
    $COMPOSE run --rm "$service" node_modules/.bin/prisma migrate resolve --rolled-back "$name" --schema "$schema"
  done
}

bring_up() {
  echo "🐳 Starting services..."
  $COMPOSE up -d --no-build --remove-orphans --force-recreate
  echo "✅ Services started. Checking health..."
  sleep 12
  $COMPOSE ps
  
  # Clear nginx proxy cache to prevent serving old HTML/chunks
  clear_nginx_cache
}

clear_nginx_cache() {
  local cache_dir="/www/server/nginx/proxy_cache_dir"
  
  if [ -d "$cache_dir" ]; then
    echo ""
    echo "🧹 Clearing nginx proxy cache..."
    sudo rm -rf "${cache_dir:?}"/* 2>/dev/null || true
    sudo /www/server/nginx/sbin/nginx -s reload 2>/dev/null || true
    echo "✅ Nginx cache cleared and reloaded"
  fi
  
  # Clear Next.js server-side prerendered cache
  echo "🧹 Clearing Next.js server cache..."
  for service in etebar payroll ai-print; do
    if docker ps --format '{{.Names}}' | grep -q "atlas-${service}-prod"; then
      docker exec "atlas-${service}-prod" find "/app/apps/${service}/.next/server/app" -name '*.html' -o -name '*.rsc' 2>/dev/null | \
        xargs -r docker exec "atlas-${service}-prod" rm -f 2>/dev/null || true
    fi
  done
  echo "✅ Next.js cache cleared"
}

reset_and_seed() {
  echo ""
  echo "⚠️  WARNING: This will DELETE all etebar and payroll data and re-seed with demo data!"
  read -p "Type 'yes' to continue: " confirm
  [ "$confirm" = "yes" ] || { echo "Aborted."; exit 1; }

  echo "🗑️  Truncating etebar and payroll tables..."
  docker exec atlas-postgres-prod psql -U atlas -d etebar_db -c "$TRUNCATE_SQL"
  docker exec atlas-postgres-prod psql -U atlas -d payroll_db -c 'TRUNCATE TABLE "User","PayrollContract","PayrollSlip" RESTART IDENTITY CASCADE;'

  echo "🌱 Seeding etebar demo data..."
  # Bundle seed script locally and copy into running container
  node_modules/.bin/esbuild packages/core/database/prisma/etebar/seed.ts \
    --bundle --platform=node --target=node18 --format=cjs \
    --external:@prisma/etebar-client \
    --outfile=/tmp/seed-etebar-bundled.js
  docker cp /tmp/seed-etebar-bundled.js atlas-etebar-prod:/app/seed.js
  docker exec atlas-etebar-prod node /app/seed.js
  echo "✅ Seed done"

  echo "🌱 Seeding payroll demo data..."
  node_modules/.bin/esbuild packages/core/database/prisma/payroll/seed.ts \
    --bundle --platform=node --target=node18 --format=cjs \
    --external:@prisma/payroll-client \
    --outfile=/tmp/seed-payroll-bundled.js
  docker cp /tmp/seed-payroll-bundled.js atlas-payroll-prod:/app/seed.js
  docker exec atlas-payroll-prod node /app/seed.js
  echo "✅ Payroll seed done"

  echo "🌱 Seeding ai-print demo data..."
  node_modules/.bin/esbuild packages/core/database/prisma/ai-print/seed.ts \
    --bundle --platform=node --target=node18 --format=cjs \
    --external:@prisma/ai-print-client \
    --outfile=/tmp/seed-ai-print-bundled.js
  docker cp /tmp/seed-ai-print-bundled.js atlas-ai-print-api-prod:/app/seed.js
  docker exec atlas-ai-print-api-prod node /app/seed.js
  echo "✅ AI-Print seed done"
}

case "$TARGET" in
  pull)        pull_images ;;
  migrate)     run_migrations ;;
  up)          bring_up ;;
  reset-seed)  reset_and_seed ;;
  all)
    pull_images
    run_migrations
    bring_up
    ;;
  demo)
    pull_images
    run_migrations
    bring_up
    reset_and_seed
    ;;
  *)
    echo "Usage: $0 [pull|migrate|up|reset-seed|all|demo]"
    exit 1
    ;;
esac

echo ""
echo "🎉 Deploy complete!"
