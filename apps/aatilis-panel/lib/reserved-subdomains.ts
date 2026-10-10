// src/lib/reserved-subdomains.ts

/**
 * فهرست زیردامنه‌های رزروشده و اعتبارسنجی برچسب DNS.
 *
 * Why this exists: `Site.subdomain` is the customer-chosen label under
 * `AATILIS_PANEL_BASE_DOMAIN` (default `aatilis.ir`), so a row with
 * `subdomain = 'www'` makes a customer's WordPress install answer on
 * `www.aatilis.ir`. Nothing in the schema stops that — `subdomain` is only
 * `@unique` — so the gate has to live in application validation. `panel` is
 * the sharpest case: `panel.aatilis.ir` was deleted as a real vhost, which
 * makes the name claimable rather than merely shadowed.
 *
 * This module is the ONE place the list lives. It is deliberately free of
 * server-only imports (no `process.env`, no prisma) so the client form at
 * app/(protected)/dashboard/sites/new/page.tsx can import the same list for
 * inline feedback instead of keeping a second copy. The authoritative check
 * is still the server one in app/api/sites/route.ts — client feedback is on
 * top of it, never instead of it.
 */

/**
 * نام‌هایی که مشتری نمی‌تواند به‌عنوان زیردامنه بگیرد.
 *
 * Grouped by why each name is held back, so a future addition lands in the
 * right group instead of at the end of an undifferentiated list.
 */
export const RESERVED_SUBDOMAINS: ReadonlySet<string> = new Set([
  // ریشه و پنل — سرویس‌های خود پلتفرم
  'www',
  'panel',
  'app',
  'portal',
  'admin',
  'administrator',
  'uzify',

  // API و دارایی‌های ایستا
  'api',
  'cdn',
  'static',
  'assets',
  'registry',

  // ایمیل
  'mail',
  'webmail',
  'smtp',
  'imap',
  'pop',
  'mx',
  'autoconfig',
  'autodiscover',

  // DNS و FTP
  'ns1',
  'ns2',
  'dns',
  'ftp',

  // محتوا و پشتیبانی
  'blog',
  'docs',
  'support',
  'help',
  'status',
  'analytics',

  // پرداخت و مالی
  'billing',
  'pay',

  // محیط‌های غیرتولیدی
  'dev',
  'staging',
  'test',
  'git',
]);

/** سیاست پنل برای طول زیردامنه (زیرمجموعه‌ای از سقف ۶۳ کاراکتری DNS). */
export const SUBDOMAIN_MIN_LENGTH = 3;
export const SUBDOMAIN_MAX_LENGTH = 30;

/** برچسب معتبر DNS: فقط a-z0-9 و خط‌تیره، بدون خط‌تیره در ابتدا یا انتها. */
const DNS_LABEL_PATTERN = /^[a-z0-9]([a-z0-9-]*[a-z0-9])?$/;

/** پیشوند punycode — زیردامنه‌های IDN روی دامنهٔ مشترک پذیرفته نمی‌شوند. */
const PUNYCODE_PREFIX = 'xn--';

export const SUBDOMAIN_ERRORS = {
  required: 'نام زیردامنه الزامی است',
  // ارقام فارسی عمداً نوشته شده‌اند (نه درون‌یابی از ثابت‌های عددی بالا) تا
  // پیام دقیقاً همان چیزی باشد که فرم قبلاً نشان می‌داد.
  tooShort: 'حداقل ۳ کاراکتر وارد کنید',
  tooLong: 'حداکثر ۳۰ کاراکتر مجاز است',
  invalidLabel: 'فقط حروف انگلیسی کوچک، اعداد و خط‌تیره مجاز است',
  hyphenEdge: 'زیردامنه نمی‌تواند با خط‌تیره شروع یا تمام شود',
  punycode: 'زیردامنه‌های punycode (با پیشوند ‎xn--‎) مجاز نیستند',
  reserved: 'این زیردامنه رزرو شده است و قابل انتخاب نیست',
} as const;

/** trim + lowercase — همهٔ بررسی‌ها روی همین شکل نرمال‌شده انجام می‌شوند. */
export function normalizeSubdomain(raw: string): string {
  return raw.trim().toLowerCase();
}

/**
 * آیا این نام رزرو شده است؟ (بدون حساسیت به بزرگی/کوچکی حروف و فاصلهٔ اضافی)
 */
export function isReservedSubdomain(raw: string): boolean {
  return RESERVED_SUBDOMAINS.has(normalizeSubdomain(raw));
}

/**
 * اعتبارسنجی کامل زیردامنه: نرمال‌سازی، طول، برچسب DNS، punycode، فهرست رزرو.
 *
 * Returns the normalized value on success so callers persist exactly what was
 * validated, rather than validating one string and writing another.
 */
export function validateSubdomain(
  raw: string,
): { ok: true; value: string } | { ok: false; message: string } {
  const value = normalizeSubdomain(raw);

  if (value.length === 0) {
    return { ok: false, message: SUBDOMAIN_ERRORS.required };
  }
  if (value.length < SUBDOMAIN_MIN_LENGTH) {
    return { ok: false, message: SUBDOMAIN_ERRORS.tooShort };
  }
  if (value.length > SUBDOMAIN_MAX_LENGTH) {
    return { ok: false, message: SUBDOMAIN_ERRORS.tooLong };
  }
  if (value.startsWith('-') || value.endsWith('-')) {
    return { ok: false, message: SUBDOMAIN_ERRORS.hyphenEdge };
  }
  // Catches non-ASCII (Persian/Arabic digits and letters included), dots,
  // underscores and anything else outside an LDH label.
  if (!DNS_LABEL_PATTERN.test(value)) {
    return { ok: false, message: SUBDOMAIN_ERRORS.invalidLabel };
  }
  if (value.startsWith(PUNYCODE_PREFIX)) {
    return { ok: false, message: SUBDOMAIN_ERRORS.punycode };
  }
  if (RESERVED_SUBDOMAINS.has(value)) {
    return { ok: false, message: SUBDOMAIN_ERRORS.reserved };
  }

  return { ok: true, value };
}
