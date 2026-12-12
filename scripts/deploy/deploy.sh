#!/bin/bash
# Deploy Atlas Platform on production server — per-app via Compose profiles.
# Run this ON THE SERVER after pushing images with scripts/deploy/turbo-build.sh
#
# Usage:
#   ./scripts/deploy/deploy.sh <app> [pull|migrate|up|all|reset-seed]
#
# <app>   — etebar | payroll | ai-print | ai-print-api | mizban | bonyad-roshd | aatilis-panel | all   (default: all)
# action  — pull | migrate | up | all | reset-seed                      (default: all)
#
# مدل کار: هر اپ در یک Compose profile هم‌نام خودش است و زیرساخت مشترک
# (db, redis, minio) بدون profile است. با دیپلوی هر اپ، فقط همان اپ + وابسته‌هایش
# بالا می‌آیند و اپ‌های دیگرِ در حال اجرا دست‌نخورده می‌مانند.
#
#   ./scripts/deploy/deploy.sh ai-print        → ai-print + ai-print-api + db + redis + minio
#   ./scripts/deploy/deploy.sh bonyad-roshd    → فقط بنیاد + db
#   ./scripts/deploy/deploy.sh etebar up       → فقط بالا آوردن etebar (+ زیرساخت)
#   ./scripts/deploy/deploy.sh all             → همه‌ی اپ‌ها (رفتار قبلی)
#
# Actions:
#   pull        — Pull latest images for the selected app(s)
#   migrate     — Run prisma migrate deploy for the selected app(s)
#   up          — Start / recreate the selected app(s) + shared deps (no build)
#   all         — pull → migrate → up  (standard deploy)
#   reset-seed  — Truncate + re-seed demo data (only meaningful for all/specific app)

set -e

PROJECT_DIR="${ATLAS_DIR:-$HOME/projects/atlas-platform}"
COMPOSE="docker compose -f $PROJECT_DIR/docker-compose.prod.yml --env-file $PROJECT_DIR/.env.production"

APP="${1:-all}"
ACTION="${2:-all}"

# Backward-compat: old signature was `deploy.sh <action>` (app implied = all).
# If the first arg is an action keyword and no second arg was given, treat it as
# `deploy.sh all <action>` so existing docs/commands keep working.
case "$APP" in
  pull|migrate|up|reset-seed|demo)
    if [ -z "${2:-}" ]; then ACTION="$APP"; APP="all"; fi ;;
esac

# app → (compose profiles) + (app services to pull/migrate)
case "$APP" in
  etebar)
    PROFILES="--profile etebar";        APPS="etebar" ;;
  payroll)
    PROFILES="--profile payroll";       APPS="payroll" ;;
  ai-print)
    PROFILES="--profile ai-print";      APPS="ai-print ai-print-api" ;;
  ai-print-api)
    PROFILES="--profile ai-print-api";  APPS="ai-print-api" ;;
  mizban)
    PROFILES="--profile mizban";        APPS="mizban" ;;
  bonyad-roshd)
    PROFILES="--profile bonyad-roshd";  APPS="bonyad-roshd" ;;
  aatilis-panel)
    PROFILES="--profile aatilis-panel"; APPS="aatilis-panel" ;;
  all)
    PROFILES="--profile etebar --profile payroll --profile ai-print --profile mizban --profile aatilis-panel"
    APPS="etebar payroll ai-print ai-print-api mizban aatilis-panel" ;;
  -h|--help|help)
    grep -E '^#( |$)' "$0" | sed 's/^# \{0,1\}//'; exit 0 ;;
  *)
    echo "❌ Unknown app: '$APP'"
    echo "Usage: $0 <etebar|payroll|ai-print|ai-print-api|mizban|bonyad-roshd|aatilis-panel|all> [pull|migrate|up|all|reset-seed]"
    exit 1 ;;
esac

TRUNCATE_SQL='TRUNCATE TABLE "Promotion","Expense","Installment","PurchaseRequest","Introduction","CreditRequest","Contract","SupplierImport","PayrollExport","Notification","Supplier","Personnel","User","Organization" RESTART IDENTITY CASCADE;'

echo "🚀 Atlas Platform Deploy — app: $APP — action: $ACTION"
echo ""

pull_images() {
  echo "⬇️  Pulling images for: $APPS"
  # naming services explicitly activates them even when behind a profile
  $COMPOSE pull $APPS
}

run_migrations() {
  echo "🗄️  Running Prisma migrations for: $APPS"

  for a in $APPS; do
    case "$a" in
      etebar)
        migrate_one etebar prisma.config.etebar.ts
        ;;

      payroll)
        migrate_one payroll prisma.config.payroll.ts
        ;;

      mizban)
        migrate_one mizban prisma.config.mizban.ts
        ;;

      bonyad-roshd)
        migrate_one bonyad-roshd prisma.config.bonyad-roshd.ts
        ;;

      ai-print-api)
        migrate_one ai-print-api prisma.config.ai-print.ts
        ;;

      ai-print)
        : ;;  # داشبورد ai-print مایگریشن مستقل ندارد

      aatilis-panel)
        migrate_one aatilis-panel prisma.config.aatilis.ts
        ;;

    esac
  done

  echo "✅ Migrations done"
}

migrate_one() {
  local service="$1"
  local config="$2"

  resolve_failed_migrations "$service" "$config"

  echo "▶ Migrating $service using $config"

  $COMPOSE run --rm "$service" \
    node_modules/.bin/prisma migrate deploy \
    --config "$config"
}

resolve_failed_migrations() {
  local service="$1"
  local config="$2"
  local status
  local failed

  status=$(
    $COMPOSE run --rm --entrypoint sh "$service" -lc \
    "node_modules/.bin/prisma migrate status --config '$config' 2>&1" || true
  )

  failed=$(printf '%s\n' "$status" |
    awk '/failed/ {
      while (match($0, /[0-9]{14}_[A-Za-z0-9_-]+/)) {
        print substr($0, RSTART, RLENGTH)
        $0 = substr($0, RSTART + RLENGTH)
      }
    }')

  for name in $failed; do
    echo "⚠️ Resolving failed migration for $service: $name"

    $COMPOSE run --rm "$service" \
      node_modules/.bin/prisma migrate resolve \
      --rolled-back "$name" \
      --config "$config"
  done
}

bring_up() {
  echo "🐳 Starting $APP (+ shared deps)..."
  # NOTE: no --remove-orphans in per-app mode — it would delete other apps' containers.
  # --wait blocks until the started services are healthy (relies on their healthchecks).
  $COMPOSE $PROFILES up -d --no-build --wait --wait-timeout 180
  echo "✅ Services started."
  $COMPOSE $PROFILES ps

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

  # Clear Next.js server-side prerendered cache — only for the Next apps we deployed
  echo "🧹 Clearing Next.js server cache..."
  for service in $APPS; do
    case "$service" in etebar|payroll|ai-print|mizban|bonyad-roshd|aatilis-panel) ;; *) continue ;; esac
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

case "$ACTION" in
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
    echo "Usage: $0 <etebar|payroll|ai-print|ai-print-api|mizban|bonyad-roshd|all> [pull|migrate|up|all|reset-seed]"
    exit 1
    ;;
esac

echo ""
echo "🎉 Deploy complete!"
