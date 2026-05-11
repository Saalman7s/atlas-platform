#!/bin/sh
set -e

echo "🚀 Atlas Platform — ai-print-api (production)"

echo "⏳ Running ai-print-api migrations..."
# Schema is now a symlink to packages/core/database/prisma/ai-print/schema.prisma
node_modules/.bin/prisma migrate deploy --schema=./prisma/schema.prisma

echo "▶ Starting API server..."
exec node dist/services/ai-print-api/src/main.js
