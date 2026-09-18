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
 *   ۱. اول دامنه‌های شناخته‌شدهٔ غیر-blocked را مستقیم پروب می‌کند — بدون جست‌وجو.
 *   ۲. اگر hit نبود و موتور جست‌وجو فعال باشد، بارکد را جست‌وجو می‌کند (فقط
 *      دامنهٔ نتایج، نه تصویر)، دامنه‌های جدید را در `source_domains`
 *      (probation) ثبت و پروب می‌کند.
 *
 * ⚙️ موتور جست‌وجو — `DISCOVERY_SEARCH_ENGINE` (پیش‌فرض `bertina`):
 *   - `bertina` — `searchBertinaForDomains`، موتور فعلی طبق
 *     docs/kalapix/DECISION_GOOGLE_SEARCH.md (یک fetch ساده، بدون Playwright).
 *   - `none`    — فقط پروب مستقیم دامنه‌های شناخته‌شده، هیچ جست‌وجویی.
 *   - `google`  — ⛔ **غیرفعال، فقط برای برگرداندن دستی**. حذف نشده
 *     (AGENT_TEMPLATE قانون ۲): گوگل از IP سرور dev بلافاصله CAPTCHA می‌دهد.
 *     در آن حالت `searchGoogleForDomains` خودش صفحهٔ زندهٔ Playwright را روی
 *     سرور محلی موقت (پورت ۳۹۱۳) به داشبورد نشان می‌دهد تا اپراتور حل کند —
 *     وضعیت pause در `processing_state` (کلید `kalapix_discovery_google_pause`).
 *     **CAPTCHA هرگز خودکار حل نمی‌شود.**
 *
 * 🧰 حالت bootstrap — `--domains-file=<path>`:
 *   یک فهرست دامنه (یکی در هر خط) را می‌گیرد، نویز غیرفروشگاهی را با همان
 *   فیلتر `discovery-core` می‌اندازد، هرکدام را طبقه‌بندی می‌کند
 *   (woocommerce / shopify / not_wordpress / unknown) و در `source_domains`
 *   با `trustTier='probation'` ثبت می‌کند. هیچ بارکدی پردازش نمی‌شود.
 *   این مسیر «فهرست انبوه دامنه» است — بدون هیچ موتور جست‌وجویی.
 *
 * resumable: پیشرفت در یک فایل JSON کنار همین اسکریپت ذخیره می‌شود (قابل
 * override با DISCOVERY_PROGRESS_FILE، پیش‌فرض در /tmp). اجرای دوباره
 * بارکدهای already-attempted را رد می‌کند.
 *
 * اجرا (داخل کانتینر dev، چون `../src/prisma` به KALAPIX_DATABASE_URL نیاز دارد):
 *   docker exec atlas-kalapix-worker-dev bash -lc \
 *     "cd services/kalapix-worker && pnpm discover:source-domains -- --limit=100"
 *   docker exec atlas-kalapix-worker-dev bash -lc \
 *     "cd services/kalapix-worker && pnpm discover:source-domains -- --domains-file=/tmp/domains.txt"
 */

import { writeFileSync, readFileSync, existsSync, mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import { RateLimiter, closeBrowser } from '@atlas/scraper';
import { prisma } from '../src/prisma';
import { isValidImg, type ImageResult } from '../src/fetchers/iranian-core';
import { BertinaBlockedError, BertinaBudgetExhaustedError, searchBertinaForDomains, searchGoogleForDomains } from '../src/fetchers/discovery';
import { extractDomainsFromResultHrefs } from '../src/fetchers/discovery-core';
import { nextTrustTier, type TrustTier } from '../src/fetchers/source-domain-trust';
import { probeShopifyStore } from '../src/fetchers/shopify';

const DEFAULT_LIMIT = 100;
const GOOGLE_DELAY_MS = 5000;
const MAX_NEW_DOMAINS_PER_BARCODE = 5;
const SOURCE_TYPE = 'domain_discovery';
const UA = 'Mozilla/5.0 (X11; Linux x86_64; rv:130.0) Gecko/20100101 Firefox/130.0';
const WC_FETCH_TIMEOUT_MS = 12_000;
/** چند دامنهٔ متفاوت هم‌زمان پروب شوند در حالت bootstrap. هر دامنه سهم خودش را از `wcLimiter` دارد، پس این موازی‌سازی روی هیچ میزبانی فشار اضافه نمی‌آورد. */
const BOOTSTRAP_CONCURRENCY = Number(process.env['DISCOVERY_BOOTSTRAP_CONCURRENCY'] ?? 6);
/** چند دامنهٔ متفاوت هم‌زمان برای یک بارکد پروب شوند. */
const PROBE_CONCURRENCY = Number(process.env['DISCOVERY_PROBE_CONCURRENCY'] ?? 8);

/**
 * سقف سخت درخواست جست‌وجو در یک اجرا — مستقل از بودجهٔ روزانهٔ دیتابیس که در
 * `discovery.ts` اعمال می‌شود. با `--max-searches=` قابل تغییر.
 */
const DEFAULT_MAX_SEARCHES = 150;
/**
 * قاعدهٔ توقف اشباع: هدف ساختن **فهرست دامنه** است، نه جست‌وجو به‌ازای هر
 * بارکد. اندازه‌گیری ۱۴۰۵/۰۶/۲۷ نشان داد ۲۰ بارکد ۱۲۱ دامنه می‌دهد — یعنی
 * فهرست خیلی زود اشباع می‌شود. اگر در پنجرهٔ آخر جست‌وجوها بازدهٔ نهایی از
 * این آستانه پایین‌تر آمد، جست‌وجو خاموش می‌شود و بقیهٔ بارکدها فقط با پروب
 * مستقیم Store API/Shopify پیش می‌روند.
 */
const SATURATION_WINDOW = Number(process.env['DISCOVERY_SATURATION_WINDOW'] ?? 20);
const SATURATION_MIN_NEW_DOMAINS = Number(process.env['DISCOVERY_SATURATION_MIN_NEW'] ?? 2);

/** `bertina` (پیش‌فرض) | `none` | `google` (غیرفعال — فقط برگرداندن دستی). */
type SearchEngine = 'bertina' | 'google' | 'none';
const SEARCH_ENGINE = (process.env['DISCOVERY_SEARCH_ENGINE'] ?? 'bertina') as SearchEngine;

const PROGRESS_FILE = process.env['DISCOVERY_PROGRESS_FILE'] ?? '/tmp/kalapix-discovery-progress.json';
const REPORT_FILE = process.env['DISCOVERY_REPORT_FILE'] ?? '/tmp/kalapix-discovery-report.json';

const wcLimiter = new RateLimiter(1500);
const googleLimiter = new RateLimiter(GOOGLE_DELAY_MS);

// ---------------------------------------------------------------------------
// گام صفر — انتخاب نمونه: بارکد زندهٔ بدون تصویر تأییدشده و بدون کاندیدای
// pending. همان تعریف PILOT_ORIGIN_AGNOSTIC_REPORT.md، ولی فیلتر بارکد
// عوض شده:
//
//   `sp.barcode ~ '^[1-9][0-9]{11,12}$'`   (۱۲ یا ۱۳ رقم، شروع غیرصفر)
//
// به‌جای `LENGTH(barcode) >= 8` قبلی — **این فیلتر اجباری است**: بدون آن نمونه
// با بارکدهای همه‌صفر (`0000000000`) و کدهای داخلی کوتاه آلوده می‌شود. اندازهٔ
// شکاف با این فیلتر روی dev (۱۴۰۵/۰۶/۲۷): **۱٬۶۰۱** بارکد = ۸۷۶ ایرانی
// (پیشوند ۶۲۶) + ۷۲۵ خارجی. عدد قدیمی‌تر ۲٬۲۱۹ از تعریف گسترده‌تری می‌آمد
// (شامل بارکد زباله) و دیگر مبنا نیست.
// ---------------------------------------------------------------------------
type BarcodeOrigin = 'iranian' | 'foreign';
type GapRow = { barcode: string; name: string; origin: BarcodeOrigin };

/** `626` پیشوند GS1 ایران است — تنها تفکیک‌کنندهٔ ایرانی/خارجی که روی خود بارکد داریم. */
async function selectCoverageGap(): Promise<GapRow[]> {
  const rows = await prisma.$queryRaw<{ barcode: string; name: string }[]>`
    SELECT DISTINCT ON (sp.barcode) sp.barcode, sp.name
    FROM sync_statuses ss
    JOIN store_products sp ON sp.id = ss."storeProductId"
    WHERE ss.status != 'not_in_wc'
      AND sp.barcode ~ '^[1-9][0-9]{11,12}$'
      AND NOT EXISTS (
        SELECT 1 FROM images i WHERE i.barcode = sp.barcode AND i.verified = true AND i."isDuplicate" = false
      )
      AND NOT EXISTS (
        SELECT 1 FROM image_candidates gc WHERE gc.barcode = sp.barcode AND gc.status = 'pending'
      )
    ORDER BY sp.barcode ASC
  `;
  return rows.map((r) => ({ ...r, origin: r.barcode.startsWith('626') ? ('iranian' as const) : ('foreign' as const) }));
}

function pickRandomSample<T>(rows: T[], n: number): T[] {
  const copy = [...rows];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j]!, copy[i]!];
  }
  return copy.slice(0, n);
}

/**
 * نمونهٔ متوازن: نیمی ایرانی، نیمی خارجی. اگر یک سمت کم بیاید، سمت دیگر
 * جایش را پر می‌کند تا اندازهٔ نمونه حفظ شود.
 */
function pickBalancedSample(gap: GapRow[], total: number): GapRow[] {
  const half = Math.floor(total / 2);
  const iranian = pickRandomSample(gap.filter((r) => r.origin === 'iranian'), half);
  const foreign = pickRandomSample(gap.filter((r) => r.origin === 'foreign'), total - half);
  const picked = [...iranian, ...foreign];
  if (picked.length >= total) return picked;

  const pickedSet = new Set(picked.map((r) => r.barcode));
  const filler = pickRandomSample(gap.filter((r) => !pickedSet.has(r.barcode)), total - picked.length);
  return [...picked, ...filler];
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

/**
 * دامنه‌هایی که ارزش پروب به‌ازای هر بارکد را دارند.
 *
 * `unknown` فقط وقتی وارد می‌شود که **هنوز پروب نشده** باشد: بعد از
 * bootstrap، یک `unknown` ی که `lastProbedAt` دارد یعنی قبلاً امتحان شده و نه
 * Store API ووکامرس داشته نه `/products.json` شاپیفای — یعنی هیچ مسیر
 * پروب‌پذیری ندارد و تکرارش به‌ازای هر بارکد فقط وقت و درخواست هدر می‌دهد.
 * (روی نمونهٔ ۱۰۶ دامنه‌ای، همین یک شرط بار هر بارکد را از ۷۹ دامنه به ۳۴
 * رساند.)
 */
async function loadKnownProbeableDomains(): Promise<KnownDomain[]> {
  const rows = await prisma.sourceDomain.findMany({
    where: {
      trustTier: { not: 'blocked' },
      OR: [{ platform: { in: ['woocommerce', 'shopify'] } }, { platform: 'unknown', lastProbedAt: null }],
    },
    select: { domain: true, platform: true, trustTier: true, hits: true },
  });
  return rows.sort((a, b) => {
    if (a.trustTier !== b.trustTier) return a.trustTier === 'trusted' ? -1 : 1;
    return b.hits - a.hits;
  });
}

/**
 * ثبت/به‌روزرسانی یک دامنه در رجیستری.
 *
 * ⛔ قید ثابت: دامنهٔ جدید **همیشه** `probation` ثبت می‌شود و این تابع هرگز
 * خودش به `trusted` ارتقا نمی‌دهد. تنها مسیر تغییر رده، `nextTrustTier` است
 * که روی آمار واقعی `approved`/`rejected` (نتیجهٔ بازبینی دستی کاندیداها)
 * حساب می‌شود — یعنی رده خودش تدریجاً تکامل پیدا می‌کند، ولی فقط از روی
 * تأیید/رد انسانی، نه از روی صرفِ hit.
 *
 * ⚠️ شکاف شناخته‌شده: امروز هیچ مسیری در مخزن `approved`/`rejected` را
 * نمی‌نویسد (پنل بازبینی کاندیدا در `services/kalapix-api/src/candidates/`
 * هنوز به رجیستری وصل نشده). تا وقتی آن وصل نشود این محاسبه عملاً همیشه
 * `probation` را نگه می‌دارد — که دقیقاً رفتار امن است.
 */
async function registerDiscoveredDomain(domain: string, platform: string, hit: boolean, notes: string): Promise<void> {
  const existing = await prisma.sourceDomain.findUnique({ where: { domain } });
  const now = new Date();
  const storeApiPlatform = platform === 'woocommerce' || platform === 'shopify';

  if (!existing) {
    await prisma.sourceDomain.create({
      data: { domain, platform, storeApiOk: storeApiPlatform, trustTier: 'probation', hits: hit ? 1 : 0, lastProbedAt: now, notes },
    });
    return;
  }

  const evolvedTier = nextTrustTier(existing.trustTier as TrustTier, { approved: existing.approved, rejected: existing.rejected });
  await prisma.sourceDomain.update({
    where: { domain },
    data: {
      // یک طبقه‌بندی قطعی (woo/shopify/not_wordpress) روی `unknown` می‌نشیند؛
      // ولی یک `unknown` تازه هرگز طبقه‌بندی قطعی قبلی را پاک نمی‌کند.
      platform: existing.platform === 'unknown' && platform !== 'unknown' ? platform : existing.platform,
      storeApiOk: existing.storeApiOk || storeApiPlatform,
      ...(hit ? { hits: { increment: 1 } } : {}),
      ...(evolvedTier !== existing.trustTier ? { trustTier: evolvedTier } : {}),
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
// موتور جست‌وجو — سوییچ‌پذیر، با شاخهٔ گوگل غیرفعال ولی دست‌نخورده
// ---------------------------------------------------------------------------
/**
 * دامنه‌های کاندیدای یک بارکد را از موتور فعال می‌گیرد.
 *
 * - `bertina` (پیش‌فرض): یک fetch ساده به `search.bertina.ir`. هیچ CAPTCHA و
 *   هیچ Playwright‌ای در این مسیر نیست؛ throttle داخل خود
 *   `searchBertinaForDomains` است.
 * - `none`: هیچ جست‌وجویی — فقط پروب مستقیم دامنه‌های شناخته‌شده.
 * - `google`: ⛔ غیرفعال. کد حذف نشده (AGENT_TEMPLATE قانون ۲) و با
 *   `DISCOVERY_SEARCH_ENGINE=google` برمی‌گردد. **CAPTCHA هرگز خودکار حل
 *   نمی‌شود** — آن مسیر منتظر اپراتور می‌ماند.
 */
async function searchForNewDomains(barcode: string): Promise<string[]> {
  if (SEARCH_ENGINE === 'none' || !searchEnabled) return [];

  try {
    if (SEARCH_ENGINE === 'google') {
      await googleLimiter.wait('google.com');
      return await searchGoogleForDomains(barcode, MAX_NEW_DOMAINS_PER_BARCODE);
    }
    searchesThisRun++;
    return await searchBertinaForDomains(barcode, MAX_NEW_DOMAINS_PER_BARCODE);
  } catch (e) {
    // ۴۰۳/۴۲۹ برتینا و اتمام بودجه هر دو «بس است» معنی می‌دهند — هیچ‌کدام
    // retry نمی‌شوند. اولی کل اجرا را می‌بندد (بلاک لبه)، دومی فقط جست‌وجو
    // را خاموش می‌کند و پروب مستقیم ادامه می‌یابد.
    if (e instanceof BertinaBlockedError) throw e;
    if (e instanceof BertinaBudgetExhaustedError) {
      console.warn(`   ⏹ ${e.message} — جست‌وجو خاموش شد، پروب مستقیم ادامه دارد.`);
      searchEnabled = false;
      return [];
    }
    console.error(`   ✗ ${barcode}: خطای جست‌وجو (${SEARCH_ENGINE}) — ${e instanceof Error ? e.message : String(e)}`);
    return [];
  }
}

/**
 * وضعیت زندهٔ جست‌وجو در این اجرا: سقف درخواست، اشباع و اتمام بودجه همگی
 * همین یک کلید را خاموش می‌کنند؛ پروب مستقیم هیچ‌وقت خاموش نمی‌شود.
 */
let searchEnabled = SEARCH_ENGINE !== 'none';
let searchesThisRun = 0;
let maxSearches = DEFAULT_MAX_SEARCHES;
/** بازدهٔ پنجرهٔ اخیر: برای هر جست‌وجو، تعداد دامنهٔ **جدید** آن. */
const recentYield: number[] = [];

function recordSearchYield(newDomains: number): void {
  recentYield.push(newDomains);
  if (recentYield.length > SATURATION_WINDOW) recentYield.shift();
}

/** فقط وقتی پنجره پر شده باشد قضاوت می‌کند — وگرنه شروع اجرا را زودرس می‌بندد. */
function isSaturated(): boolean {
  if (recentYield.length < SATURATION_WINDOW) return false;
  return recentYield.reduce((a, b) => a + b, 0) < SATURATION_MIN_NEW_DOMAINS;
}

// ---------------------------------------------------------------------------
// حالت bootstrap — ثبت یک فهرست آمادهٔ دامنه، بدون هیچ جست‌وجویی
// ---------------------------------------------------------------------------
/**
 * طبقه‌بندی سبک یک دامنه، بدون تطبیق بارکد: فقط می‌پرسد «این میزبان چه نوع
 * فروشگاهی است؟». عمداً از `probeShopifyStore` استفاده نمی‌کند چون آن تا ۴
 * صفحه × ۲۵۰ محصول را پیمایش می‌کند — برای طبقه‌بندی صرف، یک صفحه با
 * `limit=1` کافی است.
 */
async function classifyDomain(domain: string): Promise<{ platform: string; notes: string }> {
  await wcLimiter.wait(domain);
  const wcUrl = `https://${domain}/wp-json/wc/store/v1/products?per_page=1`;
  const wc = await fetchJson(wcUrl);
  if (wc.status === 200 && Array.isArray(wc.json)) {
    return { platform: 'woocommerce', notes: 'bootstrap: Store API ووکامرس پاسخ داد' };
  }

  await wcLimiter.wait(domain);
  const shopify = await fetchJson(`https://${domain}/products.json?limit=1`);
  if (shopify.status === 200 && Array.isArray((shopify.json as { products?: unknown } | null)?.products)) {
    return { platform: 'shopify', notes: 'bootstrap: /products.json شاپیفای پاسخ داد' };
  }

  if (wc.status === 404) return { platform: 'not_wordpress', notes: 'bootstrap: ۴۰۴ روی Store API ووکامرس' };
  return { platform: 'unknown', notes: `bootstrap: بدون Store API شناخته‌شده (wc=${wc.status}, shopify=${shopify.status})` };
}

async function fetchJson(url: string): Promise<{ status: number | string; json: unknown }> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), WC_FETCH_TIMEOUT_MS);
  try {
    const resp = await fetch(url, { headers: { 'User-Agent': UA, Accept: 'application/json' }, signal: controller.signal });
    if (resp.status !== 200) return { status: resp.status, json: null };
    return { status: 200, json: JSON.parse(await resp.text()) as unknown };
  } catch (e) {
    return { status: e instanceof Error && e.name === 'AbortError' ? 'timeout' : 'error', json: null };
  } finally {
    clearTimeout(timer);
  }
}

async function runBootstrap(filePath: string): Promise<void> {
  const raw = readFileSync(filePath, 'utf-8').split('\n').map((l) => l.trim()).filter(Boolean);
  // همان فیلتر نویز مسیر جست‌وجو — پس دامنه‌های نویزی هرگز به جدول نمی‌رسند.
  const domains = extractDomainsFromResultHrefs(raw.map((d) => (d.startsWith('http') ? d : `https://${d}/`)), raw.length);
  const dropped = raw.length - domains.length;

  console.log(`\n${'='.repeat(70)}\n🧰 bootstrap رجیستری دامنه — بدون موتور جست‌وجو\n${'='.repeat(70)}\n`);
  console.log(`   ورودی: ${raw.length} دامنه · بعد از فیلتر نویز: ${domains.length} (${dropped} حذف شد)\n`);

  const byPlatform: Record<string, number> = {};
  let index = 0;
  const worker = async (): Promise<void> => {
    for (;;) {
      const i = index++;
      if (i >= domains.length) return;
      const domain = domains[i]!;
      const { platform, notes } = await classifyDomain(domain);
      await registerDiscoveredDomain(domain, platform, false, notes);
      byPlatform[platform] = (byPlatform[platform] ?? 0) + 1;
      console.log(`   [${i + 1}/${domains.length}] ${domain}: ${platform}`);
    }
  };
  await Promise.all(Array.from({ length: Math.min(BOOTSTRAP_CONCURRENCY, domains.length) }, worker));

  console.log(`\n${'='.repeat(70)}\n📊 خلاصهٔ bootstrap\n${'='.repeat(70)}`);
  for (const [platform, count] of Object.entries(byPlatform).sort((a, b) => b[1] - a[1])) {
    console.log(`   ${platform}: ${count}`);
  }
  const total = await prisma.sourceDomain.count();
  console.log(`   کل ردیف‌های source_domains بعد از bootstrap: ${total}\n`);
}

// ---------------------------------------------------------------------------
// پیشرفت (resumable)
// ---------------------------------------------------------------------------
/** `search_discovery` = دامنهٔ تازه‌کشف‌شده از موتور جست‌وجوی فعال (برتینا). نام قدیمی `google_discovery` برای فایل‌های پیشرفت قدیمی هم پذیرفته می‌شود. */
type Origin = 'known_domain' | 'search_discovery' | 'google_discovery' | 'no_hit';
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
/**
 * دامنه‌های شناخته‌شده را **موازی** پروب می‌کند (دسته‌های `PROBE_CONCURRENCY`
 * تایی) و در اولین hit می‌ایستد. سریال‌بودن قبلی یعنی ۳۴ دامنه × ۱.۵ ثانیه
 * برای هر بارکد ⇒ نمونهٔ ۱۰۰تایی چند ساعت. هر دامنه سهم مستقل خودش را از
 * `wcLimiter`/limiter شاپیفای دارد، پس موازی‌سازی روی هیچ میزبانی فشار
 * بیشتری نمی‌گذارد — فقط میزبان‌های مختلف هم‌زمان می‌شوند.
 */
async function probeKnownDomainsForBarcode(
  barcode: string,
  knownDomains: KnownDomain[],
): Promise<{ domain: KnownDomain; matched: ImageResult[] } | null> {
  for (let i = 0; i < knownDomains.length; i += PROBE_CONCURRENCY) {
    const batch = knownDomains.slice(i, i + PROBE_CONCURRENCY);
    const results = await Promise.all(
      batch.map(async (d) => ({ domain: d, matched: await probeKnownDomain(d, barcode).catch(() => [] as ImageResult[]) })),
    );
    const hit = results.find((r) => r.matched.length > 0);
    if (hit) return hit;
  }
  return null;
}

async function processBarcode(row: GapRow, knownDomains: KnownDomain[]): Promise<ProgressEntry> {
  const known = await probeKnownDomainsForBarcode(row.barcode, knownDomains);
  if (known) {
    await registerDiscoveredDomain(known.domain.domain, known.domain.platform, true, 'hit مستقیم — بدون جست‌وجو');
    const written = await recordCandidate(row.barcode, known.domain.domain, known.matched);
    return { barcode: row.barcode, origin: 'known_domain', hitDomain: known.domain.domain, newDomainsFound: [], resultCount: written };
  }

  if (searchEnabled && searchesThisRun >= maxSearches) {
    console.warn(`   ⏹ سقف ${maxSearches} جست‌وجو در این اجرا پر شد — از این‌جا فقط پروب مستقیم.`);
    searchEnabled = false;
  }
  if (searchEnabled && isSaturated()) {
    console.warn(
      `   ⏹ اشباع: ${SATURATION_WINDOW} جست‌وجوی آخر کمتر از ${SATURATION_MIN_NEW_DOMAINS} دامنهٔ جدید داد — ` +
        'جست‌وجو خاموش شد، فهرست دامنه به‌اندازهٔ کافی کامل است. پروب مستقیم ادامه دارد.',
    );
    searchEnabled = false;
  }

  const searchRan = searchEnabled;
  const candidateDomains = await searchForNewDomains(row.barcode);

  const knownSet = new Set(knownDomains.map((d) => d.domain));
  const newDomains = candidateDomains.filter((d) => !knownSet.has(d));
  if (searchRan) recordSearchYield(newDomains.length);

  const newlyFound: string[] = [];
  for (const domain of newDomains) {
    const { platform, matched } = await probeNewDomain(domain, row.barcode);
    await registerDiscoveredDomain(domain, platform, matched.length > 0, `کشف از ${SEARCH_ENGINE} برای بارکد ${row.barcode}`);
    newlyFound.push(domain);
    if (matched.length) {
      const written = await recordCandidate(row.barcode, domain, matched);
      return { barcode: row.barcode, origin: 'search_discovery', hitDomain: domain, newDomainsFound: newlyFound, resultCount: written };
    }
  }

  return { barcode: row.barcode, origin: 'no_hit', hitDomain: null, newDomainsFound: newlyFound, resultCount: 0 };
}

async function main(): Promise<void> {
  const limitArg = process.argv.find((a) => a.startsWith('--limit='))?.split('=')[1];
  const limit = limitArg ? Number(limitArg) : DEFAULT_LIMIT;
  const domainsFile = process.argv.find((a) => a.startsWith('--domains-file='))?.split('=')[1];
  const maxSearchesArg = process.argv.find((a) => a.startsWith('--max-searches='))?.split('=')[1];
  if (maxSearchesArg) maxSearches = Number(maxSearchesArg);

  if (domainsFile) {
    await runBootstrap(domainsFile);
    await prisma.$disconnect();
    await closeBrowser();
    return;
  }

  console.log(`\n${'='.repeat(70)}\n🧭 حلقهٔ کشف دامنه — بارکدهای بدون تصویر\n${'='.repeat(70)}\n`);
  console.log(`   موتور جست‌وجو: ${SEARCH_ENGINE}${SEARCH_ENGINE === 'google' ? ' ⛔ (شاخهٔ غیرفعال — به‌صورت دستی روشن شده)' : ''}`);
  if (SEARCH_ENGINE !== 'none') console.log(`   سقف جست‌وجو در این اجرا: ${maxSearches} · قاعدهٔ اشباع: <${SATURATION_MIN_NEW_DOMAINS} دامنهٔ جدید در ${SATURATION_WINDOW} جست‌وجوی آخر`);

  const gap = await selectCoverageGap();
  const iranianGap = gap.filter((r) => r.origin === 'iranian').length;
  console.log(`   شکاف کل (بارکد ۱۲/۱۳ رقمی معتبر): ${gap.length} بارکد — ${iranianGap} ایرانی + ${gap.length - iranianGap} خارجی`);

  const sample = pickBalancedSample(gap, limit);
  const iranianSample = sample.filter((r) => r.origin === 'iranian').length;
  console.log(`   نمونهٔ این اجرا: ${sample.length} بارکد — ${iranianSample} ایرانی + ${sample.length - iranianSample} خارجی\n`);

  const progress = loadProgress();
  let done = 0;

  for (const row of sample) {
    if (progress.entries[row.barcode]) {
      done++;
      continue;
    }

    // هر بار دامنه‌های شناخته‌شده را تازه می‌خوانیم — یعنی hitهای همین اجرا
    // هم بلافاصله برای بارکدهای بعدی در دسترس‌اند (بدون گوگل).
    const knownDomains = await loadKnownProbeableDomains();
    let entry: ProgressEntry;
    try {
      entry = await processBarcode(row, knownDomains);
    } catch (e) {
      if (e instanceof BertinaBlockedError) {
        // ⛔ بلاک لبه — هیچ retry، هیچ بارکد بعدی. بارکد جاری عمداً در
        // فایل پیشرفت ثبت نمی‌شود تا اجرای بعدی دقیقاً از همین‌جا ادامه دهد.
        console.error(`\n   ⛔ ${e.message}`);
        console.error('   اجرا همین‌جا متوقف شد. پیشرفت ذخیره شد؛ اجرای بعدی از همین بارکد ادامه می‌دهد.');
        saveProgress(progress);
        break;
      }
      console.error(`   ✗ ${row.barcode}: خطای غیرمنتظره — ${e instanceof Error ? e.message : String(e)}`);
      entry = { barcode: row.barcode, origin: 'no_hit', hitDomain: null, newDomainsFound: [], resultCount: 0 };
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

  await writeReport(progress, sample, gap.length);
  await prisma.$disconnect();
  await closeBrowser();
}

async function writeReport(progress: Progress, sample: GapRow[], totalGap: number): Promise<void> {
  const originByBarcode = new Map(sample.map((r) => [r.barcode, r.origin]));
  const entries = sample.map((r) => progress.entries[r.barcode]).filter((e): e is ProgressEntry => Boolean(e));
  const withHit = entries.filter((e) => e.hitDomain !== null);
  const allNewDomains = new Set(entries.flatMap((e) => e.newDomainsFound));
  // «واقعاً تصویر گرفت» = دست‌کم یک ردیف image_candidates نوشته شد.
  const withImages = entries.filter((e) => e.resultCount > 0);
  const productiveDomains = countBy(withImages.map((e) => e.hitDomain ?? 'unknown'));

  const platformCounts = await prisma.sourceDomain.groupBy({ by: ['platform'], _count: { platform: true } });
  const tierCounts = await prisma.sourceDomain.groupBy({ by: ['trustTier'], _count: { trustTier: true } });

  const report = {
    generatedAt: new Date().toISOString(),
    searchEngine: SEARCH_ENGINE,
    totalGap,
    sampleSize: sample.length,
    sampleByOrigin: countBy(sample.map((r) => r.origin)),
    processed: entries.length,
    barcodesWithHit: withHit.length,
    barcodesWithImages: withImages.length,
    imagesWritten: entries.reduce((sum, e) => sum + e.resultCount, 0),
    hitRate: entries.length ? withHit.length / entries.length : 0,
    hitRateByOrigin: {
      iranian: rate(entries, originByBarcode, 'iranian'),
      foreign: rate(entries, originByBarcode, 'foreign'),
    },
    hitsBySource: {
      known_domain: entries.filter((e) => e.origin === 'known_domain').length,
      search_discovery: entries.filter((e) => e.origin === 'search_discovery' || e.origin === 'google_discovery').length,
    },
    newDomainsDiscovered: allNewDomains.size,
    newDomainList: [...allNewDomains],
    productiveDomains,
    registry: {
      byPlatform: Object.fromEntries(platformCounts.map((p) => [p.platform, p._count.platform])),
      byTrustTier: Object.fromEntries(tierCounts.map((t) => [t.trustTier, t._count.trustTier])),
    },
  };

  mkdirSync(dirname(REPORT_FILE), { recursive: true });
  writeFileSync(REPORT_FILE, JSON.stringify(report, null, 2));

  console.log(`\n${'='.repeat(70)}\n📊 خلاصه\n${'='.repeat(70)}`);
  console.log(`   پردازش‌شده: ${report.processed}/${report.sampleSize} (موتور: ${SEARCH_ENGINE})`);
  console.log(`   نرخ برخورد: ${report.barcodesWithHit}/${report.processed} (${(report.hitRate * 100).toFixed(1)}%)`);
  console.log(`   بارکدهایی که واقعاً تصویر گرفتند: ${report.barcodesWithImages} (${report.imagesWritten} کاندیدا)`);
  console.log(`   به تفکیک منبع: مستقیم=${report.hitsBySource.known_domain} · کشف جست‌وجو=${report.hitsBySource.search_discovery}`);
  console.log(`   دامنه‌های جدید کشف‌شده: ${report.newDomainsDiscovered}`);
  console.log(`   رجیستری — platform: ${JSON.stringify(report.registry.byPlatform)}`);
  console.log(`   رجیستری — trustTier: ${JSON.stringify(report.registry.byTrustTier)}`);
  console.log(`   دامنه‌های مولد: ${JSON.stringify(report.productiveDomains)}`);
  console.log(`   گزارش کامل: ${REPORT_FILE}\n`);
}

function countBy(values: string[]): Record<string, number> {
  const out: Record<string, number> = {};
  for (const v of values) out[v] = (out[v] ?? 0) + 1;
  return out;
}

function rate(entries: ProgressEntry[], originByBarcode: Map<string, BarcodeOrigin>, origin: BarcodeOrigin): string {
  const subset = entries.filter((e) => originByBarcode.get(e.barcode) === origin);
  const hits = subset.filter((e) => e.hitDomain !== null).length;
  return `${hits}/${subset.length}`;
}

main().catch(async (e) => {
  console.error(e);
  await closeBrowser().catch(() => {});
  process.exit(1);
});
