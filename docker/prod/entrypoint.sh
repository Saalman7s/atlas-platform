#!/bin/sh
set -e

echo "🚀 Atlas Platform — $APP_NAME (production)"

if [ "$APP_NAME" = "etebar" ]; then
  # echo "⚙️ Generating etebar prisma client..."
  # node_modules/.bin/prisma generate \
  #   --schema=./prisma/etebar/schema.prisma

  echo "⏳ Running etebar migrations..."
  node_modules/.bin/prisma migrate deploy \
    --schema=./prisma/etebar/schema.prisma
fi

if [ "$APP_NAME" = "payroll" ]; then
  # echo "⚙️ Generating payroll prisma client..."
  # node_modules/.bin/prisma generate \
  #   --schema=./prisma/payroll/schema.prisma

  echo "⏳ Running payroll migrations..."
  node_modules/.bin/prisma migrate deploy \
    --schema=./prisma/payroll/schema.prisma
fi

if [ "$APP_NAME" = "ai-print" ]; then
  # echo "⚙️ Generating ai-print prisma client..."
  # node_modules/.bin/prisma generate \
  #   --schema=./prisma/ai-print/schema.prisma

  echo "⏳ Running ai-print migrations..."
  node_modules/.bin/prisma migrate deploy \
    --schema=./prisma/ai-print/schema.prisma
fi

echo "▶ Starting server..."
cd /app/apps/${APP_NAME}
exec node server.js
