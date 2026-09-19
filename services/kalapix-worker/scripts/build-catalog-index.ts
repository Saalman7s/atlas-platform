/**
 * ایندکس کاتالوگ — اسکریپت crawl و تطبیق.
 *
 * چرا: پروب `بارکد × دامنه` ضربی است (۱٬۶۰۱ بارکد × ۳۴ دامنه ≈ ۵۴٬۰۰۰
 * درخواست، اندازه‌گیری‌شده ~۹ ساعت). هر دو پلتفرم کل کاتالوگ را صفحه‌بندی‌شده
 * می‌دهند، پس یک‌بار crawl + تطبیق محلی هزینه را **جمعی** می‌کند.
 *
 * دو حالت:
 *
 *   1) crawl — برای هر دامنهٔ `woocommerce`/`shopify` غیر-blocked در
 *      `source_domains` کاتالوگ را می‌گیرد و ایندکس را روی دیسک ذخیره می‌کند.
 *      ⚠️ fetch زندهٔ خواندنی. ایندکس تازه (داخل TTL) دوباره crawl نمی‌شود
 *      مگر با `--force`.
 *        pnpm build:catalog-index -- --crawl
 *
 *   2) match — ایندکس‌های تازه را از دیسک می‌خواند و **بدون هیچ درخواست
 *      شبکه‌ای** تطبیق می‌دهد، و برای هر برخورد `image_candidates` با
 *      `sourceType='catalog_index', status='pending'` می‌نویسد.
 *        pnpm build:catalog-index -- --match            (فقط شکاف)
 *        pnpm build:catalog-index -- --match --all      (همهٔ محصولات فروشگاه)
 *        pnpm build:catalog-index -- --match --dry-run  (بدون نوشتن)
 *
 * ⛔ قید ثابت: هیچ‌وقت auto-approve نمی‌کند. هر برخورد — صرف‌نظر از
 * `trustTier` دامنه — فقط کاندیدای `pending` است. فقط `trusted` در مسیر
 * دیگری خودکار است، و این اسکریپت آن مسیر نیست.
 *
 * اجرا داخل کانتینر dev (به `KALAPIX_DATABASE_URL` نیاز دارد):
 *   docker exec atlas-kalapix-worker-dev bash -lc \
 *     "cd services/kalapix-worker && npx tsx scripts/build-catalog-index.ts --crawl"
 */

import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';
import { prisma } from '../src/prisma';
import {
  INDEX_TTL_MS,
  MAX_PAGES_PER_DOMAIN,
  crawlDomainCatalog,
  loadFreshIndexes,
  loadIndex,
  saveIndex,
} from '../src/fetchers/catalog-index';
import { isIndexStale, lookupBarcode, mergeIndexes } from '../src/fetchers/catalog-index-core';

const SOURCE_TYPE = 'catalog_index';
/** چند دامنهٔ متفاوت هم‌زمان crawl شوند. تأخیر مؤدبانه per-domain است، پس این فقط میزبان‌های متفاوت را موازی می‌کند. */
const CRAWL_CONCURRENCY = Number(process.env['CATALOG_CRAWL_CONCURRENCY'] ?? 5);
const REPORT_FILE = process.env['CATALOG_REPORT_FILE'] ?? '/tmp/kalapix-catalog-index-report.json';

type TargetDomain = { domain: string; platform: string; trustTier: string };

async function loadCrawlableDomains(): Promise<TargetDomain[]> {
  const rows = await prisma.sourceDomain.findMany({
    where: { trustTier: { not: 'blocked' }, platform: { in: ['woocommerce', 'shopify'] } },
    select: { domain: true, platform: true, trustTier: true },
  });
  // `trusted` اول: در تطبیق محلی، اولین دامنه‌ای که بارکد را دارد برنده است.
  return rows.sort((a, b) => (a.trustTier === b.trustTier ? 0 : a.trustTier === 'trusted' ? -1 : 1));
}

// ---------------------------------------------------------------------------
// حالت crawl
// ---------------------------------------------------------------------------
type CrawlSummary = {
  domain: string;
  platform: string;
  status: 'indexed' | 'cached' | 'unsupported' | 'error';
  entries: number;
  productsSeen: number;
  pagesFetched: number;
  truncated: boolean;
  reason?: string;
};

async function runCrawl(force: boolean): Promise<void> {
  const domains = await loadCrawlableDomains();
  console.log(`\n${'='.repeat(70)}\n🗂  crawl کاتالوگ — ${domains.length} دامنهٔ woocommerce/shopify\n${'='.repeat(70)}`);
  console.log(`   سقف صفحه به‌ازای دامنه: ${MAX_PAGES_PER_DOMAIN} · TTL ایندکس: ${Math.round(INDEX_TTL_MS / 3_600_000)} ساعت\n`);

  const summaries: CrawlSummary[] = [];
  let index = 0;
  const started = Date.now();

  const worker = async (): Promise<void> => {
    for (;;) {
      const i = index++;
      if (i >= domains.length) return;
      const target = domains[i]!;
      const platform = target.platform as 'woocommerce' | 'shopify';

      if (!force) {
        const existing = loadIndex(target.domain);
        if (existing && !isIndexStale(existing, INDEX_TTL_MS)) {
          summaries.push({
            domain: target.domain, platform, status: 'cached', entries: existing.entries.length,
            productsSeen: existing.productsSeen, pagesFetched: existing.pagesFetched, truncated: existing.truncated,
          });
          console.log(`   [${i + 1}/${domains.length}] ${target.domain}: از کش (${existing.entries.length} بارکد)`);
          continue;
        }
      }

      try {
        const result = await crawlDomainCatalog(target.domain, platform);
        if (!result.supported) {
          // فروشگاه endpoint فهرست را نداد — پروب per-barcode قبلی برایش
          // سر جایش است (`discover-source-domains.ts`). اینجا فقط علامت می‌زنیم.
          summaries.push({ domain: target.domain, platform, status: 'unsupported', entries: 0, productsSeen: 0, pagesFetched: 0, truncated: false, reason: result.reason });
          console.log(`   [${i + 1}/${domains.length}] ${target.domain}: ⚠️ بدون endpoint فهرست — ${result.reason} (fallback: پروب per-barcode)`);
          continue;
        }
        saveIndex(result.index);
        summaries.push({
          domain: target.domain, platform, status: 'indexed', entries: result.index.entries.length,
          productsSeen: result.index.productsSeen, pagesFetched: result.index.pagesFetched, truncated: result.index.truncated,
        });
        console.log(
          `   [${i + 1}/${domains.length}] ${target.domain}: ${result.index.entries.length} بارکد از ` +
            `${result.index.productsSeen} محصول (${result.index.pagesFetched} صفحه${result.index.truncated ? '، ⚠️ به سقف خورد' : ''})`,
        );
      } catch (e) {
        summaries.push({ domain: target.domain, platform, status: 'error', entries: 0, productsSeen: 0, pagesFetched: 0, truncated: false, reason: e instanceof Error ? e.message : String(e) });
        console.error(`   [${i + 1}/${domains.length}] ${target.domain}: ✗ ${e instanceof Error ? e.message : String(e)}`);
      }
    }
  };
  await Promise.all(Array.from({ length: Math.min(CRAWL_CONCURRENCY, domains.length) }, worker));

  const elapsedMin = (Date.now() - started) / 60_000;
  const indexed = summaries.filter((s) => s.status === 'indexed' || s.status === 'cached');
  const totalEntries = indexed.reduce((a, s) => a + s.entries, 0);
  const uniqueBarcodes = new Set(loadFreshIndexes().flatMap((i) => i.entries.map((e) => e.barcode))).size;

  console.log(`\n${'='.repeat(70)}\n📊 خلاصهٔ crawl\n${'='.repeat(70)}`);
  console.log(`   دامنهٔ ایندکس‌شده: ${indexed.length}/${domains.length}`);
  console.log(`   بدون endpoint فهرست (fallback per-barcode): ${summaries.filter((s) => s.status === 'unsupported').length}`);
  console.log(`   خطا: ${summaries.filter((s) => s.status === 'error').length}`);
  console.log(`   ردیف ایندکس: ${totalEntries} · بارکد یکتا: ${uniqueBarcodes}`);
  console.log(`   دامنه‌هایی که به سقف صفحه خوردند: ${summaries.filter((s) => s.truncated).map((s) => s.domain).join(', ') || '—'}`);
  console.log(`   زمان: ${elapsedMin.toFixed(1)} دقیقه\n`);

  writeReport({ mode: 'crawl', elapsedMinutes: Number(elapsedMin.toFixed(2)), domains: summaries, totalEntries, uniqueBarcodes });
}

// ---------------------------------------------------------------------------
// حالت match — هیچ درخواست شبکه‌ای
// ---------------------------------------------------------------------------
type GapRow = { barcode: string };

/** همان تعریف شکاف `discover-source-domains.ts` — بارکد ۱۲/۱۳ رقمی معتبر، بدون تصویر تأییدشده و بدون کاندیدای pending. */
async function selectGapBarcodes(): Promise<GapRow[]> {
  return prisma.$queryRaw<GapRow[]>`
    SELECT DISTINCT sp.barcode
    FROM sync_statuses ss
    JOIN store_products sp ON sp.id = ss."storeProductId"
    WHERE ss.status != 'not_in_wc'
      AND sp.barcode ~ '^[1-9][0-9]{11,12}$'
      AND NOT EXISTS (SELECT 1 FROM images i WHERE i.barcode = sp.barcode AND i.verified = true AND i."isDuplicate" = false)
      AND NOT EXISTS (SELECT 1 FROM image_candidates gc WHERE gc.barcode = sp.barcode AND gc.status = 'pending')
  `;
}

/** همهٔ محصولات زندهٔ فروشگاه با بارکد معتبر — تطبیق محلی است، پس گسترده‌تر از شکاف هم ارزان است. */
async function selectAllLiveBarcodes(): Promise<GapRow[]> {
  return prisma.$queryRaw<GapRow[]>`
    SELECT DISTINCT sp.barcode
    FROM sync_statuses ss
    JOIN store_products sp ON sp.id = ss."storeProductId"
    WHERE ss.status != 'not_in_wc'
      AND sp.barcode ~ '^[1-9][0-9]{11,12}$'
      AND NOT EXISTS (SELECT 1 FROM images i WHERE i.barcode = sp.barcode AND i.verified = true AND i."isDuplicate" = false)
  `;
}

async function runMatch(all: boolean, dryRun: boolean): Promise<void> {
  const indexes = loadFreshIndexes();
  if (!indexes.length) {
    console.error('   ✗ هیچ ایندکس تازه‌ای روی دیسک نیست. اول `--crawl` را اجرا کن.');
    return;
  }
  const merged = mergeIndexes(indexes);

  const targets = all ? await selectAllLiveBarcodes() : await selectGapBarcodes();
  console.log(`\n${'='.repeat(70)}\n🎯 تطبیق محلی — بدون هیچ درخواست شبکه‌ای\n${'='.repeat(70)}`);
  console.log(`   ایندکس: ${indexes.length} دامنه · ${merged.size} بارکد یکتا`);
  console.log(`   هدف: ${targets.length} بارکد (${all ? 'همهٔ محصولات بدون تصویر' : 'شکاف'})${dryRun ? ' · dry-run' : ''}\n`);

  const started = Date.now();
  const byDomain: Record<string, number> = {};
  let matched = 0;
  let candidatesWritten = 0;

  for (const { barcode } of targets) {
    const hit = lookupBarcode(merged, barcode);
    if (!hit) continue;
    matched++;
    byDomain[hit.domain] = (byDomain[hit.domain] ?? 0) + 1;
    if (dryRun) continue;

    const already = await prisma.imageCandidate.findFirst({ where: { barcode, sourceType: SOURCE_TYPE } });
    if (already) continue;
    await prisma.imageCandidate.createMany({
      data: hit.results.map((r, i) => ({ barcode, rank: i + 1, sourceType: SOURCE_TYPE, url: r.url, status: 'pending', selectable: true })),
    });
    candidatesWritten += hit.results.length;

    await prisma.sourceDomain
      .update({ where: { domain: hit.domain }, data: { hits: { increment: 1 }, lastProbedAt: new Date() } })
      .catch(() => {});
  }

  const elapsedMin = (Date.now() - started) / 60_000;
  console.log(`\n${'='.repeat(70)}\n📊 خلاصهٔ تطبیق\n${'='.repeat(70)}`);
  console.log(`   بارکدهایی که تصویر گرفتند: ${matched}/${targets.length} (${((matched / Math.max(targets.length, 1)) * 100).toFixed(1)}%)`);
  console.log(`   کاندیدای نوشته‌شده: ${candidatesWritten}${dryRun ? ' (dry-run — چیزی نوشته نشد)' : ''}`);
  console.log(`   زمان: ${elapsedMin.toFixed(2)} دقیقه`);
  console.log(`   به تفکیک دامنه: ${JSON.stringify(byDomain)}\n`);

  writeReport({
    mode: all ? 'match-all' : 'match-gap',
    dryRun,
    elapsedMinutes: Number(elapsedMin.toFixed(2)),
    indexedDomains: indexes.length,
    indexedBarcodes: merged.size,
    targets: targets.length,
    matched,
    candidatesWritten,
    byDomain,
  });
}

function writeReport(report: Record<string, unknown>): void {
  mkdirSync(dirname(REPORT_FILE), { recursive: true });
  writeFileSync(REPORT_FILE, JSON.stringify({ generatedAt: new Date().toISOString(), ...report }, null, 2));
  console.log(`   گزارش کامل: ${REPORT_FILE}\n`);
}

async function main(): Promise<void> {
  const args = process.argv.slice(2);
  if (args.includes('--crawl')) await runCrawl(args.includes('--force'));
  else if (args.includes('--match')) await runMatch(args.includes('--all'), args.includes('--dry-run'));
  else {
    console.error('استفاده:\n  --crawl [--force]\n  --match [--all] [--dry-run]');
    process.exitCode = 1;
  }
  await prisma.$disconnect();
}

main().catch(async (e) => {
  console.error(e);
  await prisma.$disconnect().catch(() => {});
  process.exit(1);
});
