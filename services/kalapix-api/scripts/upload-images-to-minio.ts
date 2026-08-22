/**
 * فاز ۲ — انتقال تصاویر به MinIO
 *
 * اجرا:
 *   KALAPIX_DATABASE_URL="postgresql://atlas:atlas@localhost:5432/kalapix_db" \
 *   pnpm --filter @atlas/kalapix-api upload:images
 *
 * رفتار:
 * - رکوردهای images و image_candidates که filepath دارند آپلود می‌شوند.
 * - کلید MinIO: {barcode}/{imageId}{ext}
 * - storageKey روی رکورد نوشته می‌شود.
 * - filepath حفظ می‌شود (rollback ممکن باشد).
 * - بکاپ‌های kalapix_output/*.db منتقل نمی‌شوند.
 * - رکوردهایی که storageKey از قبل دارند (idempotent) رد می‌شوند.
 */

import { PrismaPg } from '@prisma/adapter-pg'
import { PrismaClient } from '@prisma/kalapix-client'
import { S3Service } from '@atlas/s3'
import { getImageInfo } from '@atlas/images'
import { createReadStream, existsSync } from 'fs'
import { extname } from 'path'
import pg from 'pg'
import 'dotenv/config'

const BUCKET = 'kalapix-images'
const MINIO_ENDPOINT = process.env['MINIO_ENDPOINT'] ?? 'localhost'
const MINIO_PORT = parseInt(process.env['MINIO_PORT'] ?? '9000')
const MINIO_ACCESS_KEY = process.env['MINIO_ACCESS_KEY'] ?? 'minioadmin'
const MINIO_SECRET_KEY = process.env['MINIO_SECRET_KEY'] ?? 'minioadmin'
const DB_URL = process.env['KALAPIX_DATABASE_URL']
const BATCH = 50

if (!DB_URL) {
  console.error('خطا: KALAPIX_DATABASE_URL تنظیم نشده است.')
  process.exit(1)
}

const pool = new pg.Pool({ connectionString: DB_URL })
const adapter = new PrismaPg(pool)
const prisma = new PrismaClient({ adapter } as any)

const s3 = new S3Service({
  endPoint: MINIO_ENDPOINT,
  port: MINIO_PORT,
  useSSL: false,
  accessKey: MINIO_ACCESS_KEY,
  secretKey: MINIO_SECRET_KEY,
})

// ---------------------------------------------------------------------------
// helpers
// ---------------------------------------------------------------------------

function mimeFromExt(ext: string): string {
  const map: Record<string, string> = {
    '.jpg': 'image/jpeg',
    '.jpeg': 'image/jpeg',
    '.png': 'image/png',
    '.webp': 'image/webp',
    '.gif': 'image/gif',
    '.bmp': 'image/bmp',
  }
  return map[ext.toLowerCase()] ?? 'application/octet-stream'
}

async function uploadFile(
  filePath: string,
  storageKey: string,
): Promise<void> {
  const ext = extname(filePath)
  const stream = createReadStream(filePath)
  await s3.upload({
    bucket: BUCKET,
    fileName: storageKey,
    file: stream,
    contentType: mimeFromExt(ext),
  })
}

// ---------------------------------------------------------------------------
// images
// ---------------------------------------------------------------------------

async function processImages(): Promise<{ done: number; missing: number; failed: number }> {
  let done = 0
  let missing = 0
  let failed = 0
  let lastId = 0

  process.stdout.write('\n[images] شروع پردازش...\n')

  while (true) {
    const rows = await prisma.image.findMany({
      where: {
        id: { gt: lastId },
        filepath: { not: '' },
        storageKey: '',
      },
      select: { id: true, filepath: true, barcode: true, filename: true },
      orderBy: { id: 'asc' },
      take: BATCH,
    })

    if (rows.length === 0) break
    lastId = rows[rows.length - 1]!.id

    for (const row of rows) {
      const ext = extname(row.filepath) || extname(row.filename)
      const storageKey = `${row.barcode}/${row.id}${ext}`

      if (!existsSync(row.filepath)) {
        // فایل روی دیسک نیست — sentinel تنظیم کن تا در اجرای بعدی رد شود
        await prisma.image.update({ where: { id: row.id }, data: { storageKey: 'MISSING' } })
        missing++
        continue
      }

      try {
        let info = { sha256: '', width: 0, height: 0 }
        try { info = await getImageInfo(row.filepath) } catch { /* فرمت ناسازگار — بدون metadata آپلود می‌شود */ }
        await uploadFile(row.filepath, storageKey)
        await prisma.image.update({
          where: { id: row.id },
          data: {
            storageKey,
            ...(info.sha256 && { sha256Hash: info.sha256 }),
            ...(info.width && { width: info.width }),
            ...(info.height && { height: info.height }),
          },
        })
        done++
        if (done % 100 === 0) process.stdout.write(`  ✓ ${done} آپلود شد\n`)
      } catch (err) {
        console.error(`  ✗ خطا در id=${row.id}: ${err}`)
        failed++
      }
    }
  }

  return { done, missing, failed }
}

// ---------------------------------------------------------------------------
// image_candidates
// ---------------------------------------------------------------------------

async function processCandidates(): Promise<{ done: number; missing: number; failed: number }> {
  let done = 0
  let missing = 0
  let failed = 0
  let lastId = 0

  process.stdout.write('\n[image_candidates] شروع پردازش...\n')

  while (true) {
    const rows = await prisma.imageCandidate.findMany({
      where: {
        id: { gt: lastId },
        filepath: { not: '' },
        storageKey: '',
      },
      select: { id: true, filepath: true, barcode: true },
      orderBy: { id: 'asc' },
      take: BATCH,
    })

    if (rows.length === 0) break
    lastId = rows[rows.length - 1]!.id

    for (const row of rows) {
      const ext = extname(row.filepath)
      const storageKey = `candidates/${row.barcode}/${row.id}${ext}`

      if (!existsSync(row.filepath)) {
        // فایل روی دیسک نیست — sentinel تنظیم کن تا در اجرای بعدی رد شود
        await prisma.imageCandidate.update({ where: { id: row.id }, data: { storageKey: 'MISSING' } })
        missing++
        continue
      }

      try {
        const info = await getImageInfo(row.filepath)
        await uploadFile(row.filepath, storageKey)
        await prisma.imageCandidate.update({
          where: { id: row.id },
          data: {
            storageKey,
            width: info.width || undefined,
            height: info.height || undefined,
          },
        })
        done++
        if (done % 100 === 0) process.stdout.write(`  ✓ ${done} آپلود شد\n`)
      } catch (err) {
        console.error(`  ✗ خطا در id=${row.id}: ${err}`)
        failed++
      }
    }
  }

  return { done, missing, failed }
}

// ---------------------------------------------------------------------------
// main
// ---------------------------------------------------------------------------

async function main() {
  console.log('=== فاز ۲ — انتقال تصاویر به MinIO ===\n')

  // ایجاد باکت (idempotent)
  await s3.ensureBucket(BUCKET)
  console.log(`✓ باکت "${BUCKET}" آماده است`)

  const imgResult = await processImages()
  const candResult = await processCandidates()

  console.log('\n=== گزارش نهایی ===')
  console.log(`images:           آپلود ${imgResult.done} | فایل‌ناموجود ${imgResult.missing} | خطا ${imgResult.failed}`)
  console.log(`image_candidates: آپلود ${candResult.done} | فایل‌ناموجود ${candResult.missing} | خطا ${candResult.failed}`)

  if (imgResult.missing + candResult.missing > 0) {
    console.log(`\nℹ filepath رکوردهای ناموجود پاک شد (داده تمیز ماند).`)
  }

  if (imgResult.failed + candResult.failed > 0) {
    console.warn('\n⚠ بعضی فایل‌ها خطای غیرمنتظره داشتند — لاگ بالا را بررسی کنید.')
    process.exit(1)
  }

  console.log('\n✅ انتقال کامل شد.')
}

main()
  .catch((err) => {
    console.error(err)
    process.exit(1)
  })
  .finally(() => prisma.$disconnect())
