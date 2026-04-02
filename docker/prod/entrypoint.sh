#!/bin/sh
set -e

echo "🚀 Atlas Platform — $APP_NAME (production)"

if [ "$APP_NAME" = "etebar" ]; then
  echo "⏳ Running migrations..."
  node_modules/.bin/prisma migrate deploy --schema=./prisma/schema.prisma
fi

echo "▶ Starting server..."
exec node server.js
