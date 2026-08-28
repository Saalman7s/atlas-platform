// ارقام فارسی (۰-۹ = U+06F0-U+06F9) → ارقام لاتین
const PERSIAN_DIGITS_REGEX = /[۰-۹]/g
const PERSIAN_TO_LATIN_DIGIT_OFFSET = 0x30 - 0x06f0

// ارقام عربی-هندی (٠-٩ = U+0660-U+0669) → ارقام لاتین
const ARABIC_DIGITS_REGEX_BC = /[٠-٩]/g
const ARABIC_TO_LATIN_DIGIT_OFFSET = 0x30 - 0x0660

/**
 * بارکد را نرمال می‌کند: ارقام فارسی و عربی را به لاتین تبدیل، فاصله‌ها و خط‌تیره‌ها را حذف
 * و به حروف بزرگ تبدیل می‌کند تا جستجو و تطابق یکسان باشد.
 */
export function normalizeBarcode(raw: string): string {
  return raw
    .replace(PERSIAN_DIGITS_REGEX, (ch) => String.fromCharCode(ch.charCodeAt(0) + PERSIAN_TO_LATIN_DIGIT_OFFSET))
    .replace(ARABIC_DIGITS_REGEX_BC, (ch) => String.fromCharCode(ch.charCodeAt(0) + ARABIC_TO_LATIN_DIGIT_OFFSET))
    .replace(/[\s\-_]/g, '')
    .toUpperCase()
    .trim()
}

/**
 * بررسی می‌کند که آیا رشته‌ی داده‌شده می‌تواند بارکد معتبر باشد
 * (فقط ارقام لاتین، ۸ تا ۳۰ کاراکتر — EAN-8/EAN-13/GTIN-14 معمول‌اند، ولی بعضی
 * کالاها بارکد داخلی/GS1-128 تا ۱۷ رقم یا بیشتر دارند).
 */
export function isValidBarcode(value: string): boolean {
  return /^\d{8,30}$/.test(normalizeBarcode(value))
}
