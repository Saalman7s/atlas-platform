#!/bin/sh
set -e

# Remove yarn from PATH to force Next.js to use pnpm (may fail if non-root)
rm -f /usr/local/bin/yarn /usr/local/bin/yarnpkg 2>/dev/null || true

echo "🔧 Atlas Platform — $APP_NAME (development)"

PRISMA_BIN="/app/node_modules/.bin/prisma"
TSX_BIN="/app/node_modules/.bin/tsx"

echo "🧹 Clearing .next/dev cache..."
rm -rf "/app/apps/$APP_NAME/.next/dev" 2>/dev/null || true

if [ "$APP_NAME" = "etebar" ]; then
  echo "⚙️ Generating etebar prisma client..."
  ETEBAR_DATABASE_URL="$ETEBAR_DATABASE_URL" "$PRISMA_BIN" generate \
    --schema=/app/packages/core/database/prisma/etebar/schema.prisma

  echo "⏳ Running etebar migrations..."
  ETEBAR_DATABASE_URL="$ETEBAR_DATABASE_URL" "$PRISMA_BIN" migrate deploy \
    --schema=/app/packages/core/database/prisma/etebar/schema.prisma

  echo "🔍 Checking etebar seed status..."
  USER_COUNT=$(cd /app/apps/etebar && node -e "
const {PrismaClient} = require('@prisma/etebar-client');
const db = new PrismaClient();
db.user.count().then(c=>{console.log(c);db.\$disconnect();}).catch(()=>{console.log(0);db.\$disconnect();});
" 2>/dev/null || echo 0)

  if [ "$USER_COUNT" = "0" ]; then
    echo "🌱 Empty DB — running etebar seed..."
    cd /app && ETEBAR_DATABASE_URL="$ETEBAR_DATABASE_URL" "$TSX_BIN" \
      packages/core/database/prisma/etebar/seed.ts
  else
    echo "✅ Etebar DB already seeded ($USER_COUNT users), skipping."
  fi
fi

if [ "$APP_NAME" = "payroll" ]; then
  echo "⚙️ Generating payroll prisma client..."
  PAYROLL_DATABASE_URL="$PAYROLL_DATABASE_URL" "$PRISMA_BIN" generate \
    --schema=/app/packages/core/database/prisma/payroll/schema.prisma

  echo "⏳ Running payroll migrations..."
  PAYROLL_DATABASE_URL="$PAYROLL_DATABASE_URL" "$PRISMA_BIN" migrate deploy \
    --schema=/app/packages/core/database/prisma/payroll/schema.prisma

  echo "🔍 Checking payroll seed status..."
  USER_COUNT=$(cd /app/apps/payroll && node -e "
const {PrismaClient} = require('@prisma/payroll-client');
const db = new PrismaClient();
db.user.count().then(c=>{console.log(c);db.\$disconnect();}).catch(()=>{console.log(0);db.\$disconnect();});
" 2>/dev/null || echo 0)

  if [ "$USER_COUNT" = "0" ]; then
    echo "🌱 Empty DB — running payroll seed..."
    cd /app && PAYROLL_DATABASE_URL="$PAYROLL_DATABASE_URL" "$TSX_BIN" \
      packages/core/database/prisma/payroll/seed.ts
  else
    echo "✅ Payroll DB already seeded ($USER_COUNT users), skipping."
  fi
fi

if [ "$APP_NAME" = "ai-print" ]; then
  echo "⚙️ Generating ai-print prisma client..."
  AI_PRINT_DATABASE_URL="$AI_PRINT_DATABASE_URL" "$PRISMA_BIN" generate \
    --schema=/app/packages/core/database/prisma/ai-print/schema.prisma

  echo "⏳ Running ai-print migrations..."
  AI_PRINT_DATABASE_URL="$AI_PRINT_DATABASE_URL" "$PRISMA_BIN" migrate deploy \
    --schema=/app/packages/core/database/prisma/ai-print/schema.prisma

  echo "🔍 Checking ai-print seed status..."
  USER_COUNT=$(cd /app/apps/ai-print && node -e "
const {PrismaClient} = require('@prisma/ai-print-client');
const db = new PrismaClient();
db.user.count().then(c=>{console.log(c);db.\$disconnect();}).catch(()=>{console.log(0);db.\$disconnect();});
" 2>/dev/null || echo 0)

  if [ "$USER_COUNT" = "0" ]; then
    echo "🌱 Empty DB — running ai-print seed..."
    cd /app && AI_PRINT_DATABASE_URL="$AI_PRINT_DATABASE_URL" "$TSX_BIN" \
      packages/core/database/prisma/ai-print/seed.ts
  else
    echo "✅ AI-Print DB already seeded ($USER_COUNT users), skipping."
  fi
fi

if [ "$APP_NAME" = "mizban" ]; then
  echo "⚙️ Generating mizban prisma client..."
  MIZBAN_DATABASE_URL="$MIZBAN_DATABASE_URL" "$PRISMA_BIN" generate \
    --schema=/app/packages/core/database/prisma/mizban/schema.prisma

  echo "⏳ Running mizban migrations..."
  MIZBAN_DATABASE_URL="$MIZBAN_DATABASE_URL" "$PRISMA_BIN" migrate deploy \
    --schema=/app/packages/core/database/prisma/mizban/schema.prisma

  echo "🔍 Checking mizban seed status..."
  USER_COUNT=$(cd /app/apps/mizban && node -e "
const {PrismaClient} = require('@prisma/mizban-client');
const db = new PrismaClient();
db.user.count().then(c=>{console.log(c);db.\$disconnect();}).catch(()=>{console.log(0);db.\$disconnect();});
" 2>/dev/null || echo 0)

  if [ "$USER_COUNT" = "0" ]; then
    echo "🌱 Empty DB — running mizban seed..."
    cd /app && MIZBAN_DATABASE_URL="$MIZBAN_DATABASE_URL" "$TSX_BIN" \
      packages/core/database/prisma/mizban/seed.ts
  else
    echo "✅ Mizban DB already seeded ($USER_COUNT users), skipping."
  fi
fi

echo "🚀 Starting $APP_NAME dev server on port 3000..."
cd /app/apps/$APP_NAME
exec /app/node_modules/.bin/next dev
