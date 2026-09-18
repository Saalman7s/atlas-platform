/**
 * Pure helpers for the domain-discovery loop (docs/kalapix/
 * IMAGE_COVERAGE_STRATEGY.md بخش‌های ۳-۴). No I/O — see discovery.ts for the
 * Playwright orchestration that calls these.
 */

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
];

export function isProbableStorefrontHost(hostname: string): boolean {
  const h = hostname.toLowerCase();
  return !NON_STOREFRONT_HOST_SUFFIXES.some((suffix) => h === suffix.replace(/\.$/, '') || h.includes(suffix));
}

function normalizeHostname(hostname: string): string {
  return hostname.toLowerCase().replace(/^www\./, '');
}

/**
 * یک لینک نتیجهٔ جست‌وجوی گوگل را به دامنهٔ مقصد تبدیل می‌کند — هم لینک
 * مستقیم (`https://target.com/...`) را می‌فهمد هم لینک ریدایرکت قدیمی
 * گوگل (`/url?q=https://target.com/...&...`).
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
 * فهرست خام hrefهای صفحهٔ نتایج گوگل را به دامنه‌های یکتا و پروب‌پذیر
 * تبدیل می‌کند — دامنه‌های گوگل خودش و شبکه‌های غیرفروشگاهی حذف می‌شوند.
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

/** تشخیص صفحهٔ CAPTCHA/تعامل گوگل — نباید هرگز دور زده شود، فقط گزارش. */
export function looksLikeGoogleCaptcha(pageUrl: string, bodyText: string): boolean {
  const haystack = `${pageUrl.toLowerCase()} ${bodyText.toLowerCase()}`;
  return CAPTCHA_MARKERS.some((marker) => haystack.includes(marker));
}
