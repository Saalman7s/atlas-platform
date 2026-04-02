#!/bin/sh
set -e

echo "📦 Atlas Core — installing dependencies..."
cd /app
pnpm install --frozen-lockfile

echo "🔨 Generating Prisma client..."
pnpm --filter @atlas/database db:generate

echo "✅ Atlas Core ready — node_modules volume is populated."
exec tail -f /dev/null
