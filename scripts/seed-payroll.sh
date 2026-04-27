#!/bin/bash
# Seed payroll database in production
# Usage: ./scripts/seed-payroll.sh
set -e

PROJECT_DIR="${ATLAS_DIR:-$HOME/projects/atlas-platform}"
COMPOSE="docker compose -f $PROJECT_DIR/docker-compose.prod.yml --env-file $PROJECT_DIR/.env.production"

echo "🌱 Seeding payroll production database..."
echo ""
echo "⚠️  This will create default admin users if they don't exist."
read -p "Continue? (yes/no): " confirm
[ "$confirm" = "yes" ] || { echo "Aborted."; exit 1; }

# Bundle seed script and copy into running container
node_modules/.bin/esbuild packages/core/database/prisma/payroll/seed.ts \
  --bundle --platform=node --target=node18 --format=cjs \
  --external:@prisma/payroll-client \
  --outfile=/tmp/seed-payroll-bundled.js

docker cp /tmp/seed-payroll-bundled.js atlas-payroll-prod:/app/seed.js
docker exec atlas-payroll-prod node /app/seed.js
echo "✅ Payroll seed complete!"
