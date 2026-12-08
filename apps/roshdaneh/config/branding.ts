export const branding = {
  name: process.env.NEXT_PUBLIC_BRAND_NAME || 'رشدانه',
  legalName:
    process.env.NEXT_PUBLIC_BRAND_LEGAL_NAME ||
    'رشدانه — شبکهٔ اجتماعی کتاب‌خوانی',
  shortName: process.env.NEXT_PUBLIC_BRAND_SHORT_NAME || 'رشدانه',
  tagline:
    process.env.NEXT_PUBLIC_BRAND_TAGLINE ||
    'شبکهٔ اجتماعی کتاب‌خوانی',
  description:
    process.env.NEXT_PUBLIC_BRAND_DESCRIPTION ||
    'شبکهٔ اجتماعی کتاب‌خوانی یکپارچه‌شده در پلتفرم اطلس',
  logo: process.env.NEXT_PUBLIC_BRAND_LOGO || '/assets/media/app/logo.png',
  logoMini:
    process.env.NEXT_PUBLIC_BRAND_LOGO_MINI || '/assets/media/app/logo-mini.png',
} as const

export type Branding = typeof branding
