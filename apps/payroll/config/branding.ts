// منبع یگانه‌ی نام و لوگوی محصول — پیش از این این رشته‌ها در پنج فایل (header ×۲،
// sidebar-header، footer، app/layout و auth layout) جداگانه هاردکد شده بودند.
// الگو از apps/vakil-yar/config/branding.ts

export const branding = {
  /** نام کوتاه برند — کنار لوگو در سایدبار و هدر */
  name: process.env.NEXT_PUBLIC_BRAND_NAME || 'پارس هونام',
  /** نام حقوقی کامل — فوتر، متادیتا و صفحه‌ی ورود */
  legalName:
    process.env.NEXT_PUBLIC_BRAND_LEGAL_NAME || 'شرکت صنعت ساختمان پارس هونام',
  /** نام فشرده برای هدر موبایل */
  shortName: process.env.NEXT_PUBLIC_BRAND_SHORT_NAME || 'پارس هونام',
  /** زیرعنوان — خط دوم زیر نام برند */
  tagline: process.env.NEXT_PUBLIC_BRAND_TAGLINE || 'سامانه فیش حقوقی',
  description:
    process.env.NEXT_PUBLIC_BRAND_DESCRIPTION ||
    'سامانه مدیریت فیش‌های حقوقی پرسنل',
  /** شماره ثبت — روی خود لوگو هم درج شده */
  registrationNumber: process.env.NEXT_PUBLIC_BRAND_REG_NO || '۴۶۴۲۵',
  // ⚠️ مسیرها زیر `/assets` هستند نه `/media`: خودِ `apps/payroll/public/media`
  // یک symlink به `apps/etebar/public/media` است (فونت/تصاویر مشترک)، پس گذاشتن
  // لوگوی این شرکت آن‌جا در واقع دارایی‌های etebar را آلوده می‌کند.
  /** لوگوی کامل (شفاف) — سایدبار باز، هدر موبایل، صفحه‌ی ورود */
  logo: process.env.NEXT_PUBLIC_BRAND_LOGO || '/assets/media/app/logo.png',
  /** نسخه‌ی مربعی — سایدبار جمع‌شده و favicon */
  logoMini: process.env.NEXT_PUBLIC_BRAND_LOGO_MINI || '/assets/media/app/logo-mini.png',
} as const

export type Branding = typeof branding
