#!/bin/bash
# Reset & re-seed Etebar database with demo data (dev or production)
# Usage:
#   ./scripts/reset-and-seed-etebar.sh            # development
#   ./scripts/reset-and-seed-etebar.sh production  # production (requires confirmation)

set -e
ENV=${1:-development}
TRUNCATE_SQL='TRUNCATE TABLE "Promotion","Expense","Installment","PurchaseRequest","Introduction","CreditRequest","Contract","SupplierImport","PayrollExport","Notification","Supplier","Personnel","User","Organization" RESTART IDENTITY CASCADE;'

if [ "$ENV" = "production" ]; then
  echo "⚠️  WARNING: This will DELETE all data in production etebar_db!"
  read -p "Type 'yes' to continue: " confirm
  [ "$confirm" = "yes" ] || { echo "Aborted."; exit 1; }

  echo "🗑️  Truncating production tables..."
  ssh -p 2488 aatilis.ir "docker exec atlas-postgres-prod psql -U atlas -d etebar_db -c \"$TRUNCATE_SQL\""

  echo "🌱 Building and seeding..."
  node_modules/.bin/esbuild packages/core/database/prisma/etebar/seed.ts \
    --bundle --platform=node --target=node18 --format=cjs \
    --external:@prisma/etebar-client --outfile=/tmp/seed-etebar-bundled.js
  scp -P 2488 /tmp/seed-etebar-bundled.js aatilis.ir:/tmp/seed-etebar-bundled.js
  ssh -p 2488 aatilis.ir "docker cp /tmp/seed-etebar-bundled.js atlas-etebar-prod:/app/seed.js && docker exec atlas-etebar-prod node /app/seed.js"
else
  echo "🗑️  Truncating dev tables..."
  docker exec atlas-postgres-dev psql -U atlas -d etebar_db -c "$TRUNCATE_SQL"
  echo "🌱 Seeding dev database..."
  pnpm --filter @atlas/database db:seed:etebar
fi

echo "✅ Done!"
