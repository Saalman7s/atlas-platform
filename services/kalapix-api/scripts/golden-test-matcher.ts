/**
 * فاز ۶ — golden test موتور تطبیق
 *
 * جدول فعلی `matches` (تولیدشده توسط matcher.py پایتون روی همین products/images
 * مهاجرت‌شده) به‌عنوان fixture در نظر گرفته می‌شود. این اسکریپت matcher جدید
 * TypeScript (services/kalapix-worker/src/ingest/matcher-core.ts) را روی همان
 * products/images اجرا می‌کند — بدون نوشتن چیزی در DB — و نتیجه را با ردیف‌های
 * موجود matches مقایسه می‌کند. read-only محض؛ به هیچ سایت/ووکامرس زنده‌ای
 * دست نمی‌زند.
 *
 * اجرا:
 *   KALAPIX_DATABASE_URL="postgresql://atlas:atlas@localhost:5432/kalapix_db" \
 *   pnpm --filter @atlas/kalapix-api golden:matcher
 */

import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '@prisma/kalapix-client';
import { writeFileSync } from 'fs';
import { resolve } from 'path';
import 'dotenv/config';
// دیپ-ایمپورت عمدی از سرویس دیگر: matcher-core.ts هیچ side-effect دیتابیسی
// ندارد (فقط توابع خالص)، پس import کردنش از اینجا امن است — نکته‌ی مهم:
// این تنها منبع حقیقتِ منطق تطبیق است، این اسکریپت کپی‌ای از آن نگه نمی‌دارد
// تا golden test هیچ‌وقت از رفتار واقعی صف kalapix:ingest جدا نیفتد.
import { computeMatches } from '../../kalapix-worker/src/ingest/matcher-core';

const DB_URL = process.env['KALAPIX_DATABASE_URL'];
if (!DB_URL) {
  console.error('خطا: KALAPIX_DATABASE_URL تنظیم نشده است.');
  process.exit(1);
}

const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString: DB_URL }) });

function key(productId: number, imageId: number): string {
  return `${productId}:${imageId}`;
}

// matcher.py فقط این سه روش را تولید می‌کرد؛ بقیه‌ی مقادیر method در جدول
// matches (google, snapp, wecobox, local, google_secondary, repair_filename)
// از زیرسیستم‌های دیگر پایتون می‌آیند (تأیید کاندیدای گوگل/اسنپ، wecobox،
// اسکریپت‌های تعمیر دستی) که در فاز ۴/۷ پورت می‌شوند، نه اینجا — مقایسه‌شان
// با matcher جدید بی‌معنی است چون matcher هرگز مسئول تولیدشان نبوده.
function isMatcherPyMethod(method: string): boolean {
  return method === 'barcode' || method === 'excel_ref' || method.startsWith('similarity:');
}

async function main() {
  console.log('📥 بارگذاری products/images/matches از kalapix_db ...');
  const [products, images, allMatches] = await Promise.all([
    prisma.product.findMany(),
    prisma.image.findMany({ where: { isDuplicate: false } }),
    prisma.match.findMany(),
  ]);
  const existingMatches = allMatches.filter((m) => isMatcherPyMethod(m.method));
  console.log(
    `   products=${products.length} images=${images.length} matches(existing, همه)=${allMatches.length} matches(existing, matcher.py)=${existingMatches.length}`,
  );

  console.log('🖼️  اجرای matcher جدید (TypeScript) ...');
  const { matches: computed, stats } = computeMatches(products, images);
  console.log(
    `   computed: barcode=${stats.barcode} excel_ref=${stats.excelRef} similarity=${stats.similarity} total=${stats.total}`,
  );

  const existingByKey = new Map(existingMatches.map((m) => [key(m.productId, m.imageId), m]));
  const computedByKey = new Map(computed.map((m) => [key(m.productId, m.imageId), m]));

  let exactPairMatch = 0;
  let methodMismatch = 0;
  const methodMismatches: Array<{ productId: number; imageId: number; python: string; ts: string }> = [];

  for (const [k, existing] of existingByKey) {
    const c = computedByKey.get(k);
    if (!c) continue;
    // مقایسه‌ی روش با تلورانس روی similarity:X.XX (احتمال گرد کردن متفاوت اعشار سوم)
    const sameMethodFamily =
      existing.method === c.method || (existing.method.startsWith('similarity:') && c.method.startsWith('similarity:'));
    if (sameMethodFamily) {
      exactPairMatch++;
    } else {
      methodMismatch++;
      methodMismatches.push({ productId: existing.productId, imageId: existing.imageId, python: existing.method, ts: c.method });
    }
  }

  const onlyInPython = [...existingByKey.keys()].filter((k) => !computedByKey.has(k));
  const onlyInTs = [...computedByKey.keys()].filter((k) => !existingByKey.has(k));

  const parityPct = existingMatches.length > 0 ? (exactPairMatch / existingMatches.length) * 100 : 100;

  console.log('\n📊 نتایج golden test:');
  console.log(`   جفت (product,image) مشترک با روش سازگار: ${exactPairMatch}`);
  console.log(`   جفت مشترک با روش متفاوت:                  ${methodMismatch}`);
  console.log(`   فقط در پایتون (missing در TS):             ${onlyInPython.length}`);
  console.log(`   فقط در TS (اضافه نسبت به پایتون):          ${onlyInTs.length}`);
  console.log(`   تطابق: ${parityPct.toFixed(2)}%  (هدف پلن: ≥۹۹٪)`);

  const outPath = resolve(__dirname, '..', 'golden-test-matcher-report.json');
  writeFileSync(
    outPath,
    JSON.stringify(
      {
        generatedAt: new Date().toISOString(),
        counts: {
          products: products.length,
          images: images.length,
          existingMatches: existingMatches.length,
          computedMatches: computed.length,
          exactPairMatch,
          methodMismatch,
          onlyInPythonCount: onlyInPython.length,
          onlyInTsCount: onlyInTs.length,
          parityPct,
        },
        methodMismatchSample: methodMismatches.slice(0, 200),
        onlyInPythonSample: onlyInPython.slice(0, 500),
        onlyInTsSample: onlyInTs.slice(0, 500),
      },
      null,
      2,
    ),
  );
  console.log(`\n📄 گزارش کامل: ${outPath}`);

  await prisma.$disconnect();
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
