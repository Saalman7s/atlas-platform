/**
 * تحویل ۱ — حلقهٔ کشف دامنه (docs/kalapix/IMAGE_COVERAGE_STRATEGY.md §۳-۴).
 *
 * ⚠️ fetch زندهٔ خواندنی به گوگل و دامنه‌های شخص ثالث می‌زند — مجوزش صریحاً
 * گرفته شده (۱۴۰۵/۰۶/۲۷). **auto-approve عمداً خاموش است**: هر hit، صرف‌نظر
 * از trustTier دامنه، به‌صورت `image_candidates` با
 * `sourceType='domain_discovery', status='pending'` ثبت می‌شود — هیچ‌وقت
 * `images.verified=true` نمی‌نویسد. این اسکریپت فقط رجیستری `source_domains`
 * را می‌سازد/به‌روز می‌کند؛ ارتقای رده‌ی اعتماد (`nextTrustTier`) به رویداد
 * بازبینی دستی approved/rejected در پنل کاندیدا وابسته است که خارج از
 * محدودهٔ این اسکریپت است.
 *
 * برای هر بارکدِ بدون تصویر (طبق تعریف شکاف در PILOT_ORIGIN_AGNOSTIC_REPORT.md):
 *   ۱. اول دامنه‌های شناخته‌شدهٔ غیر-blocked را مستقیم پروب می‌کند — بدون گوگل.
 *   ۲. اگر hit نبود، بارکد را در گوگل جست‌وجو می‌کند (فقط دامنهٔ نتایج، نه تصویر)،
 *      دامنه‌های جدید را در `source_domains` (probation) ثبت و پروب می‌کند.
 *   ۳. روی CAPTCHA گوگل هرگز خودش حل نمی‌کند — pause می‌کند (نه stop): پرچم را
 *      در `processing_state` (کلید `kalapix_discovery_google_pause`) می‌نویسد
 *      و هر ۳۰ ثانیه poll می‌کند تا اپراتور از داشبورد کالاپیکس («حلقهٔ کشف
 *      دامنه» → «تأیید کردم») بعد از حل CAPTCHA در مرورگر خودش resume بزند؛
 *      همان کلید را `services/kalapix-api/src/discovery-status/` می‌خواند/می‌نویسد.
 *      بعد از resume دقیقاً همان بارکد دوباره امتحان می‌شود.
 *
 * resumable: پیشرفت در یک فایل JSON کنار همین اسکریپت ذخیره می‌شود (قابل
 * override با DISCOVERY_PROGRESS_FILE، پیش‌فرض در /tmp). اجرای دوباره
 * بارکدهای already-attempted را رد می‌کند.
 *
 * اجرا (داخل کانتینر dev، چون `../src/prisma` به KALAPIX_DATABASE_URL نیاز دارد):
 *   docker exec atlas-kalapix-worker-dev bash -lc \
 *     "cd services/kalapix-worker && pnpm discover:source-domains -- --limit=100"
 */

import { writeFileSync, readFileSync, existsSync, mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import { RateLimiter, closeBrowser, sleep } from '@atlas/scraper';
import { prisma } from '../src/prisma';
import { isValidImg, type ImageResult } from '../src/fetchers/iranian-core';
import { searchGoogleForDomains, GoogleCaptchaDetectedError } from '../src/fetchers/discovery';
import { probeShopifyStore } from '../src/fetchers/shopify';

const DEFAULT_LIMIT = 100;
const GOOGLE_DELAY_MS = 5000;
/** کلید مشترک با `services/kalapix-api/src/discovery-status/discovery-status.service.ts` — همان جدول `processing_state`. */
const PAUSE_STATE_KEY = 'kalapix_discovery_google_pause';
const PAUSE_POLL_INTERVAL_MS = 30_000;
const MAX_NEW_DOMAINS_PER_BARCODE = 5;
const SOURCE_TYPE = 'domain_discovery';
const UA = 'Mozilla/5.0 (X11; Linux x86_64; rv:130.0) Gecko/20100101 Firefox/130.0';
const WC_FETCH_TIMEOUT_MS = 12_000;

const PROGRESS_FILE = process.env['DISCOVERY_PROGRESS_FILE'] ?? '/tmp/kalapix-discovery-progress.json';
const REPORT_FILE = process.env['DISCOVERY_REPORT_FILE'] ?? '/tmp/kalapix-discovery-report.json';

const wcLimiter = new RateLimiter(1500);
const googleLimiter = new RateLimiter(GOOGLE_DELAY_MS);

// ---------------------------------------------------------------------------
// گام صفر — انتخاب نمونه: بارکد خارجی زنده‌ای که هیچ تصویر تأییدشده و هیچ
// کاندیدای pending ندارد. همان تعریف PILOT_ORIGIN_AGNOSTIC_REPORT.md، با دو
// فیلتر اضافه طبق دستور کار: بدون پیشوند ۶۲۶ (ایرانی) و LENGTH>=8 (رد کردن
// کدهای داخلی کوتاه — همان درسی که آن پایلوت گزارش کرد).
// ---------------------------------------------------------------------------
type GapRow = { barcode: string; name: string };

async function selectForeignCoverageGap(): Promise<GapRow[]> {
  return prisma.$queryRaw<GapRow[]>`
    SELECT DISTINCT ON (sp.barcode) sp.barcode, sp.name
    FROM sync_statuses ss
    JOIN store_products sp ON sp.id = ss."storeProductId"
    WHERE ss.status != 'not_in_wc'
      AND sp.barcode NOT LIKE '626%'
      AND LENGTH(sp.barcode) >= 8
      AND NOT EXISTS (
        SELECT 1 FROM images i WHERE i.barcode = sp.barcode AND i.verified = true AND i."isDuplicate" = false
      )
      AND NOT EXISTS (
        SELECT 1 FROM image_candidates gc WHERE gc.barcode = sp.barcode AND gc.status = 'pending'
      )
    ORDER BY sp.barcode ASC
  `;
}

function pickRandomSample<T>(rows: T[], n: number): T[] {
  const copy = [...rows];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j]!, copy[i]!];
  }
  return copy.slice(0, n);
}

// ---------------------------------------------------------------------------
// پروب WooCommerce Store API — محلی و خودکفا، عمداً import نشده از
// fetchers/iranian.ts (آن فایل الان در نشست موازی دیگری در حال ویرایش است؛
// این تابع فقط زیرمجموعهٔ سادهٔ منطق همان `searchWcStoreApi` است: یک GET،
// تطبیق دقیق sku==barcode).
// ---------------------------------------------------------------------------
async function probeWcStoreApi(domain: string, barcode: string): Promise<{ isWoo: boolean; matched: ImageResult[] }> {
  await wcLimiter.wait(domain);
  const url = new URL(`https://${domain}/wp-json/wc/store/v1/products`);
  url.searchParams.set('sku', barcode);
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), WC_FETCH_TIMEOUT_MS);
  try {
    const resp = await fetch(url.toString(), { headers: { 'User-Agent': UA, Accept: 'application/json' }, signal: controller.signal });
    if (resp.status === 404) return { isWoo: false, matched: [] };
    if (resp.status !== 200) return { isWoo: false, matched: [] };
    const text = await resp.text();
    const products = JSON.parse(text) as { sku?: unknown; permalink?: string; images?: { src?: string }[] }[];
    if (!Array.isArray(products)) return { isWoo: false, matched: [] };
    const matched: ImageResult[] = [];
    for (const p of products) {
      if (String(p.sku ?? '') !== String(barcode)) continue;
      const productUrl = p.permalink ?? `https://${domain}`;
      for (const img of p.images ?? []) {
        if (img.src && isValidImg(img.src)) matched.push({ url: img.src, productUrl, source: domain });
      }
    }
    return { isWoo: true, matched };
  } catch {
    return { isWoo: false, matched: [] };
  } finally {
    clearTimeout(timer);
  }
}

// ---------------------------------------------------------------------------
// رجیستری source_domains
// ---------------------------------------------------------------------------
type KnownDomain = { domain: string; platform: string; trustTier: string; hits: number };

async function loadKnownProbeableDomains(): Promise<KnownDomain[]> {
  const rows = await prisma.sourceDomain.findMany({
    where: { trustTier: { not: 'blocked' }, platform: { in: ['woocommerce', 'shopify', 'unknown'] } },
    select: { domain: true, platform: true, trustTier: true, hits: true },
  });
  return rows.sort((a, b) => {
    if (a.trustTier !== b.trustTier) return a.trustTier === 'trusted' ? -1 : 1;
    return b.hits - a.hits;
  });
}

async function registerDiscoveredDomain(domain: string, platform: string, hit: boolean, notes: string): Promise<void> {
  const existing = await prisma.sourceDomain.findUnique({ where: { domain } });
  const now = new Date();
  if (!existing) {
    await prisma.sourceDomain.create({
      data: { domain, platform, storeApiOk: platform === 'woocommerce' || platform === 'shopify', trustTier: 'probation', hits: hit ? 1 : 0, lastProbedAt: now, notes },
    });
    return;
  }
  await prisma.sourceDomain.update({
    where: { domain },
    data: {
      platform: existing.platform === 'unknown' ? platform : existing.platform,
      storeApiOk: existing.storeApiOk || platform === 'woocommerce' || platform === 'shopify',
      ...(hit ? { hits: { increment: 1 } } : {}),
      lastProbedAt: now,
      notes,
    },
  });
}

async function recordCandidate(barcode: string, domain: string, results: ImageResult[]): Promise<number> {
  if (!results.length) return 0;
  const alreadyRecorded = await prisma.imageCandidate.findFirst({ where: { barcode, sourceType: SOURCE_TYPE } });
  if (alreadyRecorded) return 0;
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

/** یک دامنهٔ شناخته‌شده را طبق platform‌اش پروب می‌کند. */
async function probeKnownDomain(d: KnownDomain, barcode: string): Promise<ImageResult[]> {
  if (d.platform === 'shopify') {
    const r = await probeShopifyStore(d.domain, barcode);
    return r.matched;
  }
  // 'woocommerce' یا 'unknown' — هر دو ارزش امتحان Store API را دارند.
  const wc = await probeWcStoreApi(d.domain, barcode);
  return wc.matched;
}

/** یک دامنهٔ تازه‌کشف‌شده را پروب می‌کند: اول WooCommerce، بعد Shopify. */
async function probeNewDomain(domain: string, barcode: string): Promise<{ platform: string; matched: ImageResult[] }> {
  const wc = await probeWcStoreApi(domain, barcode);
  if (wc.isWoo) return { platform: 'woocommerce', matched: wc.matched };

  const shopify = await probeShopifyStore(domain, barcode);
  if (shopify.isShopify) return { platform: 'shopify', matched: shopify.matched };

  return { platform: 'unknown', matched: [] };
}

// ---------------------------------------------------------------------------
// پیشرفت (resumable)
// ---------------------------------------------------------------------------
type Origin = 'known_domain' | 'google_discovery' | 'no_hit';
type ProgressEntry = { barcode: string; origin: Origin; hitDomain: string | null; newDomainsFound: string[]; resultCount: number };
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

// ---------------------------------------------------------------------------
// حلقهٔ اصلی
// ---------------------------------------------------------------------------
async function processBarcode(row: GapRow, knownDomains: KnownDomain[]): Promise<ProgressEntry> {
  for (const d of knownDomains) {
    const matched = await probeKnownDomain(d, row.barcode);
    if (matched.length) {
      await registerDiscoveredDomain(d.domain, d.platform, true, 'hit مستقیم — بدون گوگل');
      const written = await recordCandidate(row.barcode, d.domain, matched);
      return { barcode: row.barcode, origin: 'known_domain', hitDomain: d.domain, newDomainsFound: [], resultCount: written };
    }
  }

  await googleLimiter.wait('google.com');
  let candidateDomains: string[];
  try {
    candidateDomains = await searchGoogleForDomains(row.barcode, MAX_NEW_DOMAINS_PER_BARCODE);
  } catch (e) {
    if (e instanceof GoogleCaptchaDetectedError) throw e;
    console.error(`   ✗ ${row.barcode}: خطای جست‌وجوی گوگل — ${e instanceof Error ? e.message : String(e)}`);
    candidateDomains = [];
  }

  const knownSet = new Set(knownDomains.map((d) => d.domain));
  const newDomains = candidateDomains.filter((d) => !knownSet.has(d));

  const newlyFound: string[] = [];
  for (const domain of newDomains) {
    const { platform, matched } = await probeNewDomain(domain, row.barcode);
    await registerDiscoveredDomain(domain, platform, matched.length > 0, `کشف از گوگل برای بارکد ${row.barcode}`);
    newlyFound.push(domain);
    if (matched.length) {
      const written = await recordCandidate(row.barcode, domain, matched);
      return { barcode: row.barcode, origin: 'google_discovery', hitDomain: domain, newDomainsFound: newlyFound, resultCount: written };
    }
  }

  return { barcode: row.barcode, origin: 'no_hit', hitDomain: null, newDomainsFound: newlyFound, resultCount: 0 };
}

type PauseState = { paused: boolean; barcode: string | null; reason: string | null; pausedAt: string | null; resumedAt: string | null };

async function writePauseState(barcode: string, reason: string): Promise<void> {
  const value: PauseState = { paused: true, barcode, reason, pausedAt: new Date().toISOString(), resumedAt: null };
  await prisma.processingState.upsert({
    where: { key: PAUSE_STATE_KEY },
    create: { key: PAUSE_STATE_KEY, value: JSON.stringify(value) },
    update: { value: JSON.stringify(value) },
  });
}

async function isResumed(): Promise<boolean> {
  const row = await prisma.processingState.findUnique({ where: { key: PAUSE_STATE_KEY } });
  if (!row?.value) return true;
  try {
    return !(JSON.parse(row.value) as PauseState).paused;
  } catch {
    return true;
  }
}

/**
 * روی CAPTCHA گوگل، اجرا را متوقف نمی‌کند — pause می‌کند: پرچم را در
 * `processing_state` می‌نویسد (همان چیزی که داشبورد کالاپیکس می‌خواند/می‌نویسد)
 * و هر ۳۰ ثانیه چک می‌کند که آیا اپراتور از پنل «رفع CAPTCHA» زده. تا وقتی
 * paused=true است هیچ درخواست دیگری به گوگل نمی‌زند — فقط دیتابیس خودمان را
 * poll می‌کند. بعد از resume، بارکد فعلی دوباره امتحان می‌شود (نه از اول).
 */
async function pauseUntilResumed(barcode: string, reason: string): Promise<void> {
  await writePauseState(barcode, reason);
  console.error(
    `\n   ⏸️  متوقف (pause) شد روی بارکد ${barcode}.\n` +
      `   از داشبورد کالاپیکس (بخش «حلقهٔ کشف دامنه») برو CAPTCHA را در مرورگر خودت حل کن،\n` +
      `   بعد دکمهٔ «تأیید کردم» را بزن — همین‌جا منتظر می‌مانم و خودکار ادامه می‌دهم.\n   (${reason})\n`,
  );
  for (;;) {
    await sleep(PAUSE_POLL_INTERVAL_MS);
    if (await isResumed()) {
      console.log(`   ▶️  ادامه — بارکد ${barcode} دوباره امتحان می‌شود.\n`);
      return;
    }
  }
}

async function main(): Promise<void> {
  const limitArg = process.argv.find((a) => a.startsWith('--limit='))?.split('=')[1];
  const limit = limitArg ? Number(limitArg) : DEFAULT_LIMIT;

  console.log(`\n${'='.repeat(70)}\n🧭 حلقهٔ کشف دامنه — بارکدهای خارجی بدون تصویر\n${'='.repeat(70)}\n`);

  const gap = await selectForeignCoverageGap();
  console.log(`   شکاف خارجی کل (LENGTH>=8، بدون پیشوند ۶۲۶): ${gap.length} بارکد`);

  const sample = pickRandomSample(gap, limit);
  console.log(`   نمونهٔ این اجرا: ${sample.length} بارکد (تصادفی)\n`);

  const progress = loadProgress();
  let done = 0;
  let captchaPausedCount = 0;

  for (const row of sample) {
    if (progress.entries[row.barcode]) {
      done++;
      continue;
    }

    let entry: ProgressEntry | undefined;
    while (!entry) {
      // هر بار دامنه‌های شناخته‌شده را تازه می‌خوانیم — یعنی hitهای همین اجرا
      // هم بلافاصله برای بارکدهای بعدی در دسترس‌اند (بدون گوگل).
      const knownDomains = await loadKnownProbeableDomains();
      try {
        entry = await processBarcode(row, knownDomains);
      } catch (e) {
        if (e instanceof GoogleCaptchaDetectedError) {
          captchaPausedCount++;
          await pauseUntilResumed(row.barcode, e.message);
          continue; // بارکد فعلی را دوباره امتحان کن — از اول شروع نمی‌کنیم
        }
        console.error(`   ✗ ${row.barcode}: خطای غیرمنتظره — ${e instanceof Error ? e.message : String(e)}`);
        entry = { barcode: row.barcode, origin: 'no_hit', hitDomain: null, newDomainsFound: [], resultCount: 0 };
      }
    }

    progress.entries[row.barcode] = entry;
    saveProgress(progress);
    done++;

    const tag =
      entry.origin === 'no_hit'
        ? `بدون نتیجه (${entry.newDomainsFound.length} دامنهٔ جدید کشف/ثبت شد)`
        : `hit از ${entry.hitDomain} (${entry.origin === 'known_domain' ? 'مستقیم' : 'کشف گوگل'}, ${entry.resultCount} کاندیدا)`;
    console.log(`   [${done}/${sample.length}] ${row.barcode}: ${tag}`);
  }

  writeReport(progress, sample.map((r) => r.barcode), gap.length, captchaPausedCount);
  await prisma.$disconnect();
  await closeBrowser();
}

function writeReport(progress: Progress, targetBarcodes: string[], totalGap: number, captchaPausedCount: number): void {
  const entries = targetBarcodes.map((b) => progress.entries[b]).filter((e): e is ProgressEntry => Boolean(e));
  const withHit = entries.filter((e) => e.hitDomain !== null);
  const allNewDomains = new Set(entries.flatMap((e) => e.newDomainsFound));

  const report = {
    generatedAt: new Date().toISOString(),
    totalForeignGap: totalGap,
    sampleSize: targetBarcodes.length,
    processed: entries.length,
    captchaPausedCount,
    barcodesWithHit: withHit.length,
    hitRate: entries.length ? withHit.length / entries.length : 0,
    hitsByOrigin: {
      known_domain: entries.filter((e) => e.origin === 'known_domain').length,
      google_discovery: entries.filter((e) => e.origin === 'google_discovery').length,
    },
    newDomainsDiscovered: allNewDomains.size,
    newDomainList: [...allNewDomains],
  };

  mkdirSync(dirname(REPORT_FILE), { recursive: true });
  writeFileSync(REPORT_FILE, JSON.stringify(report, null, 2));

  console.log(`\n${'='.repeat(70)}\n📊 خلاصه\n${'='.repeat(70)}`);
  console.log(`   پردازش‌شده: ${report.processed}/${report.sampleSize}`);
  console.log(`   نرخ برخورد: ${report.barcodesWithHit}/${report.processed} (${(report.hitRate * 100).toFixed(1)}%)`);
  console.log(`   به تفکیک منبع: مستقیم=${report.hitsByOrigin.known_domain} · کشف گوگل=${report.hitsByOrigin.google_discovery}`);
  console.log(`   دامنه‌های جدید کشف‌شده: ${report.newDomainsDiscovered}`);
  if (report.captchaPausedCount > 0) console.log(`   تعداد pause روی CAPTCHA: ${report.captchaPausedCount}`);
  console.log(`   گزارش کامل: ${REPORT_FILE}\n`);
}

main().catch(async (e) => {
  console.error(e);
  await closeBrowser().catch(() => {});
  process.exit(1);
});
