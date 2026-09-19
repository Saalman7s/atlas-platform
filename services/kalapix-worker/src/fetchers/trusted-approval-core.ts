/**
 * انتخاب کاندیداهایی که می‌شود از یک دامنهٔ `trusted` خودکار تأیید کرد —
 * بخش خالص، بدون I/O.
 *
 * ⚠️ درس اندازه‌گیری ۱۴۰۵/۰۶/۲۹: **اعتماد به دامنه به همهٔ کاندیداهای آن
 * دامنه منتقل نمی‌شود.** یک کاندیدا دو چیز متفاوت دارد:
 *
 *   ۱. *میزبان تصویر* — دامنه‌ای که فایل روی آن است.
 *   ۲. *روش پیداشدن* — اینکه اصلاً چطور به این بارکد نسبت داده شد.
 *
 * رده‌ی `trusted` فقط دربارهٔ (۱) حرف می‌زند. کاندیدای `google_algo` که
 * تصادفاً تصویرش روی `wecobox.com` است، از جست‌وجوی **تصویری** گوگل آمده، نه
 * از تطبیق دقیق بارکد — و در داده‌های واقعی دقیقاً همین‌ها بودند که یک URL
 * را بین چند بارکد متفاوت به اشتراک گذاشته بودند (۱۱ مورد در `google_algo`،
 * ۹ مورد در `iranian`، صفر مورد در `catalog_index`/`domain_discovery`).
 *
 * پس auto-approve فقط روی منابعی مجاز است که ذاتاً **تطبیق دقیق بارکد**
 * می‌کنند.
 */

/**
 * منابعی که کاندیدایشان از تطبیق دقیق `sku`/`barcode` می‌آید، نه از شباهت
 * تصویری یا نام:
 *
 * - `catalog_index`    — پیمایش کاتالوگ، تطبیق دقیق sku/barcode
 * - `domain_discovery` — پروب `?sku=<barcode>` روی Store API
 * - `wecobox` / `pardismarkets` — فچرهای مستقیم همان فروشگاه‌ها
 */
export const BARCODE_EXACT_SOURCE_TYPES = ['catalog_index', 'domain_discovery', 'wecobox', 'pardismarkets'] as const;

/**
 * منابعی که عمداً بیرون‌اند، با دلیل — تا کسی بعداً «چرا اینها نه؟» نپرسد و
 * دوباره اضافه‌شان نکند:
 *
 * - `google_algo` / `google_top3` — جست‌وجوی تصویری گوگل، نه تطبیق بارکد
 * - `iranian` — جست‌وجوی سایتی که نتیجهٔ `ambiguous` هم برمی‌گرداند
 * - `local_similarity` — شباهت تصویری، ذاتاً حدسی
 * - `snapp` / `torob` / `digikala` — مارکت‌پلیس، تطبیقش تضمین‌شده نیست
 */
export const NON_EXACT_SOURCE_TYPES = ['google_algo', 'google_top3', 'iranian', 'local_similarity', 'snapp', 'torob', 'digikala'] as const;

export function isBarcodeExactSource(sourceType: string): boolean {
  return (BARCODE_EXACT_SOURCE_TYPES as readonly string[]).includes(sourceType);
}

/**
 * تطبیق دامنه از `@atlas/scraper` می‌آید — همان تابعی که پنل بازبینی
 * `kalapix-api` هم استفاده می‌کند. یک قاعدهٔ تطبیق، نه دو تا.
 */
export { domainOfUrl as domainOfCandidateUrl, matchRegistryDomain } from '@atlas/scraper';
