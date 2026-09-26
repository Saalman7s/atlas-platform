import { toLatinDigits } from './to-latin-digits'

/**
 * بارکد را نرمال می‌کند: ارقام فارسی و عربی را به لاتین تبدیل، فاصله‌ها و خط‌تیره‌ها را حذف
 * و به حروف بزرگ تبدیل می‌کند تا جستجو و تطابق یکسان باشد.
 *
 * ⚠️ این تابع برای شناسه‌هایی که خط‌تیره‌شان معنادار است (مثلاً کد حساب تفصیلی
 * `۱۱۰۱-۰۰۰۱`) مناسب نیست — `[\s\-_]` را حذف می‌کند و آن را به `11010001` تبدیل می‌کند.
 * برای آن موارد مستقیماً از `toLatinDigits` استفاده شود.
 */
export function normalizeBarcode(raw: string): string {
  return toLatinDigits(raw).replace(/[\s\-_]/g, '').toUpperCase().trim()
}

/**
 * بررسی می‌کند که آیا رشته‌ی داده‌شده می‌تواند بارکد معتبر باشد
 * (فقط ارقام لاتین، ۸ تا ۳۰ کاراکتر — EAN-8/EAN-13/GTIN-14 معمول‌اند، ولی بعضی
 * کالاها بارکد داخلی/GS1-128 تا ۱۷ رقم یا بیشتر دارند).
 */
export function isValidBarcode(value: string): boolean {
  return /^\d{8,30}$/.test(normalizeBarcode(value))
}
