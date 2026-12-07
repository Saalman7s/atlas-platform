export const branding = {
  name: process.env.NEXT_PUBLIC_BRAND_NAME || 'سامانهٔ یکپارچهٔ بنیاد',
  legalName:
    process.env.NEXT_PUBLIC_BRAND_LEGAL_NAME ||
    'سامانهٔ یکپارچهٔ بنیاد رشد',
  shortName: process.env.NEXT_PUBLIC_BRAND_SHORT_NAME || 'بنیاد',
  tagline:
    process.env.NEXT_PUBLIC_BRAND_TAGLINE ||
    'پلتفرم مدیریت یکپارچهٔ بنیاد',
  description:
    process.env.NEXT_PUBLIC_BRAND_DESCRIPTION ||
    'مدیریت سازمانی و تنوع ماژول‌های بنیاد در یک سامانهٔ مشترک',
  logo: process.env.NEXT_PUBLIC_BRAND_LOGO || '/assets/media/app/logo.png',
  logoMini:
    process.env.NEXT_PUBLIC_BRAND_LOGO_MINI || '/assets/media/app/logo-mini.png',
} as const

export type Branding = typeof branding
