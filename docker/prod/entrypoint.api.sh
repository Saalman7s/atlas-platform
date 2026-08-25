#!/bin/sh
set -e

echo "🚀 Atlas Platform — ${SERVICE_NAME:-service} (production)"

if [ "$#" -gt 0 ]; then
  echo "▶ Running command: $*"
  exec "$@"
fi

# SKIP_MIGRATIONS lets multiple containers share one database without
# racing `migrate deploy` at boot (e.g. kalapix-worker sets this — only
# kalapix-api applies migrations).
if [ "${SKIP_MIGRATIONS:-false}" != "true" ]; then
  echo "⏳ Running ${SERVICE_NAME:-service} migrations..."
  # Prisma 7 moved the datasource url out of the schema file and into
  # prisma.config.ts, so migrate/generate need --config instead of --schema.
  node_modules/.bin/prisma migrate deploy --config=./prisma.config.ts
fi

echo "▶ Starting ${SERVICE_NAME:-service}..."
exec node dist/main.js
