/**
 * اعتبارسنجی خودکار دامنه‌ها از روی توافق نام محصول — و **پیشنهاد** ارتقا.
 *
 * چرا: ارتقای دامنه به `trusted` تا امروز فقط با ~۲۰ بازبینی دستی ممکن بود.
 * با ۵۰۰ دامنهٔ آینده یعنی ۱۰٬۰۰۰ کلیک انسانی. ولی سؤال واقعی per-domain
 * یکی است — «آیا `sku` این فروشگاه EAN است یا کد داخلی؟» — و همان با
 * مقایسهٔ نام محصول فروشگاه با نام خودمان جواب می‌گیرد.
 *
 * ⛔ این اسکریپت **هیچ دامنه‌ای را ارتقا نمی‌دهد.** فقط می‌سنجد و فهرست
 * پیشنهادی چاپ می‌کند. ارتقا تصمیم انسان است.
 *
 * کالیبراسیون: هر اجرا اول توزیع امتیاز دو دامنهٔ `trusted` شناخته‌شده را
 * چاپ می‌کند (مبنای تاریخی واقعی: نرخ تأیید ۹۹.۲٪ روی ۸۶۷ نمونه) تا آستانه
 * در برابر داده قابل بازبینی بماند، نه یک عدد جادویی.
 *
 * اجرا:
 *   docker exec atlas-kalapix-worker-dev bash -lc \
 *     "cd services/kalapix-worker && npx tsx scripts/validate-source-domains.ts"
 *   ... --sample=200   حداکثر جفت نام به‌ازای هر دامنه
 */

import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';
import { prisma } from '../src/prisma';
import { loadFreshIndexes } from '../src/fetchers/catalog-index';
import { similarityScore } from '../src/ingest/filename-barcode';
import {
  MIN_COMPARABLE_PAIRS,
  NAME_MATCH_THRESHOLD,
  PROMOTE_AGREE_RATE,
  REJECT_AGREE_RATE,
  validateDomainNames,
  type NamePair,
} from '../src/fetchers/domain-validation-core';

const REPORT_FILE = process.env['VALIDATION_REPORT_FILE'] ?? '/tmp/kalapix-domain-validation-report.json';

/** نام محصول ما به‌ازای بارکد — یک کوئری، نه یکی به‌ازای هر بارکد. */
async function loadOurNames(barcodes: string[]): Promise<Map<string, string>> {
  const rows = await prisma.$queryRaw<{ barcode: string; name: string }[]>`
    SELECT DISTINCT ON (barcode) barcode, name
    FROM store_products
    WHERE barcode = ANY(${barcodes})
      AND name <> ''
    ORDER BY barcode, id ASC
  `;
  return new Map(rows.map((r) => [r.barcode, r.name]));
}

function percentiles(scores: number[]): string {
  if (!scores.length) return '—';
  const s = [...scores].sort((a, b) => a - b);
  const at = (q: number): string => (s[Math.min(s.length - 1, Math.floor(q * s.length))] ?? 0).toFixed(2);
  return `p10=${at(0.1)} p25=${at(0.25)} p50=${at(0.5)} p75=${at(0.75)} p90=${at(0.9)}`;
}

async function main(): Promise<void> {
  const sampleArg = process.argv.find((a) => a.startsWith('--sample='))?.split('=')[1];
  const sampleSize = sampleArg ? Number(sampleArg) : 200;

  const indexes = loadFreshIndexes();
  if (!indexes.length) {
    console.error('   ✗ هیچ ایندکس تازه‌ای نیست. اول `build-catalog-index.ts --crawl` را اجرا کن.');
    await prisma.$disconnect();
    return;
  }

  const emptyIndexes = indexes.filter((idx) => idx.entries.length === 0);
  const staleIndexes = indexes.filter((idx) => idx.entries.length > 0 && !idx.entries.some((e) => e.name));
  console.log(`\n${'='.repeat(70)}\n🔬 اعتبارسنجی دامنه از روی توافق نام محصول\n${'='.repeat(70)}\n`);
  console.log(`   ایندکس روی دیسک: ${indexes.length} دامنه`);
  if (emptyIndexes.length) {
    console.log(`   ❌ ${emptyIndexes.length} دامنه هیچ \`sku\` ی به شکل بارکد ندارند — جواب قطعی است، نه دادهٔ ناکافی: ${emptyIndexes.map((i) => i.domain).join(', ')}`);
  }
  if (staleIndexes.length) {
    console.log(`   ⚠️ ${staleIndexes.length} ایندکس قبل از افزودن فیلد نام ساخته شده — برای آن‌ها crawl دوباره لازم است (--force).`);
  }
  console.log(`   آستانهٔ تطبیق نام: ${NAME_MATCH_THRESHOLD} · حداقل جفت: ${MIN_COMPARABLE_PAIRS} · نرخ ارتقا: ${PROMOTE_AGREE_RATE} · نرخ رد: ${REJECT_AGREE_RATE}\n`);

  const registry = await prisma.sourceDomain.findMany({ select: { domain: true, trustTier: true, approved: true, rejected: true } });
  const tierOf = new Map(registry.map((r) => [r.domain, r.trustTier]));

  const results = [];
  const calibration: { domain: string; scores: number[] }[] = [];

  for (const idx of indexes) {
    const entries = idx.entries.filter((e) => e.name).slice(0, sampleSize * 4);
    const ourNames = await loadOurNames(entries.map((e) => e.barcode));

    const pairs: NamePair[] = [];
    for (const e of entries) {
      const ourName = ourNames.get(e.barcode);
      if (!ourName) continue;
      pairs.push({ barcode: e.barcode, shopName: e.name, ourName });
      if (pairs.length >= sampleSize) break;
    }

    const validation = validateDomainNames(idx.domain, pairs, { indexedBarcodes: idx.entries.length });
    const tier = tierOf.get(idx.domain) ?? 'unknown';
    results.push({ ...validation, currentTier: tier, overlapPairs: pairs.length });

    if (tier === 'trusted') {
      calibration.push({ domain: idx.domain, scores: pairs.map((p) => similarityScore(p.shopName, p.ourName)) });
    }
  }

  // ---- کالیبراسیون: دو دامنه‌ای که می‌دانیم درست‌اند -----------------------
  console.log(`${'─'.repeat(70)}\n📏 کالیبراسیون روی دامنه‌های trusted شناخته‌شده\n${'─'.repeat(70)}`);
  if (!calibration.length) {
    console.log('   ⚠️ هیچ دامنهٔ trusted ی در ایندکس نیست — آستانه قابل کالیبره‌کردن نیست.');
  }
  for (const c of calibration) {
    const pass = c.scores.filter((s) => s >= NAME_MATCH_THRESHOLD).length;
    console.log(`   ${c.domain}: n=${c.scores.length} ${percentiles(c.scores)} · عبور از آستانه: ${pass}/${c.scores.length} (${((pass / Math.max(c.scores.length, 1)) * 100).toFixed(1)}%)`);
  }

  // ---- توصیه‌ها -----------------------------------------------------------
  const order = { promote: 0, review: 1, reject: 2, no_barcode_skus: 3, insufficient_data: 4 } as const;
  results.sort((a, b) => order[a.recommendation] - order[b.recommendation] || b.agreeRate - a.agreeRate);

  console.log(`\n${'─'.repeat(70)}\n📋 توصیه به تفکیک دامنه (پیشنهاد است، نه ارتقا)\n${'─'.repeat(70)}`);
  for (const r of results) {
    const mark = r.recommendation === 'promote' ? '✅' : r.recommendation === 'reject' || r.recommendation === 'no_barcode_skus' ? '❌' : r.recommendation === 'review' ? '🟡' : '·';
    console.log(
      `   ${mark} ${r.domain.padEnd(28)} tier=${String(r.currentTier).padEnd(9)} n=${String(r.compared).padStart(3)} ` +
        `توافق=${(r.agreeRate * 100).toFixed(0).padStart(3)}% میانه=${r.medianScore.toFixed(2)} ⇒ ${r.recommendation}`,
    );
  }

  const promote = results.filter((r) => r.recommendation === 'promote' && r.currentTier === 'probation');
  console.log(`\n${'='.repeat(70)}\n📊 خلاصه\n${'='.repeat(70)}`);
  console.log(`   ارزیابی‌شده: ${results.length} دامنه`);
  console.log(`   ✅ پیشنهاد ارتقا (الان probation): ${promote.length} — ${promote.map((r) => r.domain).join(', ') || '—'}`);
  console.log(`   🟡 نیاز به بازبینی انسانی: ${results.filter((r) => r.recommendation === 'review').length}`);
  console.log(`   ❌ پیشنهاد رد (sku احتمالاً EAN نیست): ${results.filter((r) => r.recommendation === 'reject').length}`);
  console.log(`   ❌ بدون هیچ sku ی به شکل بارکد (پروبشان بی‌فایده است): ${results.filter((r) => r.recommendation === 'no_barcode_skus').length}`);
  console.log(`   · دادهٔ ناکافی: ${results.filter((r) => r.recommendation === 'insufficient_data').length}`);
  console.log('\n   ⛔ هیچ دامنه‌ای ارتقا داده نشد — این فهرست فقط پیشنهاد است.\n');

  mkdirSync(dirname(REPORT_FILE), { recursive: true });
  writeFileSync(
    REPORT_FILE,
    JSON.stringify(
      {
        generatedAt: new Date().toISOString(),
        thresholds: { nameMatch: NAME_MATCH_THRESHOLD, minPairs: MIN_COMPARABLE_PAIRS, promoteRate: PROMOTE_AGREE_RATE, rejectRate: REJECT_AGREE_RATE },
        calibration: calibration.map((c) => ({ domain: c.domain, n: c.scores.length, passRate: c.scores.filter((s) => s >= NAME_MATCH_THRESHOLD).length / Math.max(c.scores.length, 1) })),
        results,
      },
      null,
      2,
    ),
  );
  console.log(`   گزارش کامل: ${REPORT_FILE}\n`);

  await prisma.$disconnect();
}

main().catch(async (e) => {
  console.error(e);
  await prisma.$disconnect().catch(() => {});
  process.exit(1);
});
