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
    cream: process.env.NEXT_PUBLIC_BRAND_COLOR_CREAM || '#F0E8D8',
    // فیروزه‌ای کم‌اشباع — فقط برای تنوع جزئی (نه رنگ گرم دوم)؛ اندازه‌گیری‌شده نیست،
    // به‌صورت محافظه‌کارانه و کم‌اشباع انتخاب شده تا با سرمه‌ای/طلایی بجنگد نکند.
    teal: process.env.NEXT_PUBLIC_BRAND_COLOR_TEAL || '#4E8480',
  },
} as const

export type Branding = typeof branding
