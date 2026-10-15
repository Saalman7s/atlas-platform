// S1-R — برندینگ پویا. نام محصول («وکالتخانه»، املای تأییدشده‌ی ۱۴۰۵/۰۷/۲۲) ممکن است باز عوض شود؛ مسیر پوشه و نام
// پکیج `@atlas/vakil-yar` عمداً دست‌نخورده می‌مانند (تغییرشان ۱۶ فایل زیرساخت را می‌گیرد).
// هیچ رشته‌ی نام محصولی نباید در .tsx/.ts سخت‌کد شود — همه از اینجا.

export const branding = {
  name: process.env.NEXT_PUBLIC_BRAND_NAME || 'وکالتخانه',
  shortName: process.env.NEXT_PUBLIC_BRAND_SHORT_NAME || 'وکالتخانه',
  tagline: process.env.NEXT_PUBLIC_BRAND_TAGLINE || 'سامانه‌ی جامع مدیریت دفاتر وکالت',
  description:
    process.env.NEXT_PUBLIC_BRAND_DESCRIPTION ||
    'مدیریت پرونده، تقویم جلسات، امور مالی و رزومه‌ی حرفه‌ای وکلا و مؤسسات حقوقی',
  logo: process.env.NEXT_PUBLIC_BRAND_LOGO || '/media/app/logo.svg',
  logoDark: process.env.NEXT_PUBLIC_BRAND_LOGO_DARK || '/media/app/logo-dark.svg',
  domain: process.env.NEXT_PUBLIC_BRAND_DOMAIN || 'vekalat-khaneh.ir',
  siteUrl: process.env.NEXT_PUBLIC_SITE_URL || 'https://vekalat-khaneh.ir',
  supportPhone: process.env.NEXT_PUBLIC_BRAND_SUPPORT_PHONE || '۰۵۱-۳۷۶۰۰۰۰۰',
  /** کلید ذخیره‌سازی تنظیمات در localStorage — با نام برند عوض نمی‌شود */
  storageKey: 'vakil-yar-settings',
  /**
   * پالت سرمه‌ای/طلایی/کرم — فقط مصرف‌کننده‌اش صفحه‌ی فرود عمومی `app/(landing)/**` است.
   * داشبورد روی توکن‌های Metronic (globals.css) سوار است و نباید این‌ها را بخواند.
   * رنگ‌ها از روی parsivakil.ir اندازه‌گیری شده‌اند (رجوع به
   * docs/vakil-yar/features/landing-and-mobile-nav.md بند ۳) — این‌جا تعریف شدند تا با
   * تغییر برند، بدون هاردکد در .tsx، قابل تغییر باشند (قاعده‌ی S1-R).
   */
  colors: {
    navy: process.env.NEXT_PUBLIC_BRAND_COLOR_NAVY || '#0A1628',
    navyElevated: process.env.NEXT_PUBLIC_BRAND_COLOR_NAVY_ELEVATED || '#0F1E36',
    gold: process.env.NEXT_PUBLIC_BRAND_COLOR_GOLD || '#D4A84B',
    // سبز روشن به‌جای کرم (۱۴۰۵/۰۷/۲۲، سعید: کرم «بی‌روح» است؛ اول سبزآبی پاستیلی #C9EDE6، بعد «تو این سبک: #4ade80») — نام توکن
    // برای سازگاری cream ماند؛ جفت سرمه‌ای در کارت‌های مدار، دکمه‌ها و متن پنل فراخوان.
    cream: process.env.NEXT_PUBLIC_BRAND_COLOR_CREAM || '#4ADE80',
    // فیروزه‌ای کم‌اشباع — فقط برای تنوع جزئی (نه رنگ گرم دوم)؛ اندازه‌گیری‌شده نیست،
    // به‌صورت محافظه‌کارانه و کم‌اشباع انتخاب شده تا با سرمه‌ای/طلایی بجنگد نکند.
    teal: process.env.NEXT_PUBLIC_BRAND_COLOR_TEAL || '#4E8480',
    // تم روشن لندینگ — ۱۴۰۵/۰۷/۲۲، به سبک figma.com/community و clickup.com
    // (docs/vakil-yar/features/landing-redesign.md). زمینه سفید است، سرمه‌ای جوهر متن و دکمه‌ی
    // اصلی، و طلایی فقط تأکید کم. سرمه‌ای/طلایی/کرم بالا برای کارت‌های مدار هیرو و پنل فراخوان می‌مانند.
    paper: process.env.NEXT_PUBLIC_BRAND_COLOR_PAPER || '#FFFFFF',
    /** زمینه‌ی بخش‌های یکی‌درمیان — سفیدِ کمی سرمه‌ای (سبزش «جذاب نیست»، سعید ۱۴۰۵/۰۷/۲۳؛ پیش‌تر کرم، بعد سبز) */
    paperAlt: process.env.NEXT_PUBLIC_BRAND_COLOR_PAPER_ALT || '#F3F5F9',
    ink: process.env.NEXT_PUBLIC_BRAND_COLOR_INK || '#0A1628',
    /** متن ثانویه — کنتراست ۵٫۵ روی paperAlt */
    inkMuted: process.env.NEXT_PUBLIC_BRAND_COLOR_INK_MUTED || '#5B6472',
    line: process.env.NEXT_PUBLIC_BRAND_COLOR_LINE || '#E3E7EE',
    /** طلایی تیره برای متن روی سفید — #D4A84B روی سفید فقط ۲٫۲ کنتراست دارد، این ۵٫۰ */
    accent: process.env.NEXT_PUBLIC_BRAND_COLOR_ACCENT || '#8A6A1F',
    /** زمینه‌ی مشکی هیرو (آزمایش ۱۴۰۵/۰۷/۲۲، components/night-tokens.ts) — مشکیِ متمایل به سرمه‌ای */
    night: process.env.NEXT_PUBLIC_BRAND_COLOR_NIGHT || '#07090D',
    /** زمینه‌ی بخش اشتراک‌ها — تونالیته‌ی صورتی‌هلویی تصویر سعید (۱۴۰۵/۰۷/۲۳)، گرادیان از بالا به پایین؛ بخش‌های قبل و بعد مشکی‌اند */
    blush: process.env.NEXT_PUBLIC_BRAND_COLOR_BLUSH || '#FDF4F1',
    blushDeep: process.env.NEXT_PUBLIC_BRAND_COLOR_BLUSH_DEEP || '#F6D2C9',
  },
} as const

export type Branding = typeof branding
