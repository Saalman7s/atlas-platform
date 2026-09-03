/**
 * اسکریپت تأیید مهاجرت — مقایسه‌ی تعداد ردیف و کوئری‌های تجمیعی بین SQLite و PostgreSQL
 *
 * اجرا:
 *   KALAPIX_DATABASE_URL="postgresql://atlas:atlas@localhost:5432/kalapix_db" \
 *   SQLITE_PATH="..." \
 *   pnpm --filter @atlas/kalapix-api verify:sqlite
 */

import Database from 'better-sqlite3'
import { PrismaPg } from '@prisma/adapter-pg'
import { PrismaClient } from '@prisma/kalapix-client'
import 'dotenv/config'

const SQLITE_PATH = process.env['SQLITE_PATH'] ?? '/home/saeed/projects/بایگانی/kalapix/kalapix_output/kalapix_backup_pre_bulk_reject_20260720_210420.db'
const DB_URL = process.env['KALAPIX_DATABASE_URL']

if (!DB_URL) {
  console.error('خطا: KALAPIX_DATABASE_URL تنظیم نشده است.')
  process.exit(1)
}

function tableExists(db: Database.Database, name: string): boolean {
  const row = db.prepare(`SELECT name FROM sqlite_master WHERE type='table' AND name=?`).get(name) as { name: string } | undefined
  return !!row
}

function sqliteCount(db: Database.Database, table: string): number {
  if (!tableExists(db, table)) return -1
  const row = db.prepare(`SELECT COUNT(*) as cnt FROM "${table}"`).get() as { cnt: number }
  return row.cnt
}

interface CheckResult {
  table: string
  sqlite: number
  postgres: number
  ok: boolean
  note?: string
}

async function main() {
  const sqlite = new Database(SQLITE_PATH, { readonly: true })
  const prisma = new PrismaClient({
    adapter: new PrismaPg({ connectionString: DB_URL! }),
  })

  const results: CheckResult[] = []

  // ---------------------------------------------------------------------------
  // بررسی تعداد ردیف‌ها
  // ---------------------------------------------------------------------------

  const tableMappings: Array<{
    sqliteTable: string
    pgModel: keyof Pick<PrismaClient,
      'site' | 'product' | 'image' | 'match' | 'issue' | 'storeProduct' |
      'syncStatus' | 'skuMap' | 'snappProduct' | 'snappMatch' |
      'imageCandidate' | 'operationLog' | 'processingState' | 'wpSyncLog'
    >
    note?: string
  }> = [
    { sqliteTable: 'sites', pgModel: 'site' },
    { sqliteTable: 'products', pgModel: 'product' },
    { sqliteTable: 'images', pgModel: 'image' },
    { sqliteTable: 'matches', pgModel: 'match' },
    { sqliteTable: 'issues', pgModel: 'issue' },
    { sqliteTable: 'store_products', pgModel: 'storeProduct' },
    { sqliteTable: 'sync_status', pgModel: 'syncStatus' },
    { sqliteTable: 'sku_map', pgModel: 'skuMap' },
    { sqliteTable: 'snapp_products', pgModel: 'snappProduct' },
    { sqliteTable: 'snapp_matches', pgModel: 'snappMatch' },
    { sqliteTable: 'image_candidates', pgModel: 'imageCandidate' },
    { sqliteTable: 'operation_log', pgModel: 'operationLog' },
    { sqliteTable: 'processing_state', pgModel: 'processingState' },
    { sqliteTable: 'wp_sync_log', pgModel: 'wpSyncLog' },
  ]

  for (const { sqliteTable, pgModel, note } of tableMappings) {
    const sqliteN = sqliteCount(sqlite, sqliteTable)
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const pgN = await (prisma[pgModel] as any).count()
    results.push({ table: sqliteTable, sqlite: sqliteN, postgres: pgN, ok: sqliteN === pgN, note })
  }

  // taxonomy_terms: category_tree + برندها
  const catCount = sqliteCount(sqlite, 'category_tree')
  const brandRows = sqlite.prepare(
    "SELECT COUNT(DISTINCT brand) as cnt FROM products WHERE brand IS NOT NULL AND brand != ''"
  ).get() as { cnt: number }
  const expectedTaxoCount = (catCount === -1 ? 0 : catCount) + brandRows.cnt
  const pgTaxoCount = await prisma.taxonomyTerm.count()
  results.push({
    table: 'taxonomy_terms (cat+brand)',
    sqlite: expectedTaxoCount,
    postgres: pgTaxoCount,
    ok: pgTaxoCount >= expectedTaxoCount,
    note: 'برندها اضافه می‌شوند — باید ≥ category_tree + unique brands',
  })

  // product_terms (brand)
  const brandProductCount = (sqlite.prepare(
    "SELECT COUNT(*) as cnt FROM products WHERE brand IS NOT NULL AND brand != ''"
  ).get() as { cnt: number }).cnt
  const pgProductTermCount = await prisma.productTerm.count()
  results.push({
    table: 'product_terms (brand)',
    sqlite: brandProductCount,
    postgres: pgProductTermCount,
    ok: pgProductTermCount === brandProductCount,
  })

  // ---------------------------------------------------------------------------
  // کوئری‌های تجمیعی نمونه
  // ---------------------------------------------------------------------------
  console.log('\n── بررسی تعداد ردیف‌ها ──────────────────────────────────')
  let allOk = true
  for (const r of results) {
    const status = r.ok ? '✅' : '❌'
    const diff = r.sqlite === -1 ? '(جدول وجود ندارد)' : r.ok ? '' : `(اختلاف: ${r.postgres - r.sqlite})`
    console.log(`${status} ${r.table.padEnd(30)} SQLite: ${String(r.sqlite).padStart(8)} | PG: ${String(r.postgres).padStart(8)} ${diff} ${r.note ?? ''}`)
    if (!r.ok) allOk = false
  }

  // ---------------------------------------------------------------------------
  // کوئری‌های تجمیعی عمیق‌تر
  // ---------------------------------------------------------------------------
  console.log('\n── کوئری‌های آماری ──────────────────────────────────────')

  // تصاویر verified
  const sqliteVerified = (sqlite.prepare('SELECT COUNT(*) as cnt FROM images WHERE verified=1').get() as { cnt: number }).cnt
  const pgVerified = await prisma.image.count({ where: { verified: true } })
  checkStat('images.verified', sqliteVerified, pgVerified)
  if (sqliteVerified !== pgVerified) allOk = false

  // sync pending
  const sqlitePending = (sqlite.prepare("SELECT COUNT(*) as cnt FROM sync_status WHERE status='pending'").get() as { cnt: number }).cnt
  const pgPending = await prisma.syncStatus.count({ where: { status: 'pending' } })
  checkStat('sync_status.pending', sqlitePending, pgPending)
  if (sqlitePending !== pgPending) allOk = false

  // issues resolved
  const sqliteResolved = (sqlite.prepare('SELECT COUNT(*) as cnt FROM issues WHERE resolved=1').get() as { cnt: number }).cnt
  const pgResolved = await prisma.issue.count({ where: { resolved: true } })
  checkStat('issues.resolved', sqliteResolved, pgResolved)
  if (sqliteResolved !== pgResolved) allOk = false

  // image_candidates approved
  const sqliteApproved = (sqlite.prepare("SELECT COUNT(*) as cnt FROM image_candidates WHERE status='approved'").get() as { cnt: number }).cnt
  const pgApproved = await prisma.imageCandidate.count({ where: { status: 'approved' } })
  checkStat('image_candidates.approved', sqliteApproved, pgApproved)
  if (sqliteApproved !== pgApproved) allOk = false

  // snapp_matches confirmed
  const sqliteSnappConfirmed = (sqlite.prepare("SELECT COUNT(*) as cnt FROM snapp_matches WHERE status='confirmed'").get() as { cnt: number }).cnt
  const pgSnappConfirmed = await prisma.snappMatch.count({ where: { status: 'confirmed' } })
  checkStat('snapp_matches.confirmed', sqliteSnappConfirmed, pgSnappConfirmed)
  if (sqliteSnappConfirmed !== pgSnappConfirmed) allOk = false

  // unique barcodes در products
  const sqliteBarcodes = (sqlite.prepare('SELECT COUNT(DISTINCT barcode) as cnt FROM products').get() as { cnt: number }).cnt
  const pgBarcodes = (await prisma.product.groupBy({ by: ['barcode'] })).length
  checkStat('products.unique_barcodes', sqliteBarcodes, pgBarcodes)
  if (sqliteBarcodes !== pgBarcodes) allOk = false

  console.log()
  if (allOk) {
    console.log('✅ همه‌ی بررسی‌ها موفق — مهاجرت تأیید شد.')
  } else {
    console.log('❌ برخی بررسی‌ها ناموفق بودند — لاگ بالا را بررسی کنید.')
    process.exitCode = 1
  }

  sqlite.close()
  await prisma.$disconnect()
}

function checkStat(label: string, sqlite: number, pg: number) {
  const ok = sqlite === pg
  console.log(`${ok ? '✅' : '❌'} ${label.padEnd(35)} SQLite: ${String(sqlite).padStart(8)} | PG: ${String(pg).padStart(8)}`)
}

main().catch((err) => {
  console.error('خطا:', err)
  process.exit(1)
})
