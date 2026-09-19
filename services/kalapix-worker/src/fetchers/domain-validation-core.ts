/**
 * اعتبارسنجی خودکار یک دامنه — بخش خالص.
 *
 * سؤالی که این ماژول جواب می‌دهد، **یکی** است و per-domain است:
 *
 *   «آیا فیلد `sku` این فروشگاه واقعاً EAN است، یا یک کد داخلی که تصادفاً با
 *    بارکد ما برخورد کرده؟»
 *
 * چرا اصلاً لازم است: ارتقای یک دامنه به `trusted` امروز فقط از راه ۲۰
 * بازبینی دستی ممکن است. با ۵۰۰ دامنهٔ آینده (enamad) یعنی ۱۰٬۰۰۰ کلیک
 * انسانی — یعنی هرگز. ولی همان اعتبارسنجی سه‌لایه‌ای که دستی روی ۲۰ نمونه
 * انجام شد، دو لایه‌اش خودکارشدنی است:
 *
 *   ۱. تطبیق دقیق `sku` — برای کاندیدای `catalog_index` طبق تعریف برقرار است.
 *   ۲. **هم‌معنا بودن نام محصول** — همین فایل، با `similarityScore`.
 *
 * اگر `sku` فروشگاه واقعاً EAN باشد، نام محصولش باید با نام محصول ما
 * هم‌معنا باشد. اگر کد داخلی باشد، برخوردها تصادفی‌اند و نام‌ها ربطی به هم
 * ندارند — و این در توزیع امتیاز کاملاً دیده می‌شود.
 *
 * ⚠️ خروجی این ماژول **پیشنهاد** است، نه ارتقای خودکار. تصمیم نهایی با
 * انسان می‌ماند.
 */
import { similarityScore } from '../ingest/filename-barcode';

export type NamePair = { barcode: string; shopName: string; ourName: string };

export type DomainValidation = {
  domain: string;
  /** جفت‌هایی که هر دو طرفشان نام داشتند — مبنای همهٔ عددهای زیر. */
  compared: number;
  /** جفت‌هایی که کنار گذاشته شدند چون یک طرف نام نداشت. */
  skippedNoName: number;
  meanScore: number;
  medianScore: number;
  /** نسبت جفت‌هایی که از آستانه گذشتند — سنجهٔ اصلی تصمیم. */
  agreeRate: number;
  recommendation: 'promote' | 'review' | 'reject' | 'no_barcode_skus' | 'insufficient_data';
};

/**
 * آستانهٔ «این دو نام یک محصول‌اند».
 *
 * از روی داده انتخاب شده، نه حدس: روی دو دامنهٔ `trusted` که مبنای تاریخی
 * واقعی دارند (`wecobox.com`، `pardismarkets.ir` — نرخ تأیید ۹۹.۲٪ روی ۸۶۷
 * نمونه) توزیع امتیاز محاسبه و آستانه طوری انتخاب شد که اکثریت روشن آن دو
 * را بپذیرد. `scripts/validate-source-domains.ts` همین کالیبراسیون را هر
 * بار چاپ می‌کند تا اگر داده عوض شد، عدد قابل بازبینی باشد.
 *
 * چرا پایین‌تر از چیزی که شهود می‌گوید: نام فروشگاه و نام ما یک محصول را با
 * ترتیب کلمات و واحدهای متفاوت می‌نویسند («جو پوست کنده گلها ۳۰۰ گرم» در
 * برابر «جو پوست کنده ۳۰۰ گرمي گلها»)، پس امتیاز یک تطبیق درست هم معمولاً
 * کامل نیست.
 */
export const NAME_MATCH_THRESHOLD = Number(process.env['DOMAIN_VALIDATION_NAME_THRESHOLD'] ?? 0.35);

/** زیر این تعداد جفتِ قابل‌مقایسه، هیچ توصیه‌ای معنا ندارد. */
export const MIN_COMPARABLE_PAIRS = Number(process.env['DOMAIN_VALIDATION_MIN_PAIRS'] ?? 10);

/** نسبت توافق لازم برای پیشنهاد ارتقا. */
export const PROMOTE_AGREE_RATE = Number(process.env['DOMAIN_VALIDATION_PROMOTE_RATE'] ?? 0.8);
/** زیر این نسبت، دامنه پیشنهاد رد می‌گیرد — `sku` احتمالاً EAN نیست. */
export const REJECT_AGREE_RATE = Number(process.env['DOMAIN_VALIDATION_REJECT_RATE'] ?? 0.4);

function median(values: number[]): number {
  if (!values.length) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[mid]! : (sorted[mid - 1]! + sorted[mid]!) / 2;
}

export function scoreNamePairs(pairs: NamePair[], threshold = NAME_MATCH_THRESHOLD): number[] {
  void threshold;
  return pairs
    .filter((p) => p.shopName.trim() && p.ourName.trim())
    .map((p) => similarityScore(p.shopName, p.ourName));
}

/**
 * توصیهٔ per-domain از روی توزیع امتیاز نام.
 *
 * `promote` یعنی «به انسان پیشنهاد کن این دامنه `trusted` شود» — نه اینکه
 * خودش `trusted` شود. `reject` یعنی `sku` این فروشگاه احتمالاً EAN نیست و
 * برخوردهایش تصادفی‌اند.
 */
export function validateDomainNames(
  domain: string,
  pairs: NamePair[],
  opts: { threshold?: number; minPairs?: number; promoteRate?: number; rejectRate?: number; indexedBarcodes?: number } = {},
): DomainValidation {
  const threshold = opts.threshold ?? NAME_MATCH_THRESHOLD;
  const minPairs = opts.minPairs ?? MIN_COMPARABLE_PAIRS;
  const promoteRate = opts.promoteRate ?? PROMOTE_AGREE_RATE;
  const rejectRate = opts.rejectRate ?? REJECT_AGREE_RATE;

  const scores = scoreNamePairs(pairs);
  const compared = scores.length;
  const skippedNoName = pairs.length - compared;

  // حالت خاص و پرتکرار: کاتالوگ فروشگاه اصلاً هیچ `sku` ی به شکل بارکد
  // ندارد. این «دادهٔ ناکافی» نیست — جواب قطعی همان سؤال اصلی است: `sku`
  // این فروشگاه EAN نیست. پس هرگز نباید پروب per-barcode شود.
  if (opts.indexedBarcodes === 0) {
    return { domain, compared, skippedNoName, meanScore: 0, medianScore: 0, agreeRate: 0, recommendation: 'no_barcode_skus' };
  }

  if (compared < minPairs) {
    return { domain, compared, skippedNoName, meanScore: 0, medianScore: 0, agreeRate: 0, recommendation: 'insufficient_data' };
  }

  const meanScore = scores.reduce((a, b) => a + b, 0) / compared;
  const agreeRate = scores.filter((s) => s >= threshold).length / compared;

  const recommendation: DomainValidation['recommendation'] =
    agreeRate >= promoteRate ? 'promote' : agreeRate < rejectRate ? 'reject' : 'review';

  return {
    domain,
    compared,
    skippedNoName,
    meanScore: Number(meanScore.toFixed(3)),
    medianScore: Number(median(scores).toFixed(3)),
    agreeRate: Number(agreeRate.toFixed(3)),
    recommendation,
  };
}
