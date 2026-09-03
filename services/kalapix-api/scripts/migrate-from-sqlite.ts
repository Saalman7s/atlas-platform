/**
 * اسکریپت مهاجرت داده از SQLite به PostgreSQL
 *
 * اجرا:
 *   KALAPIX_DATABASE_URL="postgresql://atlas:atlas@localhost:5432/kalapix_db" \
 *   SQLITE_PATH="/home/saeed/projects/بایگانی/kalapix/kalapix_output/kalapix_backup_pre_bulk_reject_20260720_210420.db" \
 *   pnpm --filter @atlas/kalapix-api migrate:sqlite
 *
 * ویژگی‌ها:
 * - حفظ ID اصلی تمام جداول (برای سلامت FK ها)
 * - تبدیل category_tree/category_map → taxonomy_term/taxonomy_map با kind='category'
 * - نرمال‌سازی ۲۵۰ برند متن‌آزاد → نودهای kind='brand' + product_term
 * - رمزنگاری wc_secret/wp_app_password با @atlas/crypto
 * - بازنشانی sequence های Postgres بعد از insert
 */

import Database from 'better-sqlite3'
import { PrismaPg } from '@prisma/adapter-pg'
import { PrismaClient } from '@prisma/kalapix-client'
import { AesGcmService } from '@atlas/crypto'
import pg from 'pg'
import 'dotenv/config'

const SQLITE_PATH = process.env['SQLITE_PATH'] ?? '/home/saeed/projects/بایگانی/kalapix/kalapix_output/kalapix_backup_pre_bulk_reject_20260720_210420.db'
const DB_URL = process.env['KALAPIX_DATABASE_URL']

if (!DB_URL) {
  console.error('خطا: KALAPIX_DATABASE_URL تنظیم نشده است.')
  process.exit(1)
}

const crypto = new AesGcmService({ envKey: 'ATLAS_ENCRYPTION_KEY', devFallback: 'kalapix-migration-dev-key' })

// ---------------------------------------------------------------------------
// helpers
// ---------------------------------------------------------------------------

function nullStr(v: unknown): string {
  if (v === null || v === undefined) return ''
  return String(v)
}

function nullInt(v: unknown): number {
  if (v === null || v === undefined) return 0
  return Number(v) || 0
}

function nullBool(v: unknown): boolean {
  return Boolean(v)
}

function nullDateTime(v: unknown): Date | null {
  if (!v) return null
  try { return new Date(String(v)) } catch { return null }
}

function tableExists(db: Database.Database, name: string): boolean {
  const row = db.prepare(`SELECT name FROM sqlite_master WHERE type='table' AND name=?`).get(name) as { name: string } | undefined
  return !!row
}

async function resetSequence(prisma: PrismaClient, tableName: string, idColumn = 'id'): Promise<void> {
  await prisma.$executeRawUnsafe(
    `SELECT setval(pg_get_serial_sequence('"${tableName}"', '${idColumn}'), COALESCE(MAX("${idColumn}"), 0) + 1, false) FROM "${tableName}"`
  )
}

/**
 * bulk insert با raw SQL — INSERT ... ON CONFLICT DO NOTHING
 * برای جداول سنگین جایگزین prisma.$transaction([upsert, ...]) می‌شود.
 * cols: نام ستون‌ها
 * casts: cast اختیاری per-column مثل '::jsonb' (رشتهٔ خالی = بدون cast)
 * rowFn: تبدیل هر ردیف SQLite به آرایه مقادیر با همان ترتیب cols
 */
async function bulkInsert<T>(
  pool: pg.Pool,
  table: string,
  cols: string[],
  casts: string[],
  rows: T[],
  rowFn: (r: T) => unknown[],
  batchSize = 500,
  label = table,
): Promise<void> {
  if (!rows.length) return
  const colList = cols.map((c) => `"${c}"`).join(', ')
  for (let i = 0; i < rows.length; i += batchSize) {
    const batch = rows.slice(i, i + batchSize)
    const values: unknown[] = []
    const placeholders = batch.map((r) => {
      const vals = rowFn(r)
      const start = values.length + 1
      values.push(...vals)
      return `(${vals.map((_, j) => `$${start + j}${casts[j] ?? ''}`).join(', ')})`
    })
    await pool.query(
      `INSERT INTO "${table}" (${colList}) VALUES ${placeholders.join(', ')} ON CONFLICT DO NOTHING`,
      values,
    )
    process.stdout.write(`  ${label}: ${Math.min(i + batchSize, rows.length)}/${rows.length}\r`)
  }
  console.log()
}

// ---------------------------------------------------------------------------
// main
// ---------------------------------------------------------------------------

async function main() {
  console.log(`SQLite: ${SQLITE_PATH}`)
  console.log(`Postgres: ${DB_URL!.replace(/:\/\/.*@/, '://***@')}`)
  console.log()

  const sqlite = new Database(SQLITE_PATH, { readonly: true })
  const pool = new pg.Pool({ connectionString: DB_URL! })
  const prisma = new PrismaClient({
    adapter: new PrismaPg(pool),
  })

  try {
    await migrateSites(sqlite, prisma)
    const productIdRemap = await migrateProducts(sqlite, prisma, pool)
    await migrateImages(sqlite, pool, prisma)
    await migrateSnappProducts(sqlite, prisma)
    await migrateStoreProducts(sqlite, pool, prisma)
    await migrateSkuMap(sqlite, prisma)
    await migrateMatches(sqlite, pool, prisma, productIdRemap)
    await migrateSyncStatuses(sqlite, pool, prisma)
    await migrateSnappMatches(sqlite, prisma)
    await migrateImageCandidates(sqlite, pool, prisma)
    await migrateIssues(sqlite, prisma)
    await migrateOperationLogs(sqlite, prisma)
    await migrateProcessingState(sqlite, prisma)
    await migrateWpSyncLog(sqlite, prisma)
    await migrateCategoryTree(sqlite, prisma)
    await migrateProductSources(sqlite, prisma)
    await normalizeBrands(sqlite, prisma, productIdRemap)

    console.log('\n✅ مهاجرت کامل شد.')
  } finally {
    sqlite.close()
    await prisma.$disconnect()
    await pool.end()
  }
}

// ---------------------------------------------------------------------------
// per-table migrations
// ---------------------------------------------------------------------------

async function migrateSites(db: Database.Database, prisma: PrismaClient) {
  const rows = db.prepare('SELECT * FROM sites').all() as Record<string, unknown>[]
  console.log(`sites: ${rows.length} ردیف`)
  if (!rows.length) return

  for (const r of rows) {
    const wcSecret = nullStr(r['wc_secret'])
    const wpAppPassword = nullStr(r['wp_app_password'])

    await prisma.site.upsert({
      where: { id: Number(r['id']) },
      create: {
        id: Number(r['id']),
        name: nullStr(r['name']),
        domain: nullStr(r['domain']),
        wpUrl: nullStr(r['wp_url']),
        wcKey: nullStr(r['wc_key']),
        wcSecret: wcSecret ? crypto.encrypt(wcSecret) : '',
        wpUser: nullStr(r['wp_user']),
        // eslint-disable-next-line @typescript-eslint/no-unnecessary-type-assertion
        wpAppPassword: wpAppPassword ? crypto.encrypt(wpAppPassword) : '',
        skuSource: nullStr(r['sku_source']) || 'code',
        storeExcel: nullStr(r['store_excel']),
        active: nullBool(r['active']),
        wcProductCount: nullInt(r['wc_product_count']),
        wcNoBarcode: nullInt(r['wc_no_barcode']),
        snappLat: nullStr(r['snapp_lat']) || '36.288779',
        snappLong: nullStr(r['snapp_long']) || '59.572792',
        createdAt: nullDateTime(r['created_at']) ?? new Date(),
        updatedAt: nullDateTime(r['updated_at']) ?? new Date(),
      },
      update: {},
    })
  }
  await resetSequence(prisma as unknown as PrismaClient, 'sites')
}

async function migrateProducts(
  db: Database.Database,
  prisma: PrismaClient,
  pool: pg.Pool,
): Promise<Map<number, number>> {
  const allRows = db.prepare('SELECT * FROM products ORDER BY id ASC').all() as Record<string, unknown>[]
  console.log(`products: ${allRows.length} ردیف`)

  // dedup: بارکدهای تکراری در SQLite — اولین (کمترین id) را نگه می‌داریم
  // Map: barcode → surviving product id
  const barcodeToSurvivor = new Map<string, number>()
  // Map: removed product id → surviving product id (برای رمپ FK ها)
  const productIdRemap = new Map<number, number>()

  const rows: Record<string, unknown>[] = []
  for (const r of allRows) {
    const barcode = nullStr(r['barcode'])
    const id = Number(r['id'])
    if (barcodeToSurvivor.has(barcode)) {
      productIdRemap.set(id, barcodeToSurvivor.get(barcode)!)
    } else {
      barcodeToSurvivor.set(barcode, id)
      rows.push(r)
    }
  }
  if (rows.length < allRows.length) {
    console.log(`  ⚠ ${allRows.length - rows.length} ردیف تکراری barcode حذف شد (رمپ FK ها ساخته شد)`)
  }

  if (!rows.length) return productIdRemap

  const cols = ['id','tenantId','barcode','name','nameNormalized','rawCategory','subcategory','rawBrand','version','sourceFile','rawData','isDuplicate','description','snappCategory','snappSubcategory','snappEntity','snappId','snappConfirmed','createdAt','updatedAt']
  const casts = Array(cols.length).fill('')
  casts[10] = '::jsonb' // rawData

  await bulkInsert(pool, 'products', cols, casts, rows, (r) => {
    const version = nullStr(r['version']) || nullStr(r['source_version'])
    let rawData = '{}'
    try { rawData = JSON.stringify(JSON.parse(nullStr(r['raw_data']) || '{}')) } catch { /* */ }
    return [
      Number(r['id']),
      'default',
      nullStr(r['barcode']),
      nullStr(r['name']),
      nullStr(r['name_normalized']),
      nullStr(r['category']),
      nullStr(r['subcategory']),
      nullStr(r['brand']),
      version,
      nullStr(r['source_file']),
      rawData,
      nullBool(r['is_duplicate']),
      nullStr(r['description']),
      nullStr(r['snapp_category']),
      nullStr(r['snapp_subcategory']),
      nullStr(r['snapp_entity']),
      nullInt(r['snapp_id']),
      nullBool(r['snapp_confirmed']),
      nullDateTime(r['created_at']) ?? new Date(),
      nullDateTime(r['updated_at']) ?? new Date(),
    ]
  }, 500, 'products')

  await resetSequence(prisma as unknown as PrismaClient, 'products')
  return productIdRemap
}

async function migrateImages(db: Database.Database, pool: pg.Pool, prisma: PrismaClient) {
  const rows = db.prepare('SELECT * FROM images').all() as Record<string, unknown>[]
  console.log(`images: ${rows.length} ردیف`)
  if (!rows.length) return

  const cols = ['id','tenantId','filename','filepath','storageKey','folder','version','category','fileSize','width','height','sha256Hash','perceptualHash','extension','barcode','source','verified','imageVersion','isDuplicate','duplicateOf','optimizedPath','webpPath','thumbPath','createdAt','updatedAt']
  const casts = Array(cols.length).fill('')

  await bulkInsert(pool, 'images', cols, casts, rows, (r) => [
    Number(r['id']),
    'default',
    nullStr(r['filename']),
    nullStr(r['filepath']),
    '', // storageKey — فاز ۲ پر می‌کند
    nullStr(r['folder']),
    nullStr(r['version']),
    nullStr(r['category']),
    nullInt(r['file_size']),
    nullInt(r['width']),
    nullInt(r['height']),
    nullStr(r['sha256_hash']) || nullStr(r['file_hash']),
    '', // perceptualHash — فاز ۶
    nullStr(r['extension']),
    nullStr(r['barcode']),
    nullStr(r['source']) || 'local',
    nullBool(r['verified']),
    nullInt(r['image_version']) || 1,
    nullBool(r['is_duplicate']),
    r['duplicate_of'] ? Number(r['duplicate_of']) : null,
    nullStr(r['optimized_path']),
    nullStr(r['webp_path']),
    nullStr(r['thumb_path']),
    nullDateTime(r['created_at']) ?? new Date(),
    nullDateTime(r['updated_at']) ?? new Date(),
  ], 500, 'images')

  await resetSequence(prisma as unknown as PrismaClient, 'images')
}

async function migrateSnappProducts(db: Database.Database, prisma: PrismaClient) {
  const rows = db.prepare('SELECT * FROM snapp_products').all() as Record<string, unknown>[]
  console.log(`snapp_products: ${rows.length} ردیف`)
  if (!rows.length) return

  const BATCH = 200
  for (let i = 0; i < rows.length; i += BATCH) {
    const batch = rows.slice(i, i + BATCH)
    await prisma.$transaction(
      batch.map((r) => {
        let rawJson = {}
        try { rawJson = JSON.parse(nullStr(r['raw_json']) || '{}') } catch { /* */ }
        return prisma.snappProduct.upsert({
          where: { id: Number(r['id']) },
          create: {
            id: Number(r['id']),
            snappId: nullInt(r['snapp_id']),
            title: nullStr(r['title']),
            brandId: nullInt(r['brand_id']),
            brandTitle: nullStr(r['brand_title']),
            categoryId: nullInt(r['category_id']),
            categoryTitle: nullStr(r['category_title']),
            categorySlug: nullStr(r['category_slug']),
            subcategoryId: nullInt(r['subcategory_id']),
            subcategoryTitle: nullStr(r['subcategory_title']),
            subcategorySlug: nullStr(r['subcategory_slug']),
            productEntity: nullStr(r['product_entity']),
            description: nullStr(r['description']),
            imageUrl: nullStr(r['image_url']),
            imageThumbUrl: nullStr(r['image_thumb_url']),
            minPrice: nullInt(r['min_price']),
            vendorCode: nullStr(r['vendor_code']),
            rawJson: rawJson as never,
            createdAt: nullDateTime(r['created_at']) ?? new Date(),
            updatedAt: nullDateTime(r['updated_at']) ?? new Date(),
          },
          update: {},
        })
      })
    )
  }
  await resetSequence(prisma as unknown as PrismaClient, 'snapp_products')
}

async function migrateStoreProducts(db: Database.Database, pool: pg.Pool, prisma: PrismaClient) {
  const rows = db.prepare('SELECT * FROM store_products').all() as Record<string, unknown>[]
  console.log(`store_products: ${rows.length} ردیف`)
  if (!rows.length) return

  const cols = ['id','siteId','sku','barcode','name','price','wpProductId','customImage','livePrice','livePriceAt','mahakCreated','mahakModified','createdAt']
  const casts = Array(cols.length).fill('')

  await bulkInsert(pool, 'store_products', cols, casts, rows, (r) => [
    Number(r['id']),
    nullInt(r['site_id']),
    nullStr(r['sku']),
    nullStr(r['barcode']),
    nullStr(r['name']),
    nullStr(r['price']),
    nullInt(r['wp_product_id']),
    nullStr(r['custom_image']),
    nullInt(r['live_price']),
    nullDateTime(r['live_price_at']),
    nullStr(r['mahak_created']),
    nullStr(r['mahak_modified']),
    nullDateTime(r['created_at']) ?? new Date(),
  ], 500, 'store_products')

  await resetSequence(prisma as unknown as PrismaClient, 'store_products')
}

async function migrateSkuMap(db: Database.Database, prisma: PrismaClient) {
  if (!tableExists(db, 'sku_map')) { console.log('sku_map: جدول موجود نیست، رد شد'); return }
  const rows = db.prepare('SELECT * FROM sku_map').all() as Record<string, unknown>[]
  console.log(`sku_map: ${rows.length} ردیف`)
  if (!rows.length) return

  const BATCH = 500
  for (let i = 0; i < rows.length; i += BATCH) {
    const batch = rows.slice(i, i + BATCH)
    await prisma.$transaction(
      batch.map((r) =>
        prisma.skuMap.upsert({
          where: { id: Number(r['id']) },
          create: {
            id: Number(r['id']),
            sku: nullStr(r['sku']),
            barcode: nullStr(r['barcode']),
            name: nullStr(r['name']),
            price: nullStr(r['price']),
            hasImage: nullBool(r['has_image']),
            imageCount: nullInt(r['image_count']),
            wpSynced: nullBool(r['wp_synced']),
            snappProductId: r['snapp_product_id'] ? Number(r['snapp_product_id']) : null,
            createdAt: nullDateTime(r['created_at']) ?? new Date(),
          },
          update: {},
        })
      )
    )
  }
  await resetSequence(prisma as unknown as PrismaClient, 'sku_map')
}

async function migrateMatches(
  db: Database.Database,
  pool: pg.Pool,
  prisma: PrismaClient,
  productIdRemap: Map<number, number>,
) {
  const allRows = db.prepare('SELECT * FROM matches').all() as Record<string, unknown>[]
  console.log(`matches: ${allRows.length} ردیف`)
  if (!allRows.length) return

  // ساخت Set از image_id های معتبر در SQLite
  const validImageIds = new Set<number>(
    (db.prepare('SELECT id FROM images').all() as { id: number }[]).map((r) => r.id)
  )
  // ساخت Set از product_id های معتبر (بازمانده‌ها)
  const validProductIds = new Set<number>(
    (db.prepare('SELECT id FROM products ORDER BY id ASC').all() as { id: number }[])
      .filter((r) => !productIdRemap.has(r.id))
      .map((r) => r.id)
  )
  // همهٔ productId هایی که رمپ شده‌اند را هم به لیست معتبر اضافه می‌کنیم (survivor ها)
  for (const survivorId of productIdRemap.values()) validProductIds.add(survivorId)

  // رمپ product_id های حذف‌شده به product_id بازمانده
  // از createMany با skipDuplicates استفاده می‌کنیم تا unique(productId,imageId) تداخل نکند
  let skipped = 0
  const remapped = allRows
    .map((r) => {
      const origProductId = nullInt(r['product_id'])
      const productId = productIdRemap.get(origProductId) ?? origProductId
      const imageId = nullInt(r['image_id'])
      if (!validImageIds.has(imageId) || !validProductIds.has(productId)) {
        skipped++
        return null
      }
      return {
        id: Number(r['id']),
        productId,
        imageId,
        method: nullStr(r['method']) || nullStr(r['match_method']),
        confidence: Number(r['confidence']) || 0,
        slot: nullInt(r['slot']) || 1,
        isVerified: nullBool(r['is_verified']),
        createdAt: nullDateTime(r['created_at']) ?? new Date(),
      }
    })
    .filter((x): x is NonNullable<typeof x> => x !== null)

  if (skipped > 0) console.log(`  ⚠ ${skipped} match با FK غیرمعتبر حذف شد`)

  const cols = ['id','productId','imageId','method','confidence','slot','isVerified','createdAt']
  const casts = Array(cols.length).fill('')

  await bulkInsert(pool, 'matches', cols, casts, remapped, (r) => [
    r.id, r.productId, r.imageId, r.method, r.confidence, r.slot, r.isVerified, r.createdAt,
  ], 1000, 'matches')
  // ON CONFLICT DO NOTHING مراقب تکراری‌های (productId,imageId) است

  await resetSequence(prisma as unknown as PrismaClient, 'matches')
}

async function migrateSyncStatuses(db: Database.Database, pool: pg.Pool, prisma: PrismaClient) {
  const rows = db.prepare('SELECT * FROM sync_status').all() as Record<string, unknown>[]
  console.log(`sync_status: ${rows.length} ردیف`)
  if (!rows.length) return

  const cols = ['id','siteId','storeProductId','imageId','wpMediaId','slot','syncedVersion','status','lastSynced','errorMessage','createdAt']
  const casts = Array(cols.length).fill('')

  await bulkInsert(pool, 'sync_statuses', cols, casts, rows, (r) => [
    Number(r['id']),
    nullInt(r['site_id']),
    nullInt(r['store_product_id']),
    r['image_id'] ? Number(r['image_id']) : null,
    nullInt(r['wp_media_id']),
    nullInt(r['slot']) || 1,
    nullInt(r['synced_version']),
    nullStr(r['status']) || 'pending',
    nullDateTime(r['last_synced']),
    nullStr(r['error_message']),
    nullDateTime(r['created_at']) ?? new Date(),
  ], 500, 'sync_statuses')

  await resetSequence(prisma as unknown as PrismaClient, 'sync_statuses')
}

async function migrateSnappMatches(db: Database.Database, prisma: PrismaClient) {
  const rows = db.prepare('SELECT * FROM snapp_matches').all() as Record<string, unknown>[]
  console.log(`snapp_matches: ${rows.length} ردیف`)
  if (!rows.length) return

  const BATCH = 200
  for (let i = 0; i < rows.length; i += BATCH) {
    const batch = rows.slice(i, i + BATCH)
    await prisma.$transaction(
      batch.map((r) =>
        prisma.snappMatch.upsert({
          where: { id: Number(r['id']) },
          create: {
            id: Number(r['id']),
            storeProductId: nullInt(r['store_product_id']),
            snappProductId: nullInt(r['snapp_product_id']),
            matchScore: Number(r['match_score']) || 0,
            matchMethod: nullStr(r['match_method']) || 'manual',
            status: nullStr(r['status']) || 'pending',
            confirmedAt: nullDateTime(r['confirmed_at']),
            rejectedAt: nullDateTime(r['rejected_at']),
            createdAt: nullDateTime(r['created_at']) ?? new Date(),
          },
          update: {},
        })
      )
    )
  }
  await resetSequence(prisma as unknown as PrismaClient, 'snapp_matches')
}

async function migrateImageCandidates(db: Database.Database, pool: pg.Pool, prisma: PrismaClient) {
  const rows = db.prepare('SELECT * FROM image_candidates').all() as Record<string, unknown>[]
  console.log(`image_candidates: ${rows.length} ردیف`)
  if (!rows.length) return

  const cols = ['id','barcode','rank','sourceType','url','filepath','storageKey','width','height','status','selectable','approvedAt','snappMatchId','createdAt']
  const casts = Array(cols.length).fill('')

  await bulkInsert(pool, 'image_candidates', cols, casts, rows, (r) => [
    Number(r['id']),
    nullStr(r['barcode']),
    nullInt(r['rank']),
    nullStr(r['source_type']) || 'top3',
    nullStr(r['url']),
    nullStr(r['filepath']),
    '', // storageKey — فاز ۲ پر می‌کند
    nullInt(r['width']),
    nullInt(r['height']),
    nullStr(r['status']) || 'pending',
    r['selectable'] !== null && r['selectable'] !== undefined ? nullBool(r['selectable']) : true,
    nullDateTime(r['approved_at']),
    nullInt(r['snapp_match_id']),
    nullDateTime(r['created_at']) ?? new Date(),
  ], 500, 'image_candidates')

  await resetSequence(prisma as unknown as PrismaClient, 'image_candidates')
}

async function migrateIssues(db: Database.Database, prisma: PrismaClient) {
  const rows = db.prepare('SELECT * FROM issues').all() as Record<string, unknown>[]
  console.log(`issues: ${rows.length} ردیف`)
  if (!rows.length) return

  const BATCH = 1000
  for (let i = 0; i < rows.length; i += BATCH) {
    const batch = rows.slice(i, i + BATCH)
    await prisma.$transaction(
      batch.map((r) =>
        prisma.issue.upsert({
          where: { id: Number(r['id']) },
          create: {
            id: Number(r['id']),
            severity: nullStr(r['severity']) || 'WARNING',
            category: nullStr(r['category']),
            message: nullStr(r['message']),
            // ادغام barcode/related_barcode — هر کدام پر باشد
            barcode: nullStr(r['barcode']) || nullStr(r['related_barcode']),
            // ادغام details/data — هر کدام پر باشد
            details: nullStr(r['details']) || nullStr(r['data']),
            resolved: nullBool(r['resolved']),
            createdAt: nullDateTime(r['created_at']) ?? new Date(),
          },
          update: {},
        })
      )
    )
    process.stdout.write(`  issues: ${Math.min(i + BATCH, rows.length)}/${rows.length}\r`)
  }
  console.log()
  await resetSequence(prisma as unknown as PrismaClient, 'issues')
}

async function migrateOperationLogs(db: Database.Database, prisma: PrismaClient) {
  const rows = db.prepare('SELECT * FROM operation_log').all() as Record<string, unknown>[]
  console.log(`operation_log: ${rows.length} ردیف`)
  if (!rows.length) return

  const BATCH = 500
  for (let i = 0; i < rows.length; i += BATCH) {
    const batch = rows.slice(i, i + BATCH)
    await prisma.$transaction(
      batch.map((r) =>
        prisma.operationLog.upsert({
          where: { id: Number(r['id']) },
          create: {
            id: Number(r['id']),
            siteId: nullInt(r['site_id']),
            action: nullStr(r['action']),
            target: nullStr(r['target']),
            status: nullStr(r['status']),
            details: nullStr(r['details']),
            createdAt: nullDateTime(r['created_at']) ?? new Date(),
          },
          update: {},
        })
      )
    )
  }
  await resetSequence(prisma as unknown as PrismaClient, 'operation_logs')
}

async function migrateProcessingState(db: Database.Database, prisma: PrismaClient) {
  const rows = db.prepare('SELECT * FROM processing_state').all() as Record<string, unknown>[]
  console.log(`processing_state: ${rows.length} ردیف`)
  if (!rows.length) return

  for (const r of rows) {
    await prisma.processingState.upsert({
      where: { key: nullStr(r['key']) },
      create: {
        key: nullStr(r['key']),
        value: nullStr(r['value']),
      },
      update: { value: nullStr(r['value']) },
    })
  }
}

async function migrateWpSyncLog(db: Database.Database, prisma: PrismaClient) {
  if (!tableExists(db, 'wp_sync_log')) { console.log('wp_sync_log: جدول موجود نیست، رد شد'); return }
  const rows = db.prepare('SELECT * FROM wp_sync_log').all() as Record<string, unknown>[]
  console.log(`wp_sync_log: ${rows.length} ردیف`)
  if (!rows.length) return

  const BATCH = 500
  for (let i = 0; i < rows.length; i += BATCH) {
    const batch = rows.slice(i, i + BATCH)
    await prisma.$transaction(
      batch.map((r) =>
        prisma.wpSyncLog.upsert({
          where: { id: Number(r['id']) },
          create: {
            id: Number(r['id']),
            barcode: nullStr(r['barcode']),
            wpProductId: nullInt(r['wp_product_id']),
            wpImageId: nullInt(r['wp_image_id']),
            action: nullStr(r['action']),
            status: nullStr(r['status']),
            details: nullStr(r['details']),
            createdAt: nullDateTime(r['created_at']) ?? new Date(),
          },
          update: {},
        })
      )
    )
  }
  await resetSequence(prisma as unknown as PrismaClient, 'wp_sync_log')
}

// ---------------------------------------------------------------------------
// تبدیل category_tree/category_map → taxonomy_terms/taxonomy_maps
// ---------------------------------------------------------------------------

interface CategoryTreeRow {
  id: number
  name_fa: string
  raw_title: string
  slug: string
  full_path: string
  parent_id: number | null
  level: number
  source: string
  source_url: string
}

interface CategoryMapRow {
  id: number
  site_id: number
  category_tree_id: number  // نام واقعی ستون در SQLite
  wc_category_id: number    // نام واقعی ستون در SQLite
  wc_category_name: string  // نام واقعی ستون در SQLite
}

export async function migrateCategoryTree(db: Database.Database, prisma: PrismaClient) {
  if (!tableExists(db, 'category_tree')) {
    console.log('category_tree: جدول موجود نیست، رد شد (بعداً از ووکوباکس import می‌شود)')
    return
  }

  const treeRows = db.prepare('SELECT * FROM category_tree').all() as CategoryTreeRow[]
  console.log(`category_tree: ${treeRows.length} ردیف → taxonomy_terms (kind=category)`)

  for (const r of treeRows) {
    const data = {
      kind: 'category',
      parentId: r.parent_id ?? null,
      nameFa: r.name_fa,
      rawTitle: r.raw_title || r.name_fa,
      slug: r.slug,
      fullPath: r.full_path,
      level: r.level,
      source: r.source || 'wecobox',
      sourceUrl: r.source_url ?? '',
    }
    await prisma.taxonomyTerm.upsert({
      where: { id: r.id },
      create: { id: r.id, ...data },
      update: data,
    })
  }
  await resetSequence(prisma as unknown as PrismaClient, 'taxonomy_terms')

  if (!tableExists(db, 'category_map')) return
  const mapRows = db.prepare('SELECT * FROM category_map').all() as CategoryMapRow[]
  console.log(`category_map: ${mapRows.length} ردیف → taxonomy_maps (kind=category)`)

  await prisma.taxonomyMap.createMany({
    data: mapRows.map((r) => ({
      id: r.id,
      siteId: r.site_id,
      kind: 'category',
      wcTermId: r.wc_category_id,
      wcTermName: r.wc_category_name ?? '',
      taxonomyTermId: r.category_tree_id,
    })),
    skipDuplicates: true,
  })
  await resetSequence(prisma as unknown as PrismaClient, 'taxonomy_maps')
}

// ---------------------------------------------------------------------------
// product_sources → ProductSource (کش provenance خام هر بارکد/منبع مستقیم —
// عمداً مستقل از تاکسونومی، طبق یادداشت ROADMAP.md)
// ---------------------------------------------------------------------------

interface ProductSourceRow {
  id: number
  barcode: string
  site: string
  raw_name: string
  raw_category: string
  category_path: string
  brand: string
  image_url: string
  product_url: string
  fetched_at: string
}

export async function migrateProductSources(db: Database.Database, prisma: PrismaClient) {
  if (!tableExists(db, 'product_sources')) {
    console.log('product_sources: جدول موجود نیست، رد شد')
    return
  }

  const rows = db.prepare('SELECT * FROM product_sources').all() as ProductSourceRow[]
  console.log(`product_sources: ${rows.length} ردیف → product_sources`)

  for (const r of rows) {
    const data = {
      barcode: r.barcode,
      site: r.site,
      rawName: r.raw_name ?? '',
      rawCategory: r.raw_category ?? '',
      categoryPath: r.category_path ?? '',
      brand: r.brand ?? '',
      imageUrl: r.image_url ?? '',
      productUrl: r.product_url ?? '',
      fetchedAt: nullDateTime(r.fetched_at) ?? new Date(),
    }
    await prisma.productSource.upsert({
      where: { barcode_site: { barcode: r.barcode, site: r.site } },
      create: { id: r.id, ...data },
      update: data,
    })
  }
  await resetSequence(prisma as unknown as PrismaClient, 'product_sources')
}

// ---------------------------------------------------------------------------
// نرمال‌سازی ۲۵۰ برند متن‌آزاد → نودهای kind='brand' + product_term
// ---------------------------------------------------------------------------

async function normalizeBrands(
  db: Database.Database,
  prisma: PrismaClient,
  productIdRemap: Map<number, number>,
) {
  const rows = db.prepare(
    "SELECT DISTINCT brand FROM products WHERE brand IS NOT NULL AND brand != '' ORDER BY brand"
  ).all() as { brand: string }[]

  const uniqueBrands = rows.map((r) => r.brand.trim()).filter(Boolean)
  console.log(`brands: ${uniqueBrands.length} برند یکتا → taxonomy_terms (kind=brand)`)

  // نگاشت brand string → taxonomy_term id
  const brandIdMap = new Map<string, number>()

  for (const brand of uniqueBrands) {
    const term = await prisma.taxonomyTerm.create({
      data: {
        kind: 'brand',
        nameFa: brand,
        rawTitle: brand,
        level: 0,
        source: 'products_raw',
      },
    })
    brandIdMap.set(brand, term.id)
  }

  // ساخت product_term برای هر محصول — رمپ product_id های حذف‌شده
  const products = db.prepare(
    "SELECT id, brand FROM products WHERE brand IS NOT NULL AND brand != ''"
  ).all() as { id: number; brand: string }[]

  const BATCH = 500
  const inserts = products
    .map((p) => {
      const termId = brandIdMap.get(p.brand.trim())
      if (!termId) return null
      const productId = productIdRemap.get(p.id) ?? p.id
      return { productId, taxonomyTermId: termId }
    })
    .filter(Boolean) as { productId: number; taxonomyTermId: number }[]

  for (let i = 0; i < inserts.length; i += BATCH) {
    await prisma.productTerm.createMany({
      data: inserts.slice(i, i + BATCH),
      skipDuplicates: true,
    })
  }
  console.log(`product_terms (brand): ${inserts.length} ردیف درج شد`)
}

// ---------------------------------------------------------------------------
// اجرا
// ---------------------------------------------------------------------------

// فقط وقتی این فایل مستقیم اجرا شود main() را صدا بزن — نه وقتی یک اسکریپت
// دیگر (مثل migrate-category-tree-only.ts) فقط برای reuse یک تابع منفرد
// (migrateCategoryTree/migrateProductSources) آن را import می‌کند. قبل از
// این guard، همان import به‌تنهایی کل مهاجرت را (روی همه‌ی جدول‌ها) اجرا
// می‌کرد — چون در ماژول‌های JS/TS کد top-level حین import هم اجرا می‌شود.
const isDirectRun = process.argv[1] && import.meta.url === `file://${process.argv[1]}`
if (isDirectRun) {
  main().catch((err) => {
    console.error('خطا در مهاجرت:', err)
    process.exit(1)
  })
}
