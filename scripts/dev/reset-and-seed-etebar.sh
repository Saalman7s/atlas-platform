#!/bin/bash
# Reset & re-seed Etebar database with demo data (dev or production)
# Usage:
#   ./scripts/dev/reset-and-seed-etebar.sh            # development
#   ./scripts/dev/reset-and-seed-etebar.sh production  # production (requires confirmation)

set -e
ENV=${1:-development}
DEL=${2:-nodelete}
TRUNCATE_SQL='TRUNCATE TABLE "Promotion","Expense","Installment","PurchaseRequest","Introduction","CreditRequest","Contract","SupplierImport","PayrollExport","Notification","Supplier","Personnel","User","Organization" RESTART IDENTITY CASCADE;'

if [ "$ENV" = "production" ]; then
  if [ "$DEL" = "delete" ]; then
  echo "⚠️  WARNING: This will DELETE all data in production etebar_db!"
  read -p "Type 'yes' to continue: " confirm
  [ "$confirm" = "yes" ] || { echo "Aborted."; exit 1; }
  
  echo "🗑️  Truncating production tables..."
  ssh -p 2488 193.151.145.132 "docker exec atlas-postgres-prod psql -U atlas -d etebar_db -c '$TRUNCATE_SQL'"
  fi
  echo "🌱 Building and seeding..."
  node_modules/.bin/esbuild packages/core/database/prisma/etebar/seed.ts \
    --bundle --platform=node --target=node18 --format=cjs \
    --external:@prisma/etebar-client --outfile=/tmp/seed-etebar-bundled.js
  node_modules/.bin/esbuild packages/core/database/prisma/etebar/seeds/seed-org-units.ts \
    --bundle --platform=node --target=node18 --format=cjs \
    --external:@prisma/etebar-client --outfile=/tmp/seed-org-units.js
  scp -P 2488 /tmp/seed-etebar-bundled.js 193.151.145.132:/tmp/seed-etebar-bundled.js
  scp -P 2488 /tmp/seed-org-units.js 193.151.145.132:/tmp/seed-org-units.js
  ssh -p 2488 193.151.145.132 "docker cp /tmp/seed-etebar-bundled.js atlas-etebar-prod:/app/seed.js && docker exec atlas-etebar-prod node /app/seed.js"
  ssh -p 2488 193.151.145.132 "docker cp /tmp/seed-org-units.js atlas-etebar-prod:/app/seed-org-units.js && docker exec atlas-etebar-prod node /app/seed-org-units.js"
else
  echo "🗑️  Truncating dev tables..."
  docker exec atlas-postgres-dev psql -U atlas -d etebar_db -c "$TRUNCATE_SQL"
  echo "🌱 Seeding dev database..."
  pnpm --filter @atlas/database db:seed:etebar
fi

echo "✅ Done!"
