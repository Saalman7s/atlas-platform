#!/bin/sh
set -e

echo "🚀 Atlas Platform — $APP_NAME (production)"

if [ "$#" -gt 0 ]; then
  echo "▶ Running command: $*"
  exec "$@"
fi

# Resolve any previously-failed migrations so migrate deploy can proceed.
# Prisma refuses to apply new migrations if a failed one is recorded.
resolve_failed_migrations() {
  SCHEMA="$1"
  FAILED=$(node_modules/.bin/prisma migrate status --schema="$SCHEMA" 2>&1 \
    | awk '/failed/ { for (i = 1; i <= NF; i++) if ($i ~ /^[0-9]{14}_[a-zA-Z0-9_-]+$/) print $i }' || true)
  for NAME in $FAILED; do
    echo "⚠️  Resolving failed migration: $NAME"
    node_modules/.bin/prisma migrate resolve --rolled-back "$NAME" \
      --schema="$SCHEMA"
  done
}

if [ "$APP_NAME" = "etebar" ]; then
  resolve_failed_migrations ./prisma/etebar/schema.prisma
  echo "⏳ Running etebar migrations..."
  node_modules/.bin/prisma migrate deploy \
    --schema=./prisma/etebar/schema.prisma
fi

if [ "$APP_NAME" = "payroll" ]; then
  resolve_failed_migrations ./prisma/payroll/schema.prisma
  echo "⏳ Running payroll migrations..."
  node_modules/.bin/prisma migrate deploy \
    --schema=./prisma/payroll/schema.prisma
fi

if [ "$APP_NAME" = "ai-print" ]; then
  resolve_failed_migrations ./prisma/ai-print/schema.prisma
  echo "⏳ Running ai-print migrations..."
  node_modules/.bin/prisma migrate deploy \
    --schema=./prisma/ai-print/schema.prisma
fi

if [ "$APP_NAME" = "mizban" ]; then
  resolve_failed_migrations ./prisma/mizban/schema.prisma
  echo "⏳ Running mizban migrations..."
  node_modules/.bin/prisma migrate deploy \
    --schema=./prisma/mizban/schema.prisma

  echo "🔍 Ensuring mizban SuperAdmin exists..."
  MIZBAN_DATABASE_URL="$MIZBAN_DATABASE_URL" node ./prisma/mizban/seed-prod.js
fi

echo "▶ Starting server..."
cd /app/apps/${APP_NAME}
exec node server.js
