import type { RtlSiblingOnlyRule } from './types'

// منبع: dev/font-replacement/perisan-font.py — commit 13bc4b0 در مخزن مبدأ (۹۳ فایل).
// طبق پیام کامیت: «if one file has a -rtl near it, just -rtl file implemented» —
// یعنی اگر در همان پوشه یک فایل خواهر با «-rtl» در نام وجود دارد، فقط نسخه‌ی -rtl
// پردازش می‌شود (استراتژی rtl-sibling-only در transform.ts).
//
// ⚠️ این پورت باید رفتار اسکریپت پایتون را عیناً بازتولید کند، از جمله باگ‌هایش —
// معیار قبولی «دیف صفر با ground truth» است، نه «کد درست‌تر». دو نکته‌ی مهم که با
// اجرای مستقیم اسکریپت روی درخت خام و دیف با ground truth کشف شد:
//
// ۱. اسکریپت الگو را با کل عبارت «font-family(فاصله):(فاصله)مقدار» تطبیق می‌دهد و
//    آن را با «font-family: {replacement}» (غیرمینیفای) جایگزین می‌کند — یعنی کل
//    عبارت اصلی حذف و بازنویسی می‌شود، نه این‌که فقط مقدار جلوی آن اضافه شود.
// ۲. برای فایل مینیفای (فقط با پسوند دقیق .min.css)، جایگزین صرفاً replacement
//    است — بدون پیشوند «font-family: » — یعنی خودِ رشته‌ی «font-family:» از متن
//    حذف می‌شود. این یک باگ در اسکریپت مبدأ است (روی .min.css واقعاً CSS را
//    می‌شکند)، ولی ground truth دقیقاً همین رفتار را دارد (تأیید با
//    wp-admin/css/color-picker-rtl.min.css) و باید عیناً بازتولید شود.
// ۳. مقدار جایگزین Menlo در خودِ دیکشنری پایتون بدون فاصله نوشته شده
//    («Vazirmatn,Menlo» نه «Vazirmatn, Menlo») — یک تایپوی مبدأ که هم در حالت
//    مینیفای و هم غیرمینیفای عیناً باقی می‌ماند (چون در حالت غیرمینیفای مستقیم
//    از دیکشنری خوانده می‌شود، نه از سپراتور عمومی).
const FONT_REPLACEMENTS: Array<{ value: string; replacement: string }> = [
  { value: 'monospace', replacement: 'Vazirmatn, monospace' },
  { value: '-apple-system', replacement: 'Vazirmatn, -apple-system' },
  { value: 'sans-serif', replacement: 'Vazirmatn, sans-serif' },
  { value: 'Consolas', replacement: 'Vazirmatn, Consolas' },
  { value: 'Arial', replacement: 'Yekan, Arial' },
  { value: 'Tahoma', replacement: 'Vazirmatn, Tahoma' },
  { value: 'Menlo', replacement: 'Vazirmatn,Menlo' },
  { value: '"Helvetica Neue"', replacement: 'Vazirmatn, "Helvetica Neue"' },
  { value: 'Georgia', replacement: 'Yekan, Georgia' },
]

export const persianFontRtlRule: RtlSiblingOnlyRule = {
  id: 'persian-font-rtl-only',
  category: 'persian-font',
  description: 'در فایل CSS/JS/PHP ای که خواهر -rtl دارد فقط -rtl پردازش می‌شود؛ فونت فارسی جلوی مقدار font-family اضافه می‌شود (رفتار اسکریپت مبدأ، شامل باگ حذف «font-family:» در .min.css)',
  files: ['**/*.css', '**/*.js', '**/*.php'],
  strategy: 'rtl-sibling-only',
  replacements: (_params, isMinified) =>
    FONT_REPLACEMENTS.map(({ value, replacement }) => ({
      pattern: new RegExp(`font-family\\s*:\\s*${value}`, 'gi'),
      // is_min در اسکریپت مبدأ: replacement.replace(", ", ",") — و بدون پیشوند
      // «font-family: ». غیرمینیفای: با پیشوند «font-family: ».
      replace: isMinified ? replacement.replaceAll(', ', ',') : `font-family: ${replacement}`,
    })),
}
