/**
 * پایلوت اندازه‌گیری‌شده — گام ۱ از کار «قید ۶۲۶ را از fetch مرحله ۱ بردار»
 * (docs/kalapix/IMAGE_COVERAGE_STRATEGY.md §۳؛ نشست معماری ۱۴۰۵/۰۶/۲۶).
 *
 * ⚠️ fetch زندهٔ خواندنی به سایت‌های شخص ثالث می‌زند (همان `searchIranianSites`ی
 * که `image-fetch-site.ts` استفاده می‌کند) — مجوزش از قبل گرفته شده، فقط برای
 * خواندن. **auto-approve عمداً خاموش است**: نتیجه به‌جای `verified=true` به‌صورت
 * `image_candidates` با `sourceType='store_api_pilot', status='pending'` ثبت
 * می‌شود تا دقت واقعی قبل از اعتماد بهش سنجیده شود. هیچ نوشتنی روی ووکامرس
 * زنده انجام نمی‌شود.
 *
 * تعریف «شکاف پوشش» طبق متن کار: بارکدی که `sync_statuses` با وضعیتی غیر از
 * `not_in_wc` دارد، هیچ `images` تأییدشدهٔ غیرتکراری ندارد، و هیچ
 * `image_candidates` در وضعیت pending ندارد.
 *
 * resumable: پیشرفت در یک فایل JSON کنار همین اسکریپت ذخیره می‌شود (نه در
 * ریپو — مسیرش با PILOT_PROGRESS_FILE قابل override است، پیش‌فرض در /tmp).
 * اجرای دوباره بارکدهای already-attempted را رد می‌کند.
 *
 * اجرا (داخل کانتینر dev، چون `../src/prisma` به KALAPIX_DATABASE_URL نیاز دارد):
 *   docker exec atlas-kalapix-worker-dev bash -lc \
 *     "cd services/kalapix-worker && pnpm pilot:source-domain-images"
 *
 * گزارش نهایی هم روی کنسول چاپ می‌شود هم به‌صورت JSON در PILOT_REPORT_FILE نوشته می‌شود.
 */

import { writeFileSync, readFileSync, existsSync, mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import { RateLimiter } from '@atlas/scraper';
import { prisma } from '../src/prisma';
import { searchIranianSites } from '../src/fetchers/iranian';

const SAMPLE_SIZE_PER_GROUP = 100;
const PER_BARCODE_DELAY_MS = 1800;
const SOURCE_TYPE = 'store_api_pilot';

const PROGRESS_FILE = process.env['PILOT_PROGRESS_FILE'] ?? '/tmp/kalapix-pilot-source-domain-progress.json';
const REPORT_FILE = process.env['PILOT_REPORT_FILE'] ?? '/tmp/kalapix-pilot-source-domain-report.json';

type Origin = 'iranian' | 'foreign';
type PilotResult = { url: string; productUrl: string; source: string; ambiguous?: boolean };
type ProgressEntry = { barcode: string; name: string; origin: Origin; attempted: true; results: PilotResult[] };
type Progress = { entries: Record<string, ProgressEntry> };

function loadProgress(): Progress {
  if (!existsSync(PROGRESS_FILE)) return { entries: {} };
  try {
    return JSON.parse(readFileSync(PROGRESS_FILE, 'utf-8')) as Progress;
  } catch {
    console.warn(`   ⚠️ فایل پیشرفت خراب بود، از صفر شروع می‌شود: ${PROGRESS_FILE}`);
    return { entries: {} };
  }
}

function saveProgress(progress: Progress): void {
  mkdirSync(dirname(PROGRESS_FILE), { recursive: true });
  writeFileSync(PROGRESS_FILE, JSON.stringify(progress, null, 2));
}

type GapRow = { barcode: string; name: string };

/** طبق تعریف دقیق کار — بدون هیچ فیلتر مبدأ در خودِ کوئری. */
async function selectCoverageGap(): Promise<GapRow[]> {
  return prisma.$queryRaw<GapRow[]>`
    SELECT DISTINCT ON (sp.barcode) sp.barcode, sp.name
    FROM sync_statuses ss
    JOIN store_products sp ON sp.id = ss."storeProductId"
    WHERE ss.status != 'not_in_wc'
      AND NOT EXISTS (
        SELECT 1 FROM images i WHERE i.barcode = sp.barcode AND i.verified = true AND i."isDuplicate" = false
      )
      AND NOT EXISTS (
        SELECT 1 FROM image_candidates gc WHERE gc.barcode = sp.barcode AND gc.status = 'pending'
      )
    ORDER BY sp.barcode ASC
  `;
}

async function countNeverSearched(barcodes: string[]): Promise<number> {
  if (!barcodes.length) return 0;
  const searched = await prisma.$queryRaw<{ barcode: string }[]>`
    SELECT DISTINCT barcode FROM product_sources WHERE barcode = ANY(${barcodes})
  `;
  const searchedSet = new Set(searched.map((r) => r.barcode));
  return barcodes.filter((b) => !searchedSet.has(b)).length;
}

async function alreadyHasPilotCandidates(barcode: string): Promise<boolean> {
  const existing = await prisma.imageCandidate.findFirst({ where: { barcode, sourceType: SOURCE_TYPE } });
  return Boolean(existing);
}

async function recordCandidates(barcode: string, results: PilotResult[]): Promise<number> {
  if (!results.length) return 0;
  await prisma.imageCandidate.createMany({
    data: results.map((r, i) => ({
      barcode,
      rank: i + 1,
      sourceType: SOURCE_TYPE,
      url: r.url,
      status: 'pending',
      selectable: !r.ambiguous,
    })),
  });
  return results.length;
}

async function main(): Promise<void> {
  console.log(`\n${'='.repeat(70)}\n🧪 پایلوت — حذف قید ۶۲۶ از fetch مرحلهٔ ۱ (auto-approve خاموش)\n${'='.repeat(70)}\n`);

  const gap = await selectCoverageGap();
  const iranian = gap.filter((r) => r.barcode.startsWith('626'));
  const foreign = gap.filter((r) => !r.barcode.startsWith('626'));
  const neverSearched = await countNeverSearched(gap.map((r) => r.barcode));

  console.log(`   شکاف کل: ${gap.length} بارکد (ایرانی: ${iranian.length} · غیرایرانی: ${foreign.length})`);
  console.log(`   بدون هیچ ردیف در product_sources (هرگز جستجو نشده): ${neverSearched}`);

  const iranianSample = iranian.slice(0, SAMPLE_SIZE_PER_GROUP);
  const foreignSample = foreign.slice(0, SAMPLE_SIZE_PER_GROUP);
  console.log(`   نمونهٔ پایلوت: ${iranianSample.length} ایرانی + ${foreignSample.length} غیرایرانی\n`);

  const progress = loadProgress();
  const limiter = new RateLimiter(PER_BARCODE_DELAY_MS);
  const todo: { row: GapRow; origin: Origin }[] = [
    ...iranianSample.map((row) => ({ row, origin: 'iranian' as const })),
    ...foreignSample.map((row) => ({ row, origin: 'foreign' as const })),
  ];

  let done = 0;
  for (const { row, origin } of todo) {
    if (progress.entries[row.barcode]) {
      done++;
      continue;
    }

    // یک محدودکنندهٔ سراسری (نه به‌ازای دامنه) کافی است: هر بارکد یک fan-out
    // موازی به همهٔ دامنه‌های IRANIAN_SITES می‌زند، پس فاصله‌گذاری بین
    // بارکدها خودش فاصلهٔ بین درخواست‌های متوالی به هر دامنه را هم تضمین
    // می‌کند — بدون نیاز به دستکاری searchIranianSites برای گرفتن یک
    // RateLimiter جدا به‌ازای هر دامنه.
    await limiter.wait('pilot');

    let results: PilotResult[] = [];
    try {
      results = await searchIranianSites(row.barcode, row.name, 10);
    } catch (e) {
      console.error(`   ✗ ${row.barcode}: خطا در جستجو — ${e instanceof Error ? e.message : String(e)}`);
    }

    const alreadyRecorded = await alreadyHasPilotCandidates(row.barcode);
    const written = alreadyRecorded ? 0 : await recordCandidates(row.barcode, results);

    progress.entries[row.barcode] = { barcode: row.barcode, name: row.name, origin, attempted: true, results };
    saveProgress(progress);

    done++;
    const tag = results.length ? `${results.length} نتیجه (${written} کاندیدای جدید)` : 'بدون نتیجه';
    console.log(`   [${done}/${todo.length}] ${origin === 'iranian' ? 'IR' : 'INT'} ${row.barcode}: ${tag}`);
  }

  buildAndWriteReport(progress, todo.map((t) => t.row.barcode));
  await prisma.$disconnect();
}

function buildAndWriteReport(progress: Progress, targetBarcodes: string[]): void {
  const entries = targetBarcodes.map((b) => progress.entries[b]).filter((e): e is ProgressEntry => Boolean(e));

  function summarize(origin: Origin) {
    const group = entries.filter((e) => e.origin === origin);
    const withHits = group.filter((e) => e.results.length > 0);
    const byDomain = new Map<string, number>();
    for (const e of group) {
      for (const r of e.results) byDomain.set(r.source, (byDomain.get(r.source) ?? 0) + 1);
    }
    return {
      total: group.length,
      barcodesWithAtLeastOneHit: withHits.length,
      hitRate: group.length ? withHits.length / group.length : 0,
      resultsByDomain: Object.fromEntries([...byDomain.entries()].sort((a, b) => b[1] - a[1])),
      totalResults: group.reduce((n, e) => n + e.results.length, 0),
    };
  }

  const sampleForReview = entries
    .filter((e) => e.results.length > 0)
    .slice(0, 20)
    .map((e) => ({ barcode: e.barcode, origin: e.origin, name: e.name, results: e.results }));

  const report = {
    generatedAt: new Date().toISOString(),
    sampleSizePerGroup: SAMPLE_SIZE_PER_GROUP,
    iranian: summarize('iranian'),
    foreign: summarize('foreign'),
    sampleForVisualReview: sampleForReview,
  };

  mkdirSync(dirname(REPORT_FILE), { recursive: true });
  writeFileSync(REPORT_FILE, JSON.stringify(report, null, 2));

  console.log(`\n${'='.repeat(70)}\n📊 خلاصهٔ پایلوت\n${'='.repeat(70)}`);
  for (const origin of ['iranian', 'foreign'] as const) {
    const s = origin === 'iranian' ? report.iranian : report.foreign;
    console.log(`\n${origin === 'iranian' ? 'ایرانی (626)' : 'غیرایرانی'}: ${s.total} بارکد`);
    console.log(`   نرخ برخورد: ${s.barcodesWithAtLeastOneHit}/${s.total} (${(s.hitRate * 100).toFixed(1)}%)`);
    console.log(`   مجموع نتایج: ${s.totalResults}`);
    console.log(`   به تفکیک دامنه: ${JSON.stringify(s.resultsByDomain)}`);
  }
  console.log(`\nگزارش کامل: ${REPORT_FILE}`);
  console.log(`نمونهٔ ۲۰ تایی برای بازبینی چشمی در همان فایل، کلید sampleForVisualReview.\n`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
