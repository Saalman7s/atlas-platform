#!/bin/sh
set -e

echo "🔧 App: $APP_NAME"

# پاک کردن .next/dev cache تا native bindings (oxide, prisma) درست load شوند
APP_NEXT_DIR="/app/core/apps/$APP_NAME/.next"
echo "🧹 Clearing .next/dev cache..."
rm -rf "$APP_NEXT_DIR/dev"

# Migration و seed فقط توسط etebar اجرا می‌شود
if [ "$APP_NAME" = "etebar" ]; then
  echo "⏳ Running migrations..."
  node_modules/.bin/prisma migrate deploy --schema=./core/packages/database/prisma/schema.prisma

  echo "🔍 Checking seed status..."
  USER_COUNT=$(node -e "
  const {PrismaClient} = require('@prisma/client');
  const db = new PrismaClient();
  db.user.count().then(c => { console.log(c); db.\$disconnect(); }).catch(() => { console.log(0); });
  ")

  if [ "$USER_COUNT" = "0" ]; then
    echo "🌱 Empty DB — running seed..."
    cd /app && node_modules/.bin/tsx core/packages/database/prisma/seed.ts
  else
    echo "✅ DB already seeded ($USER_COUNT users), skipping."
  fi
fi

echo "🚀 Starting $APP_NAME dev server on port 3000..."
cd /app/core/apps/$APP_NAME
exec npm run dev
