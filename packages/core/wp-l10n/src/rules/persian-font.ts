import type { RtlSiblingOnlyRule } from './types'

// منبع: dev/font-replacement/perisan-font.py — commit 13bc4b0 در مخزن مبدأ (۹۳ فایل).
// طبق پیام کامیت: «if one file has a -rtl near it, just -rtl file implemented» —
// یعنی اگر در همان پوشه یک فایل خواهر با «-rtl» در نام وجود دارد، فقط نسخه‌ی -rtl
// پردازش می‌شود (استراتژی rtl-sibling-only در transform.ts). فایل‌هایی که اصلاً
// خواهر -rtl ندارند (مثل استایل‌های inline توی PHP) بدون قید پردازش می‌شوند —
// دقیقاً همان رفتاری که در wp-includes/functions.php (کامیت 13bc4b0) دیده شد.
//
// هر الگو باید بلافاصله بعد از «font-family:» بیاید — همین انکور idempotency را
// تضمین می‌کند: بعد از جایگزینی، «font-family: Vazirmatn, Arial» دیگر با الگوی
// «font-family:\s*Arial» تطبیق نمی‌خورد.
const FONT_REPLACEMENTS: Array<{ value: RegExp; prefix: 'Vazirmatn' | 'Yekan' }> = [
  { value: /monospace/i, prefix: 'Vazirmatn' },
  { value: /-apple-system/i, prefix: 'Vazirmatn' },
  { value: /sans-serif/i, prefix: 'Vazirmatn' },
  { value: /Consolas/i, prefix: 'Vazirmatn' },
  { value: /Arial/i, prefix: 'Yekan' },
  { value: /Tahoma/i, prefix: 'Vazirmatn' },
  { value: /Menlo/i, prefix: 'Vazirmatn' },
  { value: /"Helvetica Neue"/i, prefix: 'Vazirmatn' },
  { value: /Georgia/i, prefix: 'Yekan' },
]

export const persianFontRtlRule: RtlSiblingOnlyRule = {
  id: 'persian-font-rtl-only',
  category: 'persian-font',
  description: 'در فایل CSS/JS/PHP ای که خواهر -rtl دارد فقط -rtl پردازش می‌شود؛ فونت فارسی جلوی مقدار font-family اضافه می‌شود',
  files: ['**/*.css', '**/*.js', '**/*.php'],
  strategy: 'rtl-sibling-only',
  replacements: (_params, isMinified) => {
    const sep = isMinified ? ',' : ', '
    return FONT_REPLACEMENTS.map(({ value, prefix }) => ({
      pattern: new RegExp(`(font-family\\s*:\\s*)(${value.source})`, 'gi'),
      replace: `$1${prefix}${sep}$2`,
    }))
  },
}
