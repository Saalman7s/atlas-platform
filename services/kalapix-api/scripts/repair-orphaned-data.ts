/**
 * One-off repair for three data gaps carried over verbatim by
 * migrate-from-sqlite.ts from Python's own never-repaired sqlite db.
 * Port of db_repair.py's `repair_database()` — minus `backup_database()`
 * (SQLite-specific; Postgres has its own backup tooling) — run against
 * Postgres directly instead of SQLite.
 *
 * Root cause: Python had a `db_repair.py` maintenance script for exactly
 * these three gaps, but it was never run against the sqlite db before
 * that db was migrated to Postgres, so all three gaps carried over as-is.
 * `import-store-excel.ts` now backfills missing Product rows going
 * forward (see its own comment) — this script is only for what already
 * accumulated before that fix existed. Safe to re-run: every step only
 * touches rows still matching its own "broken" condition.
 *
 * Run:
 *   KALAPIX_DATABASE_URL="postgresql://atlas:atlas@db:5432/kalapix_db" \
 *   tsx scripts/repair-orphaned-data.ts
 */
import { PrismaPg } from '@prisma/adapter-pg'
import { PrismaClient } from '@prisma/kalapix-client'
import 'dotenv/config'

const DB_URL = process.env['KALAPIX_DATABASE_URL']
if (!DB_URL) {
  console.error('خطا: KALAPIX_DATABASE_URL باید تنظیم شود.')
  process.exit(1)
}

const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString: DB_URL! }) })

/** Lenient barcode extraction for repair only (3-14 digits) — port of
 * db_repair.py's `_extract_barcode_from_filename`. Deliberately more
 * permissive than ingest's `extractBarcodeFromFilename` (8-14 digits),
 * which guards against false positives during normal ingestion; here
 * we're filling in known-broken rows from store data, same as Python. */
function extractBarcodeLenient(filename: string): string {
  const stem = filename.includes('.') ? filename.slice(0, filename.lastIndexOf('.')) : filename
  const prefix = /^(\d{3,14})/.exec(stem)
  if (prefix) return prefix[1]!
  const anywhere = /(\d{3,14})/.exec(stem)
  return anywhere ? anywhere[1]! : ''
}

/** Port of `_update_local_image_barcodes`. */
async function fillLocalImageBarcodes(): Promise<number> {
  const rows = await prisma.image.findMany({
    where: { source: 'local', barcode: '' },
    select: { id: true, filename: true },
  })
  let updated = 0
  for (const r of rows) {
    const bc = extractBarcodeLenient(r.filename)
    if (!bc) continue
    await prisma.image.update({ where: { id: r.id }, data: { barcode: bc } })
    updated++
  }
  return updated
}

/** Port of `_insert_missing_products_from_store`. */
async function insertMissingProducts(): Promise<number> {
  const rows = await prisma.$queryRaw<{ barcode: string; name: string }[]>`
    SELECT sp.barcode, MAX(sp.name) AS name
    FROM store_products sp
    WHERE NOT EXISTS (SELECT 1 FROM products p WHERE p.barcode = sp.barcode)
    GROUP BY sp.barcode
  `
  if (!rows.length) return 0
  const result = await prisma.product.createMany({
    data: rows.map((r) => ({ barcode: r.barcode, name: r.name ?? '', version: 'wc', sourceFile: 'store_products_repair' })),
    skipDuplicates: true,
  })
  return result.count
}

/** Port of `_ensure_matches_for_store_barcodes`. */
async function ensureMatchesForStoreBarcodes(maxImagesPerBarcode = 3): Promise<{ created: number; touchedBarcodes: number }> {
  const spBarcodes = await prisma.storeProduct.findMany({
    where: { barcode: { not: '' } },
    select: { barcode: true },
    distinct: ['barcode'],
  })

  let created = 0
  let touchedBarcodes = 0
  let processed = 0

  for (const { barcode } of spBarcodes) {
    processed++
    if (processed % 2000 === 0) console.log(`  ensure-matches: ${processed}/${spBarcodes.length}`)

    const hasVerifiedMatch = await prisma.match.findFirst({
      where: { product: { barcode }, image: { verified: true, isDuplicate: false } },
      select: { id: true },
    })
    if (hasVerifiedMatch) continue

    const product = await prisma.product.findFirst({ where: { barcode }, orderBy: { id: 'desc' }, select: { id: true } })
    if (!product) continue

    const imgs = await prisma.image.findMany({
      where: {
        verified: true,
        isDuplicate: false,
        OR: [{ barcode }, { filename: { startsWith: barcode } }],
      },
      orderBy: { id: 'asc' },
      take: maxImagesPerBarcode,
      select: { id: true, barcode: true },
    })
    if (!imgs.length) continue

    let slot = 1
    let any = false
    for (const img of imgs) {
      const method = img.barcode === barcode ? 'repair_barcode' : 'repair_filename'
      const confidence = method === 'repair_barcode' ? 0.95 : 0.85
      try {
        await prisma.match.create({ data: { productId: product.id, imageId: img.id, slot, confidence, method } })
        created++
        any = true
      } catch {
        // @@unique([productId, imageId]) — already matched, same as Python's INSERT OR IGNORE
      }
      slot++
    }
    if (any) touchedBarcodes++
  }

  return { created, touchedBarcodes }
}

async function main() {
  console.log('🔧 KalaPix DB Repair (Postgres)')

  const imagesBarcodeFilled = await fillLocalImageBarcodes()
  console.log(`  images_barcode_filled: ${imagesBarcodeFilled}`)

  const productsCreated = await insertMissingProducts()
  console.log(`  products_created: ${productsCreated}`)

  const { created: matchesCreated, touchedBarcodes } = await ensureMatchesForStoreBarcodes()
  console.log(`  matches_created: ${matchesCreated}`)
  console.log(`  barcodes_with_new_match: ${touchedBarcodes}`)

  console.log('\n✅ Repair done.')
}

main()
  .catch((err) => {
    console.error('خطا در تعمیر:', err)
    process.exit(1)
  })
  .finally(() => prisma.$disconnect())
