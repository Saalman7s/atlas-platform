/**
 * اسکریپت مهاجرت داده از SQLite به PostgreSQL
 *
 * اجرا:
 *   KALAPIX_DATABASE_URL="postgresql://atlas:atlas@localhost:5432/kalapix_db" \
 *   SQLITE_PATH="/home/saeed/projects/kalapix/kalapix_output/kalapix_backup_pre_bulk_reject_20260720_210420.db" \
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
import 'dotenv/config'

const SQLITE_PATH = process.env['SQLITE_PATH'] ?? '/home/saeed/projects/kalapix/kalapix_output/kalapix_backup_pre_bulk_reject_20260720_210420.db'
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

// ---------------------------------------------------------------------------
// main
// ---------------------------------------------------------------------------

async function main() {
  console.log(`SQLite: ${SQLITE_PATH}`)
  console.log(`Postgres: ${DB_URL!.replace(/:\/\/.*@/, '://***@')}`)
  console.log()

  const sqlite = new Database(SQLITE_PATH, { readonly: true })
  const prisma = new PrismaClient({
    adapter: new PrismaPg({ connectionString: DB_URL! }),
  })

  try {
    await migrateSites(sqlite, prisma)
    await migrateProducts(sqlite, prisma)
    await migrateImages(sqlite, prisma)
    await migrateSnappProducts(sqlite, prisma)
    await migrateStoreProducts(sqlite, prisma)
    await migrateSkuMap(sqlite, prisma)
    await migrateMatches(sqlite, prisma)
    await migrateSyncStatuses(sqlite, prisma)
    await migrateSnappMatches(sqlite, prisma)
    await migrateImageCandidates(sqlite, prisma)
    await migrateIssues(sqlite, prisma)
    await migrateOperationLogs(sqlite, prisma)
    await migrateProcessingState(sqlite, prisma)
    await migrateWpSyncLog(sqlite, prisma)
    await migrateCategoryTree(sqlite, prisma)
    await normalizeBrands(sqlite, prisma)

    console.log('\n✅ مهاجرت کامل شد.')
  } finally {
    sqlite.close()
    await prisma.$disconnect()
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

async function migrateProducts(db: Database.Database, prisma: PrismaClient) {
  const rows = db.prepare('SELECT * FROM products').all() as Record<string, unknown>[]
  console.log(`products: ${rows.length} ردیف`)
  if (!rows.length) return

  const BATCH = 500
  for (let i = 0; i < rows.length; i += BATCH) {
    const batch = rows.slice(i, i + BATCH)
    await prisma.$transaction(
      batch.map((r) => {
        // ادغام version/source_version — هر کدام که پر است
        const version = nullStr(r['version']) || nullStr(r['source_version'])
        let rawData = {}
        try { rawData = JSON.parse(nullStr(r['raw_data']) || '{}') } catch { /* */ }

        return prisma.product.upsert({
          where: { id: Number(r['id']) },
          create: {
            id: Number(r['id']),
            barcode: nullStr(r['barcode']),
            name: nullStr(r['name']),
            nameNormalized: nullStr(r['name_normalized']),
            rawCategory: nullStr(r['category']),
            subcategory: nullStr(r['subcategory']),
            rawBrand: nullStr(r['brand']),
            version,
            sourceFile: nullStr(r['source_file']),
            rawData: rawData as never,
            isDuplicate: nullBool(r['is_duplicate']),
            description: nullStr(r['description']),
            // snapp_brand حذف می‌شود (یکسان با brand)
            snappCategory: nullStr(r['snapp_category']),
            snappSubcategory: nullStr(r['snapp_subcategory']),
            snappEntity: nullStr(r['snapp_entity']),
            snappId: nullInt(r['snapp_id']),
            snappConfirmed: nullBool(r['snapp_confirmed']),
            createdAt: nullDateTime(r['created_at']) ?? new Date(),
            updatedAt: nullDateTime(r['updated_at']) ?? new Date(),
          },
          update: {},
        })
      })
    )
    process.stdout.write(`  products: ${Math.min(i + BATCH, rows.length)}/${rows.length}\r`)
  }
  console.log()
  await resetSequence(prisma as unknown as PrismaClient, 'products')
}

async function migrateImages(db: Database.Database, prisma: PrismaClient) {
  const rows = db.prepare('SELECT * FROM images').all() as Record<string, unknown>[]
  console.log(`images: ${rows.length} ردیف`)
  if (!rows.length) return

  const BATCH = 500
  for (let i = 0; i < rows.length; i += BATCH) {
    const batch = rows.slice(i, i + BATCH)
    await prisma.$transaction(
      batch.map((r) =>
        prisma.image.upsert({
          where: { id: Number(r['id']) },
          create: {
            id: Number(r['id']),
            filename: nullStr(r['filename']),
            filepath: nullStr(r['filepath']),
            folder: nullStr(r['folder']),
            version: nullStr(r['version']),
            category: nullStr(r['category']),
            fileSize: nullInt(r['file_size']),
            width: nullInt(r['width']),
            height: nullInt(r['height']),
            // ادغام: sha256_hash مقدم؛ اگر خالی بود file_hash را بگیر
            sha256Hash: nullStr(r['sha256_hash']) || nullStr(r['file_hash']),
            extension: nullStr(r['extension']),
            barcode: nullStr(r['barcode']),
            source: nullStr(r['source']) || 'local',
            verified: nullBool(r['verified']),
            imageVersion: nullInt(r['image_version']) || 1,
            isDuplicate: nullBool(r['is_duplicate']),
            duplicateOf: r['duplicate_of'] ? Number(r['duplicate_of']) : null,
            optimizedPath: nullStr(r['optimized_path']),
            webpPath: nullStr(r['webp_path']),
            thumbPath: nullStr(r['thumb_path']),
            createdAt: nullDateTime(r['created_at']) ?? new Date(),
            updatedAt: nullDateTime(r['updated_at']) ?? new Date(),
          },
          update: {},
        })
      )
    )
    process.stdout.write(`  images: ${Math.min(i + BATCH, rows.length)}/${rows.length}\r`)
  }
  console.log()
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

async function migrateStoreProducts(db: Database.Database, prisma: PrismaClient) {
  const rows = db.prepare('SELECT * FROM store_products').all() as Record<string, unknown>[]
  console.log(`store_products: ${rows.length} ردیف`)
  if (!rows.length) return

  const BATCH = 500
  for (let i = 0; i < rows.length; i += BATCH) {
    const batch = rows.slice(i, i + BATCH)
    await prisma.$transaction(
      batch.map((r) =>
        prisma.storeProduct.upsert({
          where: { id: Number(r['id']) },
          create: {
            id: Number(r['id']),
            siteId: nullInt(r['site_id']),
            sku: nullStr(r['sku']),
            barcode: nullStr(r['barcode']),
            name: nullStr(r['name']),
            price: nullStr(r['price']),
            wpProductId: nullInt(r['wp_product_id']),
            customImage: nullStr(r['custom_image']),
            livePrice: nullInt(r['live_price']),
            livePriceAt: nullDateTime(r['live_price_at']),
            mahakCreated: nullStr(r['mahak_created']),
            mahakModified: nullStr(r['mahak_modified']),
            createdAt: nullDateTime(r['created_at']) ?? new Date(),
          },
          update: {},
        })
      )
    )
    process.stdout.write(`  store_products: ${Math.min(i + BATCH, rows.length)}/${rows.length}\r`)
  }
  console.log()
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

async function migrateMatches(db: Database.Database, prisma: PrismaClient) {
  const rows = db.prepare('SELECT * FROM matches').all() as Record<string, unknown>[]
  console.log(`matches: ${rows.length} ردیف`)
  if (!rows.length) return

  const BATCH = 1000
  for (let i = 0; i < rows.length; i += BATCH) {
    const batch = rows.slice(i, i + BATCH)
    await prisma.$transaction(
      batch.map((r) =>
        prisma.match.upsert({
          where: { id: Number(r['id']) },
          create: {
            id: Number(r['id']),
            productId: nullInt(r['product_id']),
            imageId: nullInt(r['image_id']),
            // ادغام method/match_method — هر کدام پر باشد
            method: nullStr(r['method']) || nullStr(r['match_method']),
            confidence: Number(r['confidence']) || 0,
            slot: nullInt(r['slot']) || 1,
            isVerified: nullBool(r['is_verified']),
            createdAt: nullDateTime(r['created_at']) ?? new Date(),
          },
          update: {},
        })
      )
    )
    process.stdout.write(`  matches: ${Math.min(i + BATCH, rows.length)}/${rows.length}\r`)
  }
  console.log()
  await resetSequence(prisma as unknown as PrismaClient, 'matches')
}

async function migrateSyncStatuses(db: Database.Database, prisma: PrismaClient) {
  const rows = db.prepare('SELECT * FROM sync_status').all() as Record<string, unknown>[]
  console.log(`sync_status: ${rows.length} ردیف`)
  if (!rows.length) return

  const BATCH = 500
  for (let i = 0; i < rows.length; i += BATCH) {
    const batch = rows.slice(i, i + BATCH)
    await prisma.$transaction(
      batch.map((r) =>
        prisma.syncStatus.upsert({
          where: { id: Number(r['id']) },
          create: {
            id: Number(r['id']),
            siteId: nullInt(r['site_id']),
            storeProductId: nullInt(r['store_product_id']),
            imageId: r['image_id'] ? Number(r['image_id']) : null,
            wpMediaId: nullInt(r['wp_media_id']),
            slot: nullInt(r['slot']) || 1,
            syncedVersion: nullInt(r['synced_version']),
            status: nullStr(r['status']) || 'pending',
            lastSynced: nullDateTime(r['last_synced']),
            errorMessage: nullStr(r['error_message']),
            createdAt: nullDateTime(r['created_at']) ?? new Date(),
          },
          update: {},
        })
      )
    )
    process.stdout.write(`  sync_statuses: ${Math.min(i + BATCH, rows.length)}/${rows.length}\r`)
  }
  console.log()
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

async function migrateImageCandidates(db: Database.Database, prisma: PrismaClient) {
  const rows = db.prepare('SELECT * FROM image_candidates').all() as Record<string, unknown>[]
  console.log(`image_candidates: ${rows.length} ردیف`)
  if (!rows.length) return

  const BATCH = 500
  for (let i = 0; i < rows.length; i += BATCH) {
    const batch = rows.slice(i, i + BATCH)
    await prisma.$transaction(
      batch.map((r) =>
        prisma.imageCandidate.upsert({
          where: { id: Number(r['id']) },
          create: {
            id: Number(r['id']),
            barcode: nullStr(r['barcode']),
            rank: nullInt(r['rank']),
            sourceType: nullStr(r['source_type']) || 'top3',
            url: nullStr(r['url']),
            filepath: nullStr(r['filepath']),
            width: nullInt(r['width']),
            height: nullInt(r['height']),
            status: nullStr(r['status']) || 'pending',
            selectable: r['selectable'] !== null && r['selectable'] !== undefined ? nullBool(r['selectable']) : true,
            approvedAt: nullDateTime(r['approved_at']),
            snappMatchId: nullInt(r['snapp_match_id']),
            createdAt: nullDateTime(r['created_at']) ?? new Date(),
          },
          update: {},
        })
      )
    )
    process.stdout.write(`  image_candidates: ${Math.min(i + BATCH, rows.length)}/${rows.length}\r`)
  }
  console.log()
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
  title: string
  slug: string
  parent_id: number | null
  level: number
  source_url: string
  raw_title?: string
}

interface CategoryMapRow {
  id: number
  site_id: number
  category_id: number
  wc_term_id: number
  wc_term_name: string
}

async function migrateCategoryTree(db: Database.Database, prisma: PrismaClient) {
  if (!tableExists(db, 'category_tree')) {
    console.log('category_tree: جدول موجود نیست، رد شد (بعداً از ووکوباکس import می‌شود)')
    return
  }

  const treeRows = db.prepare('SELECT * FROM category_tree').all() as CategoryTreeRow[]
  console.log(`category_tree: ${treeRows.length} ردیف → taxonomy_terms (kind=category)`)

  for (const r of treeRows) {
    await prisma.taxonomyTerm.upsert({
      where: { id: r.id },
      create: {
        id: r.id,
        kind: 'category',
        parentId: r.parent_id ?? null,
        nameFa: r.title,
        rawTitle: r.raw_title ?? r.title,
        slug: r.slug,
        level: r.level,
        source: 'wecobox',
        sourceUrl: r.source_url ?? '',
      },
      update: {},
    })
  }
  await resetSequence(prisma as unknown as PrismaClient, 'taxonomy_terms')

  if (!tableExists(db, 'category_map')) return
  const mapRows = db.prepare('SELECT * FROM category_map').all() as CategoryMapRow[]
  console.log(`category_map: ${mapRows.length} ردیف → taxonomy_maps (kind=category)`)

  for (const r of mapRows) {
    await prisma.taxonomyMap.upsert({
      where: { id: r.id },
      create: {
        id: r.id,
        siteId: r.site_id,
        kind: 'category',
        wcTermId: r.wc_term_id,
        wcTermName: r.wc_term_name ?? '',
        taxonomyTermId: r.category_id,
      },
      update: {},
    })
  }
  await resetSequence(prisma as unknown as PrismaClient, 'taxonomy_maps')
}

// ---------------------------------------------------------------------------
// نرمال‌سازی ۲۵۰ برند متن‌آزاد → نودهای kind='brand' + product_term
// ---------------------------------------------------------------------------

async function normalizeBrands(db: Database.Database, prisma: PrismaClient) {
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

  // ساخت product_term برای هر محصول
  const products = db.prepare(
    "SELECT id, brand FROM products WHERE brand IS NOT NULL AND brand != ''"
  ).all() as { id: number; brand: string }[]

  const BATCH = 500
  const inserts = products
    .map((p) => {
      const termId = brandIdMap.get(p.brand.trim())
      if (!termId) return null
      return { productId: p.id, taxonomyTermId: termId }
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

main().catch((err) => {
  console.error('خطا در مهاجرت:', err)
  process.exit(1)
})
