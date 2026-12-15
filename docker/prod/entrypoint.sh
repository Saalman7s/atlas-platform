#!/bin/sh
set -e

echo "🚀 Atlas Platform — $APP_NAME (production)"

if [ "$#" -gt 0 ]; then
  echo "▶ Running command: $*"
  exec "$@"
fi

# Resolve any previously-failed migrations so migrate deploy can proceed.
# Prisma refuses to apply new migrations if a failed one is recorded.
# Prisma 7 moved the datasource url out of the schema file and into
# prisma.config.<app>.ts, so migrate/status need --config instead of --schema.
resolve_failed_migrations() {
  CONFIG="$1"
  FAILED=$(node_modules/.bin/prisma migrate status --config="$CONFIG" 2>&1 \
    | awk '/failed/ { for (i = 1; i <= NF; i++) if ($i ~ /^[0-9]{14}_[a-zA-Z0-9_-]+$/) print $i }' || true)
  for NAME in $FAILED; do
    echo "⚠️  Resolving failed migration: $NAME"
    node_modules/.bin/prisma migrate resolve --rolled-back "$NAME" \
      --config="$CONFIG"
  done
}

if [ "$APP_NAME" = "etebar" ]; then
  resolve_failed_migrations ./prisma.config.etebar.ts
  echo "⏳ Running etebar migrations..."
  node_modules/.bin/prisma migrate deploy \
    --config=./prisma.config.etebar.ts
fi

if [ "$APP_NAME" = "payroll" ]; then
  resolve_failed_migrations ./prisma.config.payroll.ts
  echo "⏳ Running payroll migrations..."
  node_modules/.bin/prisma migrate deploy \
    --config=./prisma.config.payroll.ts
fi

if [ "$APP_NAME" = "ai-print" ]; then
  resolve_failed_migrations ./prisma.config.ai-print.ts
  echo "⏳ Running ai-print migrations..."
  node_modules/.bin/prisma migrate deploy \
    --config=./prisma.config.ai-print.ts
fi

if [ "$APP_NAME" = "mizban" ]; then
  resolve_failed_migrations ./prisma.config.mizban.ts
  echo "⏳ Running mizban migrations..."
  node_modules/.bin/prisma migrate deploy \
    --config=./prisma.config.mizban.ts

  echo "🔍 Ensuring mizban SuperAdmin exists..."
  MIZBAN_DATABASE_URL="$MIZBAN_DATABASE_URL" node ./prisma/mizban/seed-prod.js
fi

if [ "$APP_NAME" = "roshdaneh" ]; then
  resolve_failed_migrations ./prisma.config.roshdaneh.ts
  echo "⏳ Running roshdaneh migrations..."
  node_modules/.bin/prisma migrate deploy     --config=./prisma.config.roshdaneh.ts
fi

if [ "$APP_NAME" = "bonyad-roshd" ]; then
  resolve_failed_migrations ./prisma.config.bonyad-roshd.ts
  echo "⏳ Running bonyad-roshd migrations..."
  node_modules/.bin/prisma migrate deploy \
    --config=./prisma.config.bonyad-roshd.ts
fi

if [ "$APP_NAME" = "aatilis-panel" ]; then
  resolve_failed_migrations ./prisma.config.aatilis.ts
  echo "⏳ Running aatilis-panel migrations..."
  node_modules/.bin/prisma migrate deploy \
    --config=./prisma.config.aatilis.ts
fi

if [ "$APP_NAME" = "bazaar" ]; then
  resolve_failed_migrations ./prisma.config.bazaar.ts
  echo "⏳ Running bazaar migrations..."
  node_modules/.bin/prisma migrate deploy \
    --config=./prisma.config.bazaar.ts

  echo "🔍 Ensuring bazaar SuperAdmin exists..."
  BAZAAR_DATABASE_URL="$BAZAAR_DATABASE_URL" node ./prisma/bazaar/seed-prod.js
fi

if [ "$APP_NAME" = "vakil-yar" ]; then
  resolve_failed_migrations ./prisma.config.vakil-yar.ts
  echo "⏳ Running vakil-yar migrations..."
  node_modules/.bin/prisma migrate deploy \
    --config=./prisma.config.vakil-yar.ts
fi

echo "▶ Starting server..."
cd /app/apps/${APP_NAME}
exec node server.js
