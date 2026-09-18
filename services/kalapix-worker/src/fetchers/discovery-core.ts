/**
 * Pure helpers for the domain-discovery loop (docs/kalapix/
 * IMAGE_COVERAGE_STRATEGY.md بخش‌های ۳-۴). No I/O — see discovery.ts for the
 * orchestration that calls these.
 *
 * موتور جست‌وجوی این حلقه از ۱۴۰۵/۰۶/۲۷ **برتینا** است، نه گوگل
 * (docs/kalapix/DECISION_GOOGLE_SEARCH.md). کمک‌تابع‌های مخصوص گوگل
 * (`resolveResultHostname` با شاخهٔ `/url?q=`، `looksLikeGoogleCaptcha`) عمداً
 * حذف نشده‌اند تا برگرداندن آن مسیر یک‌خطی باشد — فقط دیگر به‌صورت پیش‌فرض
 * صدا زده نمی‌شوند.
 */
import { parseBertinaWebUrls } from './bertina-core';

/**
 * دامنه‌هایی که به‌طور ساختاری هرگز فروشگاه ووکامرس/Shopify پروب‌پذیر نیستند
 * (شبکهٔ اجتماعی، ویدیو، دانشنامه، مارکت‌پلیس‌های بزرگ با API بسته). فیلتر
 * کردنشان همین ابتدا از ثبت صدها ردیف بی‌فایده در source_domains جلوگیری
 * می‌کند و هزینهٔ پروب را پایین نگه می‌دارد.
 */
export const NON_STOREFRONT_HOST_SUFFIXES = [
  'google.', 'youtube.com', 'youtu.be', 'facebook.com', 'instagram.com',
  'twitter.com', 'x.com', 'wikipedia.org', 'pinterest.', 'amazon.',
  'ebay.', 'aliexpress.com', 'alibaba.com', 'tiktok.com', 'linkedin.com',
  'reddit.com', 'apple.com', 'microsoft.com', 't.me', 'telegram.me',
  'webcache.googleusercontent.com', 'translate.google.com', 'goo.gl',
  'bing.com', 'yahoo.com',
  // نویز واقعی که در اندازه‌گیری زندهٔ برتینا (۱۴۰۵/۰۶/۲۷) دیده شد: خود موتور
  // جست‌وجو، ثبت‌شرکت‌ها، اپ بارکدخوان، مقایسه‌گرهای قیمت (صفحه‌شان فروشگاه
  // نیست و هرگز Store API ووکامرس/Shopify ندارد) و پلتفرم‌های ویدیو/وبلاگ.
  'bertina.ir', 'rasmio.com', 'barcodeapp.ir', 'torob.com', 'emalls.ir',
  'aparat.com', 'namasha.com', 'blogfa.com', 'virgool.io', 'wordpress.com',
  'medium.com',
  // بانک‌های بارکد و دایرکتوری‌های B2B — نتیجه‌شان همیشه بالاست ولی هیچ‌وقت
  // فروشگاه پروب‌پذیر نیست.
  'openfoodfacts.org', 'barcode-list.ru', 'barcodelookup.com', 'upcitemdb.com',
  'ean-search.org', 'merkandi.com', 'nedostavka.net',
  // پیام‌رسان‌ها (لینک کانال فروشگاه، نه خود فروشگاه).
  'ble.ir', 'rubika.ir', 'eitaa.com', 'whatsapp.com', 'wa.me',
  // حمل‌ونقل، نهاد دولتی/نظارتی و سرویس‌های بررسی کلاهبرداری — نویز خالص.
  'fedex.com', 'ups.com', 'dhl.', 'usps.com', 'chainabuse.com',
  'bolster.ai', '.gov', '.gov.',
];

/**
 * یک الگوی فهرست بالا را با یک hostname تطبیق می‌دهد. سه شکل الگو داریم:
 *
 * - `'.gov'` / `'.gov.'` — پسوند/برچسب TLD: `dfpi.ca.gov`, `x.gov.ir`
 * - `'google.'` / `'amazon.'` — همان برچسب با هر TLD: `google.de`, `support.google.com`
 * - `'youtube.com'` — دقیقاً همان دامنه یا زیردامنه‌اش: `m.youtube.com`
 *
 * ⚠️ قبلاً این تطبیق یک `includes` سادهٔ زیررشته‌ای بود و باگ واقعی داشت:
 * الگوی `'x.com'` دامنهٔ `wecobox.com` را می‌گرفت — یعنی یکی از دو دامنهٔ
 * `trusted` رجیستری بی‌صدا از نتایج کشف حذف می‌شد.
 */
function matchesHostPattern(host: string, pattern: string): boolean {
  const p = pattern.toLowerCase();
  if (p.startsWith('.')) {
    const bare = p.replace(/\.$/, '');
    return host.endsWith(bare) || host.includes(`${bare}.`);
  }
  if (p.endsWith('.')) {
    return host === p.slice(0, -1) || host.startsWith(p) || host.includes(`.${p}`);
  }
  return host === p || host.endsWith(`.${p}`);
}

export function isProbableStorefrontHost(hostname: string): boolean {
  const h = hostname.toLowerCase().replace(/\.$/, '');
  return !NON_STOREFRONT_HOST_SUFFIXES.some((pattern) => matchesHostPattern(h, pattern));
}

function normalizeHostname(hostname: string): string {
  return hostname.toLowerCase().replace(/^www\./, '');
}

/**
 * یک لینک نتیجهٔ جست‌وجو را به دامنهٔ مقصد تبدیل می‌کند — هم لینک مستقیم
 * (`https://target.com/...`، همان چیزی که برتینا می‌دهد) را می‌فهمد هم لینک
 * ریدایرکت قدیمی گوگل (`/url?q=https://target.com/...&...`). شاخهٔ گوگل
 * غیرفعال است ولی حذف نشده (AGENT_TEMPLATE قانون ۲).
 */
export function resolveResultHostname(href: string): string | null {
  try {
    if (href.startsWith('/url?')) {
      const q = new URL(href, 'https://www.google.com').searchParams.get('q');
      if (!q) return null;
      return normalizeHostname(new URL(q).hostname);
    }
    if (href.startsWith('http://') || href.startsWith('https://')) {
      return normalizeHostname(new URL(href).hostname);
    }
    return null;
  } catch {
    return null;
  }
}

/**
 * فهرست خام URL/hrefهای یک صفحهٔ نتایج جست‌وجو را به دامنه‌های یکتا و
 * پروب‌پذیر تبدیل می‌کند — نویز غیرفروشگاهی (شبکهٔ اجتماعی، ثبت شرکت،
 * مقایسه‌گر قیمت، خود موتور جست‌وجو) حذف می‌شود.
 */
export function extractDomainsFromResultHrefs(hrefs: string[], maxResults = 10): string[] {
  const seen = new Set<string>();
  const domains: string[] = [];
  for (const href of hrefs) {
    const hostname = resolveResultHostname(href);
    if (!hostname || seen.has(hostname) || !isProbableStorefrontHost(hostname)) continue;
    seen.add(hostname);
    domains.push(hostname);
    if (domains.length >= maxResults) break;
  }
  return domains;
}

const CAPTCHA_MARKERS = [
  'detected unusual traffic', 'our systems have detected unusual traffic',
  'recaptcha', 'g-recaptcha', 'sorry/index', 'unusual traffic from your computer network',
];

/**
 * تشخیص صفحهٔ CAPTCHA/تعامل گوگل — نباید هرگز دور زده شود، فقط گزارش.
 * ⚠️ مسیر گوگل از ۱۴۰۵/۰۶/۲۷ غیرفعال است؛ این تابع فقط برای برگرداندن آسان
 * آن مسیر نگه داشته شده (AGENT_TEMPLATE قانون ۲).
 */
export function looksLikeGoogleCaptcha(pageUrl: string, bodyText: string): boolean {
  const haystack = `${pageUrl.toLowerCase()} ${bodyText.toLowerCase()}`;
  return CAPTCHA_MARKERS.some((marker) => haystack.includes(marker));
}

/**
 * HTML خام صفحهٔ نتایج برتینا (`https://search.bertina.ir/search?q=<barcode>`)
 * را به فهرست دامنه‌های یکتا و پروب‌پذیر تبدیل می‌کند — همان زنجیرهٔ
 * `parseBertinaWebUrls` (استخراج URLهای خارجی از بلوک‌های
 * `self.__next_f.push([...])`) به‌علاوهٔ همان فیلتر نویزی که مسیر گوگل داشت.
 *
 * `maxUrls` عمداً چند برابر `maxDomains` است: یک صفحهٔ نتایج معمولاً چند URL
 * از یک دامنه دارد، پس برای رسیدن به N دامنهٔ یکتا باید چند برابر N لینک خواند.
 */
export function extractDomainsFromBertinaHtml(html: string, maxDomains = 10, maxUrls = maxDomains * 6): string[] {
  return extractDomainsFromResultHrefs(parseBertinaWebUrls(html, maxUrls), maxDomains);
}
