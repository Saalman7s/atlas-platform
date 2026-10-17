// robots.txt — فقط صفحه‌ی فرود (`/`) عمداً ایندکس‌شونده است؛ پنل، API و مسیرهای ورود/ثبت‌نام نه.
// پویا: نشانی سایت از env در زمان اجرا (config/landing.ts) — یک image برای هر استقرار تعاونی.
import type { MetadataRoute } from 'next'
import { getLandingContent } from '@/config/landing'

export const dynamic = 'force-dynamic'

export default function robots(): MetadataRoute.Robots {
  const { siteUrl } = getLandingContent().seo
  return {
    rules: [{ userAgent: '*', allow: '/', disallow: ['/dashboard', '/api', '/login', '/register', '/reset-password', '/error'] }],
    sitemap: `${siteUrl}/sitemap.xml`,
    host: siteUrl,
  }
}
