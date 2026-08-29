/**
 * اجرای یک‌بارمصرف: فقط category_tree/category_map/product_sources را از
 * SQLite واقعی به Postgres مهاجرت می‌کند — بدون لمس بقیه‌ی جدول‌ها (که قبلاً
 * migrate شده‌اند و یک re-run کامل main() ریسک‌ناک است). همچنین ۱۷۹ ردیف
 * taxonomy_terms(kind=category) که در یک migrate ناقص قبلی nameFa/fullPath
 * خالی گرفته بودند را (چون حالا update() هم داده‌ی درست می‌فرستد) اصلاح می‌کند.
 *
 * اجرا:
 *   KALAPIX_DATABASE_URL="postgresql://atlas:atlas@db:5432/kalapix_db" \
 *   SQLITE_PATH="/app/services/kalapix-api/.tmp-migration/kalapix.db" \
 *   tsx scripts/migrate-category-tree-only.ts
 */
import Database from 'better-sqlite3'
import { PrismaPg } from '@prisma/adapter-pg'
import { PrismaClient } from '@prisma/kalapix-client'
import pg from 'pg'
import 'dotenv/config'
import { migrateCategoryTree, migrateProductSources } from './migrate-from-sqlite'

const SQLITE_PATH = process.env['SQLITE_PATH']
const DB_URL = process.env['KALAPIX_DATABASE_URL']

if (!SQLITE_PATH || !DB_URL) {
  console.error('خطا: SQLITE_PATH و KALAPIX_DATABASE_URL باید تنظیم شوند.')
  process.exit(1)
}

async function main() {
  console.log(`SQLite: ${SQLITE_PATH}`)
  console.log(`Postgres: ${DB_URL!.replace(/:\/\/.*@/, '://***@')}`)

  const sqlite = new Database(SQLITE_PATH!, { readonly: true })
  const pool = new pg.Pool({ connectionString: DB_URL! })
  const prisma = new PrismaClient({ adapter: new PrismaPg(pool) })

  try {
    await migrateCategoryTree(sqlite, prisma)
    await migrateProductSources(sqlite, prisma)
    console.log('\n✅ تمام شد.')
  } finally {
    sqlite.close()
    await prisma.$disconnect()
    await pool.end()
  }
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
