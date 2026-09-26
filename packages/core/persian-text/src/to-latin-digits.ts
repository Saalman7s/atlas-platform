// ارقام فارسی (۰-۹ = U+06F0-U+06F9) و عربی-هندی (٠-٩ = U+0660-U+0669) را به ارقام لاتین
// تبدیل می‌کند — و **فقط** همین کار را. برخلاف `normalizeBarcode` (همین پکیج)، فاصله،
// خط‌تیره و زیرخط را دست‌نخورده می‌گذارد، پس برای شناسه‌هایی که ساختار معنادار با
// جداکننده دارند (مثلاً کد حساب تفصیلی `۱۱۰۱-۰۰۰۱` که باید `1101-0001` بماند، نه
// `11010001`) باید همین تابع مصرف شود، نه normalizeBarcode.
const PERSIAN_DIGITS_REGEX = /[۰-۹]/g
const PERSIAN_TO_LATIN_DIGIT_OFFSET = 0x30 - 0x06f0

const ARABIC_DIGITS_REGEX = /[٠-٩]/g
const ARABIC_TO_LATIN_DIGIT_OFFSET = 0x30 - 0x0660

export function toLatinDigits(raw: string): string {
  return raw
    .replace(PERSIAN_DIGITS_REGEX, (ch) => String.fromCharCode(ch.charCodeAt(0) + PERSIAN_TO_LATIN_DIGIT_OFFSET))
    .replace(ARABIC_DIGITS_REGEX, (ch) => String.fromCharCode(ch.charCodeAt(0) + ARABIC_TO_LATIN_DIGIT_OFFSET))
}
