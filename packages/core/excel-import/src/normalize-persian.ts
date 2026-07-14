/**
 * تبدیل حروف و اعداد عربی به معادل فارسی — رفع مشکل رایج داده‌های اکسل که با کیبورد عربی
 * تایپ شده‌اند (مثلاً «علي» با ي عربی به‌جای «علی» با ی فارسی) و باعث می‌شه جستجوی فارسی
 * روی این رکوردها نتیجه‌ای پیدا نکنه.
 *
 * محدوده‌های regex با کد یونیکد (\uXXXX) نوشته شدن، نه گلیف مستقیم، تا از ابهام bidi در
 * سورس و همپوشانی ناخواسته با محدوده‌ی ارقام عربی-هندی جلوگیری بشه.
 */

const ARABIC_TO_PERSIAN_CHAR_MAP: Record<string, string> = {
  '\u064A': '\u06CC', // ي (Arabic yeh) -> ی (Persian yeh)
  '\u0643': '\u06A9', // ك (Arabic kaf) -> ک (Persian kaf)
  '\u0629': '\u0647', // ة (teh marbuta) -> ه (heh)
  '\u0624': '\u0648', // ؤ -> و
  '\u0625': '\u0627', // إ -> ا
  '\u0623': '\u0627', // أ -> ا
  '\u0671': '\u0627', // ٱ -> ا
  '\u0626': '\u06CC', // ئ -> ی
  '\u06C0': '\u0647', // ۀ -> ه
}

const ARABIC_CHARS_REGEX = new RegExp(`[${Object.keys(ARABIC_TO_PERSIAN_CHAR_MAP).join('')}]`, 'g')

// اعراب/تشدید عربی که معنایی در متن فارسی ندارند (فتحه، ضمه، کسره، تشدید، سکون، الف کوچک...)
// بازه‌ی U+064B-U+0655 عمداً پایین‌تر از ارقام عربی-هندی (U+0660-U+0669) نگه داشته شده تا قاطی نشه
const ARABIC_DIACRITICS_REGEX = /[\u064B-\u0655\u0670]/g

// ارقام عربی-هندی (٠١٢٣٤٥٦٧٨٩ = U+0660-U+0669) -> ارقام فارسی (۰۱۲۳۴۵۶۷۸۹ = U+06F0-U+06F9)
const ARABIC_DIGITS_REGEX = /[\u0660-\u0669]/g
const ARABIC_TO_PERSIAN_DIGIT_OFFSET = 0x06f0 - 0x0660

/**
 * حروف و اعداد عربی متن آزاد (نام، نام پدر، سمت، آدرس و ...) را به معادل فارسی تبدیل می‌کند.
 * برای فیلدهای عددی/شناسه‌ای (موبایل، کد ملی، کد پرسنلی و ...) استفاده نشود — آن‌ها باید
 * با ارقام لاتین باقی بمانند تا با regex/unique-constraint‌های موجود سازگار بمانند.
 */
export function normalizePersianText(text: string): string {
  return text
    .replace(ARABIC_DIACRITICS_REGEX, '')
    .replace(ARABIC_CHARS_REGEX, (ch) => ARABIC_TO_PERSIAN_CHAR_MAP[ch] ?? ch)
    .replace(ARABIC_DIGITS_REGEX, (ch) => String.fromCharCode(ch.charCodeAt(0) + ARABIC_TO_PERSIAN_DIGIT_OFFSET))
    .replace(/\s+/g, ' ')
    .trim()
}
