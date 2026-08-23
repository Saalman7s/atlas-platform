/**
 * فاز ۶ — پورت export_sku_images() از exporter.py: کپی تصاویر محصولات
 * SKU-matched یک سایت به یک پوشه‌ی محلی جدا، برای آپلود دستی (FTP/rsync).
 * برخلاف پایتون که از دیسک کپی می‌کرد، اینجا از MinIO دانلود می‌شود
 * (originals، یا optimized/webp اگر --optimized/--webp داده شود و آن نسخه
 * از پیش توسط صف kalapix:optimize تولید شده باشد).
 *
 * اجرا:
 *   KALAPIX_DATABASE_URL="postgresql://atlas:atlas@localhost:5432/kalapix_db" \
 *   pnpm --filter @atlas/kalapix-api export:sku-images -- --site=1 [--optimized] [--webp] [--dry-run]
 */

import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '@prisma/kalapix-client';
import { S3Service } from '@atlas/s3';
import { mkdirSync, writeFileSync, statSync } from 'fs';
import { resolve } from 'path';
import 'dotenv/config';

const DB_URL = process.env['KALAPIX_DATABASE_URL'];
if (!DB_URL) {
  console.error('خطا: KALAPIX_DATABASE_URL تنظیم نشده است.');
  process.exit(1);
}

const args = process.argv.slice(2);
const siteId = Number(args.find((a) => a.startsWith('--site='))?.split('=')[1]);
const useOptimized = args.includes('--optimized');
const useWebp = args.includes('--webp');
const dryRun = args.includes('--dry-run');
const OUTPUT_DIR = process.env['KALAPIX_EXPORT_DIR'] ?? resolve(process.cwd(), 'kalapix-export', 'sku_based');

if (!siteId) {
  console.error('استفاده: export:sku-images -- --site=<id> [--optimized] [--webp] [--dry-run]');
  process.exit(1);
}

const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString: DB_URL }) });
const s3 = new S3Service({
  endPoint: process.env['MINIO_ENDPOINT'] ?? 'localhost',
  port: parseInt(process.env['MINIO_PORT'] ?? '9000', 10),
  useSSL: process.env['MINIO_USE_SSL'] === 'true',
  accessKey: process.env['MINIO_ACCESS_KEY'] ?? 'minioadmin',
  secretKey: process.env['MINIO_SECRET_KEY'] ?? 'minioadmin',
});
const BUCKET = 'kalapix-images';

async function downloadToFile(storageKey: string, destPath: string): Promise<void> {
  const stream = await s3.download(BUCKET, storageKey);
  const chunks: Buffer[] = [];
  for await (const chunk of stream) chunks.push(chunk as Buffer);
  writeFileSync(destPath, Buffer.concat(chunks));
}

async function main() {
  console.log(`\n${'='.repeat(60)}\n📦 KalaPix Image Exporter — site=${siteId}\n   مقصد: ${OUTPUT_DIR}${dryRun ? '\n   🏃 dry-run' : ''}\n${'='.repeat(60)}`);

  const storeProducts = await prisma.storeProduct.findMany({ where: { siteId } });
  const barcodes = [...new Set(storeProducts.map((sp) => sp.barcode))];

  const products = await prisma.product.findMany({ where: { barcode: { in: barcodes } }, select: { id: true, barcode: true } });
  const productIdByBarcode = new Map(products.map((p) => [p.barcode, p.id]));

  const matches = await prisma.match.findMany({
    where: { productId: { in: products.map((p) => p.id) }, image: { isDuplicate: false } },
    include: { image: true },
    orderBy: { slot: 'asc' },
  });
  const matchesByProductId = new Map<number, typeof matches>();
  for (const m of matches) {
    if (!matchesByProductId.has(m.productId)) matchesByProductId.set(m.productId, []);
    matchesByProductId.get(m.productId)!.push(m);
  }

  type Row = { sku: string; barcode: string; slot: number; image: (typeof matches)[number]['image'] };
  const rows: Row[] = [];
  for (const sp of storeProducts) {
    const productId = productIdByBarcode.get(sp.barcode);
    if (!productId) continue;
    for (const m of matchesByProductId.get(productId) ?? []) {
      rows.push({ sku: sp.sku, barcode: sp.barcode, slot: m.slot, image: m.image });
    }
  }

  if (rows.length === 0) {
    console.log('\n   ❌ هیچ تصویر SKU-matched پیدا نشد! ابتدا اکسل فروشگاه را import کنید.');
    await prisma.$disconnect();
    return;
  }

  console.log(`   محصولات (SKU): ${new Set(rows.map((r) => r.sku)).size}`);
  console.log(`   تصاویر: ${rows.length}`);

  if (dryRun) {
    for (const r of rows.slice(0, 20)) console.log(`   ${r.sku} | ${r.barcode} | slot=${r.slot} | ${r.image.filename}`);
    if (rows.length > 20) console.log(`   ... و ${rows.length - 20} مورد دیگر`);
    await prisma.$disconnect();
    return;
  }

  mkdirSync(OUTPUT_DIR, { recursive: true });
  const stats = { copied: 0, skipped: 0, notFound: 0 };

  for (const r of rows) {
    let storageKey = r.image.storageKey;
    let ext = r.image.extension || '.jpg';
    if (useWebp && r.image.webpPath) {
      storageKey = r.image.webpPath;
      ext = '.webp';
    } else if (useOptimized && r.image.optimizedPath) {
      storageKey = r.image.optimizedPath;
    }

    if (!storageKey || storageKey === 'MISSING') {
      stats.notFound++;
      continue;
    }

    const outName = `${r.sku}_${r.slot}${ext}`;
    const outPath = resolve(OUTPUT_DIR, outName);
    try {
      statSync(outPath);
      stats.skipped++;
      continue;
    } catch {
      // فایل وجود ندارد — کپی شود
    }

    try {
      await downloadToFile(storageKey, outPath);
      stats.copied++;
    } catch (e) {
      console.error(`   ✗ خطا در دانلود ${storageKey}: ${e instanceof Error ? e.message : e}`);
      stats.notFound++;
    }
  }

  console.log(`\n   📊 نتایج:\n      کپی شد:   ${stats.copied}\n      رد شد:    ${stats.skipped}\n      پیدا نشد: ${stats.notFound}\n      مسیر:     ${OUTPUT_DIR}`);
  await prisma.$disconnect();
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
