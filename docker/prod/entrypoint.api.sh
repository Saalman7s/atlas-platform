#!/bin/sh
set -e

echo "🚀 Atlas Platform — ai-print-api (production)"

if [ "$#" -gt 0 ]; then
  echo "▶ Running command: $*"
  exec "$@"
fi

echo "⏳ Running ai-print-api migrations..."
# Schema is now a symlink to packages/core/database/prisma/ai-print/schema.prisma.
# Prisma 7 moved the datasource url out of the schema file and into
# prisma.config.ts, so migrate/generate need --config instead of --schema.
node_modules/.bin/prisma migrate deploy --config=./prisma.config.ts

echo "▶ Starting API server..."
exec node dist/main.js
