// Source: apps/vakil-yar/config/branding.ts (الگوی S1-R)
// ت۱ (docs/smart-org/PLAN.md §۱) — اسم نهایی معوق است، کدنام smart-org می‌ماند.
// پیش‌فرض زیر عمداً توصیفی/عمومی است («سازمان هوشمند») و برند نمی‌سازد — سه دور
// نام‌گذاری در ۱۴۰۵/۰۷/۰۱ به نتیجه نرسید (PLAN.md §۱.۱). هیچ رشته‌ی نام محصولی
// نباید در .tsx/.ts سخت‌کد شود — همه از این‌جا، تا تغییر نام بعد از فاز ۱ هم یک
// فایل باشد نه یک مهاجرت. مسیر پوشه و نام پکیج `@atlas/smart-org` عمداً
// دست‌نخورده می‌مانند.

export const branding = {
  name: process.env.NEXT_PUBLIC_BRAND_NAME || 'سازمان هوشمند',
  shortName: process.env.NEXT_PUBLIC_BRAND_SHORT_NAME || 'سازمان هوشمند',
  tagline: process.env.NEXT_PUBLIC_BRAND_TAGLINE || 'سامانه‌ی جامع مدیریت سازمان',
  description:
    process.env.NEXT_PUBLIC_BRAND_DESCRIPTION ||
    'مدیریت اسناد، طرف‌حساب‌ها، وظایف و امور مالی سازمان در یک محیط کاری یکپارچه',
  logo: process.env.NEXT_PUBLIC_BRAND_LOGO || '/media/app/logo.svg',
  logoDark: process.env.NEXT_PUBLIC_BRAND_LOGO_DARK || '/media/app/logo-dark.svg',
  domain: process.env.NEXT_PUBLIC_BRAND_DOMAIN || '',
  siteUrl: process.env.NEXT_PUBLIC_SITE_URL || '',
  supportPhone: process.env.NEXT_PUBLIC_BRAND_SUPPORT_PHONE || '',
  /** کلید ذخیره‌سازی تنظیمات در localStorage — با نام برند عوض نمی‌شود */
  storageKey: 'smart-org-settings',
} as const

export type Branding = typeof branding
