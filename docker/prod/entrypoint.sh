#!/bin/sh
set -e

echo "🚀 Atlas Platform — $APP_NAME (production)"

if [ "$APP_NAME" = "etebar" ]; then
  echo "⏳ Running etebar migrations..."
  node_modules/.bin/prisma migrate deploy \
    --schema=./prisma/etebar/schema.prisma
fi

if [ "$APP_NAME" = "payroll" ]; then
  echo "⏳ Running payroll migrations..."
  node_modules/.bin/prisma migrate deploy \
    --schema=./prisma/payroll/schema.prisma
fi

if [ "$APP_NAME" = "ai-print" ]; then
  echo "⏳ Running ai-print migrations..."
  node_modules/.bin/prisma migrate deploy \
    --schema=./prisma/ai-print/schema.prisma
fi

echo "▶ Starting server..."
exec node server.js
