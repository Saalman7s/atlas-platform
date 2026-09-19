/**
 * تبدیل کاندیداهای در انتظار به تصویر تأییدشده، برای دامنه‌هایی که رده‌ی
 * `trusted` دارند.
 *
 * چرا این وجود دارد: پوشش تصویر با **تأیید** بالا می‌رود، نه با تولید
 * کاندیدا. در ۱۴۰۵/۰۶/۲۹ صف ۳٬۸۲۰ کاندیدای در انتظار بود و نرخ تبدیلش صفر —
 * چون هیچ مسیری `approved`/`rejected` را نمی‌نوشت، پس هیچ دامنه‌ای از
 * `probation` بیرون نمی‌آمد و هیچ‌چیز auto-approve نمی‌شد.
 *
 * ⛔ دو قید سختی که این اسکریپت رعایت می‌کند:
 *
 *   ۱. **فقط دامنهٔ `trusted`.** `probation` هرگز auto-approve نمی‌شود. رده‌ی
 *      `trusted` فعلی (`wecobox.com`, `pardismarkets.ir`) مبنای تاریخی واقعی
 *      دارد: نرخ تأیید ۹۹.۲٪ روی ۸۶۷ نمونه در `product_sources`.
 *   ۲. **فقط منبع تطبیق‌دقیق‌بارکد.** اعتماد به دامنه به کاندیدایی که از
 *      جست‌وجوی تصویری آمده منتقل نمی‌شود — دلیل کامل در
 *      `src/fetchers/trusted-approval-core.ts`.
 *
 * همان دروازه‌های `autoApproveFromIranianSites`: ابعاد ۴۰۰–۳۰۰۰px، رد
 * `ambiguous` (یعنی `selectable=false`)، و فیلتر anti-duplicate روی URL
 * تکراری بین بارکدهای مختلف.
 *
 * اجرا:
 *   docker exec atlas-kalapix-worker-dev bash -lc \
 *     "cd services/kalapix-worker && npx tsx scripts/approve-trusted-candidates.ts --dry-run"
 *   ... --limit=20        فقط N بارکد اول
 *   ... (بدون فلگ)        اجرای واقعی
 */

import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';
import { prisma } from '../src/prisma';
import { passesDimensionGate, recordDomainReview, saveApprovedImage } from '../src/fetchers/approve-candidate';
import { isBarcodeExactSource, matchRegistryDomain } from '../src/fetchers/trusted-approval-core';
import { isDuplicateAcrossBarcodes, type SeenUrls } from '../src/fetchers/iranian-core';
import { downloadIranianImage } from '../src/fetchers/iranian';

const REPORT_FILE = process.env['APPROVE_REPORT_FILE'] ?? '/tmp/kalapix-approve-trusted-report.json';

type CandidateRow = { id: number; barcode: string; url: string; sourceType: string; rank: number; selectable: boolean };

async function loadTrustedDomains(): Promise<string[]> {
  const rows = await prisma.sourceDomain.findMany({ where: { trustTier: 'trusted' }, select: { domain: true } });
  return rows.map((r) => r.domain);
}

/**
 * کاندیداهای در انتظار برای بارکدهایی که هنوز هیچ تصویر تأییدشده‌ای ندارند.
 * فیلتر دامنه و منبع در حافظه انجام می‌شود (نه در SQL) تا همان منطق
 * تست‌شدهٔ `trusted-approval-core` مرجع باشد، نه یک LIKE موازی.
 */
async function loadPendingCandidates(): Promise<CandidateRow[]> {
  return prisma.$queryRaw<CandidateRow[]>`
    SELECT c.id, c.barcode, c.url, c."sourceType", c.rank, c.selectable
    FROM image_candidates c
    WHERE c.status = 'pending'
      AND c.url <> ''
      AND NOT EXISTS (
        SELECT 1 FROM images i WHERE i.barcode = c.barcode AND i.verified = true AND i."isDuplicate" = false
      )
    ORDER BY c.barcode ASC, c.rank ASC
  `;
}

type BarcodeOutcome = { barcode: string; domain: string; status: string; imageId?: number; reason?: string };

async function main(): Promise<void> {
  const dryRun = process.argv.includes('--dry-run');
  const limitArg = process.argv.find((a) => a.startsWith('--limit='))?.split('=')[1];
  const limit = limitArg ? Number(limitArg) : Infinity;

  const trustedDomains = await loadTrustedDomains();
  console.log(`\n${'='.repeat(70)}\n✅ تأیید خودکار از دامنه‌های trusted\n${'='.repeat(70)}\n`);
  if (!trustedDomains.length) {
    console.error('   ✗ هیچ دامنهٔ trusted ی در source_domains نیست — چیزی برای تأیید خودکار وجود ندارد.');
    await prisma.$disconnect();
    return;
  }
  console.log(`   دامنه‌های trusted: ${trustedDomains.join(', ')}`);

  const all = await loadPendingCandidates();
  // فقط کاندیدایی که هم روی دامنهٔ trusted است و هم منبعش تطبیق دقیق بارکد.
  const eligible = all
    .map((c) => ({ candidate: c, domain: matchRegistryDomain(c.url, trustedDomains) }))
    .filter((x): x is { candidate: CandidateRow; domain: string } => x.domain !== null && isBarcodeExactSource(x.candidate.sourceType));

  const byBarcode = new Map<string, { candidate: CandidateRow; domain: string }[]>();
  for (const item of eligible) {
    const list = byBarcode.get(item.candidate.barcode);
    if (list) list.push(item);
    else byBarcode.set(item.candidate.barcode, [item]);
  }

  const skippedNonExact = new Set(
    all.filter((c) => matchRegistryDomain(c.url, trustedDomains) !== null && !isBarcodeExactSource(c.sourceType)).map((c) => c.barcode),
  );

  console.log(`   کاندیدای pending (بارکد بدون تصویر تأییدشده): ${all.length}`);
  console.log(`   واجد شرایط (دامنهٔ trusted + منبع تطبیق‌دقیق): ${eligible.length} کاندیدا روی ${byBarcode.size} بارکد`);
  console.log(`   ⏭  کنار گذاشته‌شده چون منبعشان تطبیق دقیق بارکد نیست: ${skippedNonExact.size} بارکد`);
  console.log(`${dryRun ? '\n   🧪 dry-run — هیچ چیزی نوشته نمی‌شود\n' : ''}`);

  // در طول کل اجرا مشترک است تا یک بنر/placeholder که برای بارکد دیگری هم
  // برمی‌گردد، دفعهٔ دوم گرفته شود — همان رفتار autoApproveFromIranianSites.
  const seenUrls: SeenUrls = new Map();
  const outcomes: BarcodeOutcome[] = [];
  let approved = 0;
  let processed = 0;

  for (const [barcode, items] of byBarcode) {
    if (processed >= limit) break;
    processed++;

    let done = false;
    let lastReason = 'no_usable_candidate';
    let lastDomain = items[0]!.domain;

    for (const { candidate, domain } of items) {
      lastDomain = domain;
      if (!candidate.selectable) {
        lastReason = 'ambiguous_candidate';
        continue;
      }
      if (isDuplicateAcrossBarcodes(seenUrls, candidate.url, barcode)) {
        lastReason = 'duplicate_across_barcodes';
        continue;
      }
      if (dryRun) {
        approved++;
        outcomes.push({ barcode, domain, status: 'would_approve' });
        done = true;
        break;
      }

      const buffer = await downloadIranianImage(candidate.url);
      if (!buffer) {
        lastReason = 'download_failed';
        continue;
      }
      const { ok, width, height } = await passesDimensionGate(buffer);
      if (!ok) {
        lastReason = `bad_dimensions_${width}x${height}`;
        continue;
      }

      const imageId = await saveApprovedImage(barcode, candidate.url, buffer, domain);
      // حلقهٔ بازخورد: همین تأیید، آمار دامنه را جلو می‌برد و رده را بازحساب می‌کند.
      await recordDomainReview(domain, 'approved');
      approved++;
      outcomes.push({ barcode, domain, status: 'approved', imageId });
      console.log(`   [${processed}] ${barcode}: ✅ تأیید شد از ${domain} (${width}×${height}, image #${imageId})`);
      done = true;
      break;
    }

    if (!done) {
      // رد شدن هم یک سیگنال واقعی برای رده‌ی دامنه است — ولی فقط وقتی تصویر
      // واقعاً بد بود، نه وقتی دانلود شکست خورد یا تکراری تشخیص داده شد.
      if (!dryRun && lastReason.startsWith('bad_dimensions')) await recordDomainReview(lastDomain, 'rejected');
      outcomes.push({ barcode, domain: lastDomain, status: 'skipped', reason: lastReason });
      console.log(`   [${processed}] ${barcode}: ⏭  ${lastReason}`);
    }
  }

  const tiers = await prisma.sourceDomain.findMany({
    where: { domain: { in: trustedDomains } },
    select: { domain: true, trustTier: true, approved: true, rejected: true, hits: true },
  });

  console.log(`\n${'='.repeat(70)}\n📊 خلاصه\n${'='.repeat(70)}`);
  console.log(`   بارکد پردازش‌شده: ${processed}`);
  console.log(`   ${dryRun ? 'قابل تأیید' : 'تأییدشده'}: ${approved}`);
  console.log(`   رد/رها شده: ${processed - approved}`);
  for (const t of tiers) {
    console.log(`   ${t.domain}: tier=${t.trustTier} approved=${t.approved} rejected=${t.rejected} hits=${t.hits}`);
  }

  mkdirSync(dirname(REPORT_FILE), { recursive: true });
  writeFileSync(
    REPORT_FILE,
    JSON.stringify({ generatedAt: new Date().toISOString(), dryRun, trustedDomains, processed, approved, skippedNonExactBarcodes: skippedNonExact.size, tiers, outcomes }, null, 2),
  );
  console.log(`   گزارش کامل: ${REPORT_FILE}\n`);

  await prisma.$disconnect();
}

main().catch(async (e) => {
  console.error(e);
  await prisma.$disconnect().catch(() => {});
  process.exit(1);
});
