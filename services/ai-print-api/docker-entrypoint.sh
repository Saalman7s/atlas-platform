#!/bin/sh
set -e

echo "🚀 AI Print API — production"

if [ -f "./node_modules/.bin/prisma" ]; then
  echo "⚙️ Generating prisma client..."
  ./node_modules/.bin/prisma generate --schema prisma/schema.prisma

  echo "⏳ Running migrations..."
  ./node_modules/.bin/prisma migrate deploy --schema prisma/schema.prisma
else
  echo "⚠️  Prisma not found, skipping migrations"
fi

echo "▶ Starting API server..."
exec node dist/main.js
