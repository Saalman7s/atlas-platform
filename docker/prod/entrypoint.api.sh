#!/bin/sh
set -e

echo "🚀 Atlas Platform — ai-print-api (production)"

echo "⏳ Running ai-print-api migrations..."
node_modules/.bin/prisma migrate deploy \
  --schema=./prisma/schema.prisma

echo "▶ Starting API server..."
exec node dist/services/ai-print-api/src/main.js
