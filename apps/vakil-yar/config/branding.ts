// S1-R — برندینگ پویا. نام محصول («وکالت خانه») ممکن است باز عوض شود؛ مسیر پوشه و نام
// پکیج `@atlas/vakil-yar` عمداً دست‌نخورده می‌مانند (تغییرشان ۱۶ فایل زیرساخت را می‌گیرد).
// هیچ رشته‌ی نام محصولی نباید در .tsx/.ts سخت‌کد شود — همه از اینجا.

export const branding = {
  name: process.env.NEXT_PUBLIC_BRAND_NAME || 'وکالت خانه',
  shortName: process.env.NEXT_PUBLIC_BRAND_SHORT_NAME || 'وکالت خانه',
  tagline: process.env.NEXT_PUBLIC_BRAND_TAGLINE || 'سامانه‌ی جامع مدیریت دفاتر وکالت',
  description:
    process.env.NEXT_PUBLIC_BRAND_DESCRIPTION ||
    'مدیریت پرونده، تقویم جلسات، امور مالی و رزومه‌ی حرفه‌ای وکلا و مؤسسات حقوقی',
  logo: process.env.NEXT_PUBLIC_BRAND_LOGO || '/media/app/logo.svg',
  logoDark: process.env.NEXT_PUBLIC_BRAND_LOGO_DARK || '/media/app/logo-dark.svg',
  domain: process.env.NEXT_PUBLIC_BRAND_DOMAIN || 'vakalatkhaneh.ir',
  siteUrl: process.env.NEXT_PUBLIC_SITE_URL || 'https://vakalatkhaneh.ir',
  supportPhone: process.env.NEXT_PUBLIC_BRAND_SUPPORT_PHONE || '۰۵۱-۳۷۶۰۰۰۰۰',
  /** کلید ذخیره‌سازی تنظیمات در localStorage — با نام برند عوض نمی‌شود */
  storageKey: 'vakil-yar-settings',
} as const

export type Branding = typeof branding
