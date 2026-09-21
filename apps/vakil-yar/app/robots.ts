// داشبورد و مسیرهای مدیریتی هرگز نباید ایندکس شوند — پروفایل تأییدنشده هم به همین شکل
// (خودِ صفحه‌ی /vakil/[slug] برای پروفایل غیرمنتشر ۴۰۴ برمی‌گرداند، اینجا فقط دفاع دوم است).
import type { MetadataRoute } from 'next'
import { getSiteUrl } from '@/lib/resume/site'

// ⚠️ بدون این، Next این مسیر را در build استاتیک می‌کند و `getSiteUrl()` مقدار زمان
// build را بیک می‌کند — روی استقرار pve1 نتیجه‌اش `Sitemap: http://localhost:3009/...`
// بود، چون `NEXTAUTH_URL` فقط در runtime روی سرور ست است. همان دلیلی که
// `app/sitemap.ts` هم force-dynamic دارد.
export const dynamic = 'force-dynamic'

export default function robots(): MetadataRoute.Robots {
  // استقرار موقت (زیردامنه‌ی نمایشی) نباید ایندکس شود، وگرنه با دامنه‌ی نهایی
  // محتوای تکراری می‌سازد و بعد از مهاجرت یک هاست مرده در ایندکس گوگل می‌ماند.
  // لایه‌ی دوم این تصمیم هدر `X-Robots-Tag` روی reverse proxy است.
  if (process.env.SITE_NOINDEX === '1') {
    return {
      rules: { userAgent: '*', disallow: '/' },
    }
  }

  return {
    rules: {
      userAgent: '*',
      allow: '/',
      disallow: ['/dashboard', '/api', '/login', '/reset-password'],
    },
    sitemap: `${getSiteUrl()}/sitemap.xml`,
  }
}
