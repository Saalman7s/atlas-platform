#!/bin/bash
# Go-live: wipe demo data, create real admin user, ready for production use
# Usage: ./scripts/go-live-etebar.sh [production|development]

set -e
ENV=${1:-development}

echo "⚠️  This will DELETE all demo data and create a fresh admin user."
read -p "Admin name: " ADMIN_NAME
read -p "Admin email: " ADMIN_EMAIL
read -p "Admin phone: " ADMIN_PHONE
read -s -p "Admin password: " ADMIN_PASS
echo ""
read -p "Type 'yes' to continue: " confirm
[ "$confirm" = "yes" ] || { echo "Aborted."; exit 1; }

# Build go-live script inline
cat > /tmp/go-live-etebar.js << JSEOF
const { PrismaClient } = require('@prisma/etebar-client')
const bcrypt = require('bcryptjs')
const db = new PrismaClient()
async function main() {
  console.log('🗑️  Wiping demo data...')
  await db.\$executeRawUnsafe('TRUNCATE TABLE "Promotion","Expense","Installment","Introduction","CreditRequest","Contract","SupplierImport","PayrollExport","Notification","Supplier","Personnel","User","Organization","ActivityLog","SystemSetting" RESTART IDENTITY CASCADE')
  const password = await bcrypt.hash(process.env.ADMIN_PASS, 10)
  await db.user.create({ data: {
    email: process.env.ADMIN_EMAIL,
    name: process.env.ADMIN_NAME,
    phone: process.env.ADMIN_PHONE,
    password,
    role: 'SUPER_ADMIN',
  }})
  console.log('✅ Done! Login: ' + process.env.ADMIN_EMAIL)
}
main().catch(e => { console.error(e); process.exit(1) }).finally(() => db.\$disconnect())
JSEOF

if [ "$ENV" = "production" ]; then
  node_modules/.bin/esbuild /tmp/go-live-etebar.js \
    --bundle --platform=node --target=node18 --format=cjs \
    --external:@prisma/etebar-client --outfile=/tmp/go-live-etebar-bundled.js
  scp -P 2488 /tmp/go-live-etebar-bundled.js aatilis.ir:/tmp/go-live-etebar-bundled.js
  ssh -p 2488 aatilis.ir "docker cp /tmp/go-live-etebar-bundled.js atlas-etebar-prod:/app/go-live.js && \
    docker exec -e ADMIN_NAME='$ADMIN_NAME' -e ADMIN_EMAIL='$ADMIN_EMAIL' -e ADMIN_PHONE='$ADMIN_PHONE' -e ADMIN_PASS='$ADMIN_PASS' \
    atlas-etebar-prod node /app/go-live.js"
else
  ADMIN_NAME="$ADMIN_NAME" ADMIN_EMAIL="$ADMIN_EMAIL" ADMIN_PHONE="$ADMIN_PHONE" ADMIN_PASS="$ADMIN_PASS" \
    node /tmp/go-live-etebar.js
fi
