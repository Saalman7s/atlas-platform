#!/bin/sh
set -e

echo "⏳ Running migrations..."
node_modules/.bin/prisma migrate deploy

echo "🔍 Checking seed status..."
USER_COUNT=$(node -e "
const {PrismaClient} = require('@prisma/client');
const db = new PrismaClient();
db.user.count().then(c => { console.log(c); db.\$disconnect(); }).catch(() => { console.log(0); });
")

if [ "$USER_COUNT" = "0" ]; then
  echo "🌱 Empty DB — running seed..."
  npm run db:seed
else
  echo "✅ DB already seeded ($USER_COUNT users), skipping."
fi

echo "🚀 Starting dev server..."
exec npm run dev
