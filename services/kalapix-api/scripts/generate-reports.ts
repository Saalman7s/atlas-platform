/**
 * فاز ۶ — پورت reporter.py: تولید گزارش‌های CSV/JSON/خلاصه از وضعیت فعلی دیتابیس.
 * برخلاف پایتون که مستقیم از دیسک/SQLite می‌خواند، اینجا از Prisma روی
 * kalapix_db می‌خواند؛ خروجی‌ها محلی روی هاست نوشته می‌شوند (همان الگوی
 * پایتون: reports/ زیر OUTPUT_ROOT) — چون مصرف‌کننده‌ی این گزارش‌ها انسان
 * است (بررسی دستی)، نه یک سرویس دیگر؛ آپلود به MinIO یا endpoint API اضافه
 * نشد چون هیچ مصرف‌کننده‌ی خودکاری برایش وجود ندارد (طبق قاعده‌ی «انتزاع
 * زودرس بدتر از تکرار است» در MIGRATION_PLAN.md §۴.۱).
 *
 * اجرا:
 *   KALAPIX_DATABASE_URL="postgresql://atlas:atlas@localhost:5432/kalapix_db" \
 *   pnpm --filter @atlas/kalapix-api reports:generate
 */

import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '@prisma/kalapix-client';
import { mkdirSync, writeFileSync } from 'fs';
import { resolve } from 'path';
import 'dotenv/config';

const DB_URL = process.env['KALAPIX_DATABASE_URL'];
if (!DB_URL) {
  console.error('خطا: KALAPIX_DATABASE_URL تنظیم نشده است.');
  process.exit(1);
}

const OUTPUT_DIR = process.env['KALAPIX_REPORTS_DIR'] ?? resolve(process.cwd(), 'kalapix-reports');
const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString: DB_URL }) });

function ts(): string {
  return new Date().toISOString().replace(/[-:T.]/g, '').slice(0, 14);
}

function csvEscape(value: unknown): string {
  const s = value === null || value === undefined ? '' : String(value);
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

function writeCsv(path: string, headers: string[], rows: unknown[][]): void {
  const lines = [headers.join(','), ...rows.map((r) => r.map(csvEscape).join(','))];
  writeFileSync(path, '﻿' + lines.join('\n'), 'utf-8'); // BOM — مثل utf-8-sig پایتون، برای اکسل فارسی
}

async function generateCleanCsv(dir: string, stamp: string) {
  const path = resolve(dir, `products_clean_${stamp}.csv`);
  const products = await prisma.product.findMany({
    include: { matches: { include: { image: true } } },
    orderBy: [{ rawCategory: 'asc' }, { name: 'asc' }],
  });

  const rows = products.map((p) => {
    const bySlot = new Map(p.matches.map((m) => [m.slot, m]));
    const maxConfidence = p.matches.length ? Math.max(...p.matches.map((m) => m.confidence)) : undefined;
    return [
      p.barcode,
      p.name,
      p.rawCategory,
      p.subcategory,
      p.rawBrand,
      p.version,
      bySlot.get(1)?.image.filepath ?? '',
      bySlot.get(2)?.image.filepath ?? '',
      bySlot.get(3)?.image.filepath ?? '',
      p.matches.length > 0 ? 'matched' : 'no_image',
      maxConfidence !== undefined ? maxConfidence.toFixed(2) : '',
      [...new Set(p.matches.map((m) => m.method))].join(';'),
    ];
  });

  writeCsv(
    path,
    ['barcode', 'name', 'category', 'subcategory', 'brand', 'version', 'image1', 'image2', 'image3', 'status', 'confidence', 'match_methods'],
    rows,
  );
  console.log(`   📄 ${path} — ${rows.length} محصول`);
  return path;
}

async function generateMissingReport(dir: string, stamp: string) {
  const path = resolve(dir, `missing_images_${stamp}.csv`);
  const products = await prisma.product.findMany({ where: { matches: { none: {} } }, orderBy: [{ rawCategory: 'asc' }, { name: 'asc' }] });
  writeCsv(
    path,
    ['barcode', 'name', 'category', 'subcategory', 'version'],
    products.map((p) => [p.barcode, p.name, p.rawCategory, p.subcategory, p.version]),
  );
  console.log(`   📄 ${path} — ${products.length} محصول بدون تصویر`);
  return path;
}

async function generateUnusedImagesReport(dir: string, stamp: string) {
  const path = resolve(dir, `unused_images_${stamp}.csv`);
  const images = await prisma.image.findMany({
    where: { matches: { none: {} }, isDuplicate: false },
    orderBy: [{ version: 'asc' }, { category: 'asc' }],
  });
  writeCsv(
    path,
    ['filename', 'filepath', 'version', 'category', 'file_size_kb'],
    images.map((i) => [i.filename, i.filepath, i.version, i.category, Math.floor(i.fileSize / 1024)]),
  );
  console.log(`   📄 ${path} — ${images.length} تصویر بدون محصول`);
  return path;
}

async function generateDuplicatesReport(dir: string, stamp: string) {
  const path = resolve(dir, `duplicates_${stamp}.csv`);
  const dups = await prisma.image.findMany({
    where: { isDuplicate: true },
    orderBy: { sha256Hash: 'asc' },
  });
  const originals = await prisma.image.findMany({
    where: { id: { in: dups.map((d) => d.duplicateOf).filter((id): id is number => id != null) } },
  });
  const originalById = new Map(originals.map((o) => [o.id, o]));

  writeCsv(
    path,
    ['duplicate_file', 'duplicate_path', 'hash', 'original_file', 'original_path'],
    dups.map((d) => {
      const orig = d.duplicateOf ? originalById.get(d.duplicateOf) : undefined;
      return [d.filename, d.filepath, d.sha256Hash, orig?.filename ?? '', orig?.filepath ?? ''];
    }),
  );
  console.log(`   📄 ${path} — ${dups.length} تصویر تکراری`);
  return path;
}

async function generateWoocommerceCsv(dir: string, stamp: string) {
  const path = resolve(dir, `woocommerce_import_${stamp}.csv`);
  const products = await prisma.product.findMany({
    include: { matches: { include: { image: true } } },
    orderBy: [{ rawCategory: 'asc' }, { name: 'asc' }],
  });
  const rows = products.map((p) => {
    const images = p.matches
      .slice()
      .sort((a, b) => a.slot - b.slot)
      .map((m) => m.image.filepath)
      .filter(Boolean);
    const cat = p.subcategory ? `${p.rawCategory} > ${p.subcategory}` : p.rawCategory;
    return [p.barcode, p.name, cat, p.rawBrand, images.join(', '), '', '', ''];
  });
  writeCsv(path, ['SKU', 'Name', 'Categories', 'Tags', 'Images', 'Regular price', 'Stock', 'Short description'], rows);
  console.log(`   📄 ${path} — آماده واردات ووکامرس`);
  return path;
}

async function generateIssuesJson(dir: string, stamp: string) {
  const path = resolve(dir, `issues_${stamp}.json`);
  const [summary, issues] = await Promise.all([
    prisma.issue.groupBy({ by: ['category', 'severity'], _count: { _all: true } }),
    prisma.issue.findMany({ orderBy: { id: 'desc' }, take: 500 }),
  ]);
  writeFileSync(
    path,
    JSON.stringify({ generatedAt: new Date().toISOString(), summary, totalIssues: issues.length, issues }, null, 2),
    'utf-8',
  );
  console.log(`   📄 ${path} — ${issues.length} مشکل (حداکثر ۵۰۰ نمونه)`);
  return path;
}

async function generateSummary(dir: string, stamp: string) {
  const path = resolve(dir, `summary_${stamp}.txt`);
  const [totalProducts, uniqueBarcodes, totalImages, dupImages, totalMatches, matchedProductIds] = await Promise.all([
    prisma.product.count(),
    prisma.product.findMany({ distinct: ['barcode'], select: { id: true } }).then((r) => r.length),
    prisma.image.count(),
    prisma.image.count({ where: { isDuplicate: true } }),
    prisma.match.count(),
    prisma.match.findMany({ distinct: ['productId'], select: { productId: true } }).then((r) => r.length),
  ]);
  const unmatched = Math.max(0, totalProducts - matchedProductIds);
  const matchRate = totalProducts > 0 ? (matchedProductIds / totalProducts) * 100 : 0;

  const text = `
${'='.repeat(60)}
  KalaPix - گزارش خلاصه
  ${new Date().toISOString()}
${'='.repeat(60)}

📦 محصولات:
   کل ردیف‌ها:        ${totalProducts}
   بارکدهای یکتا:     ${uniqueBarcodes}
   تکراری بین نسخه‌ها: ${totalProducts - uniqueBarcodes}

🖼️  تصاویر:
   کل تصاویر:        ${totalImages}
   تکراری (hash):     ${dupImages}
   تصاویر خالص:      ${totalImages - dupImages}

🔗 تطبیق:
   تطبیق‌های انجام‌شده: ${totalMatches}
   محصولات با تصویر:   ${matchedProductIds}
   محصولات بدون تصویر: ${unmatched}
   نرخ تطبیق:         ${matchRate.toFixed(1)}%
${'='.repeat(60)}
`;
  writeFileSync(path, text, 'utf-8');
  console.log(`   📄 ${path}`);
  console.log(text);
  return path;
}

async function main() {
  mkdirSync(OUTPUT_DIR, { recursive: true });
  const stamp = ts();
  console.log(`\n${'='.repeat(60)}\n📤 KalaPix Report Generator\n${'='.repeat(60)}`);

  const files = [
    await generateCleanCsv(OUTPUT_DIR, stamp),
    await generateMissingReport(OUTPUT_DIR, stamp),
    await generateUnusedImagesReport(OUTPUT_DIR, stamp),
    await generateDuplicatesReport(OUTPUT_DIR, stamp),
    await generateWoocommerceCsv(OUTPUT_DIR, stamp),
    await generateIssuesJson(OUTPUT_DIR, stamp),
    await generateSummary(OUTPUT_DIR, stamp),
  ];

  console.log(`\n   ✅ ${files.length} گزارش در ${OUTPUT_DIR}/`);
  await prisma.$disconnect();
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
