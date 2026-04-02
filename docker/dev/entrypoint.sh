#!/bin/sh
set -e

echo "🔧 Atlas Platform — $APP_NAME (development)"

PRISMA_BIN="/app/node_modules/.bin/prisma"
TSX_BIN="/app/node_modules/.bin/tsx"

# پاک کردن .next/dev cache
echo "🧹 Clearing .next/dev cache..."
rm -rf "/app/core/apps/$APP_NAME/.next/dev"

# Migration و seed فقط توسط etebar
if [ "$APP_NAME" = "etebar" ]; then
  echo "⏳ Running migrations..."
  "$PRISMA_BIN" migrate deploy --schema=/app/core/packages/database/prisma/schema.prisma

  echo "🔍 Checking seed status..."
  USER_COUNT=$(cd /app/core/apps/etebar && node -e "
const {PrismaClient} = require('@prisma/client');
const db = new PrismaClient({datasources:{db:{url:process.env.DATABASE_URL}}});
db.user.count().then(c=>{console.log(c);db.\$disconnect();}).catch(()=>{console.log(0);db.\$disconnect();});
" 2>/dev/null || echo 0)

  if [ "$USER_COUNT" = "0" ]; then
    echo "🌱 Empty DB — running seed..."
    cd /app && "$TSX_BIN" core/packages/database/prisma/seed.ts
  else
    echo "✅ DB already seeded ($USER_COUNT users), skipping."
  fi
fi

echo "🚀 Starting $APP_NAME dev server on port 3000..."
cd /app/core/apps/$APP_NAME
exec /app/node_modules/.bin/next dev
