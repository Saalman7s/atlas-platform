// seed — base data for barname (carrier management platform).
//
// Runs on a customer server one day — keep this file empty of demo strings
// (city names, person names, waybills). All demo content is seed-demo.ts
// (card 3), which this script does not know about and must not import.
//
// idempotent: every run leaves the same state (upsert only, no truncate).
//
// Run: pnpm --filter @atlas/database db:seed:barname

import { PrismaPg } from '@prisma/adapter-pg'
import { PrismaClient } from '@prisma/barname-client'

const adapter = new PrismaPg({ connectionString: process.env.BARNAME_DATABASE_URL })
const db = new PrismaClient({ adapter })

async function main() {
  console.log('🌱 Seeding barname database...')

  // ── Carrier (tenant) ───────────────────────────────────────
  // One carrier for now (ت۱ — carrierId is scoped on every query from day
  // one even though there is a single row).
  const carrier = await db.carrier.upsert({
    where: { id: 'carrier-base' },
    update: { name: 'باربری پایه' },
    create: { id: 'carrier-base', name: 'باربری پایه' },
  })

  // ── Settlement rule ───────────────────────────────────────
  // Placeholder percent + fixed amount, labelled "نمونه" in the report UI
  // (ت۱۰) — adjustable later, not a real commercial term.
  await db.settlementRule.upsert({
    where: { id: 'settlement-base' },
    update: { percent: 0, fixedAmount: 0, label: 'نمونه' },
    create: {
      id: 'settlement-base',
      carrierId: carrier.id,
      percent: 0,
      fixedAmount: 0,
      label: 'نمونه',
    },
  })

  console.log('✅ barname base seed done.')
}

main()
  .catch((err) => {
    console.error(err)
    process.exit(1)
  })
  .finally(async () => {
    await db.$disconnect()
  })
