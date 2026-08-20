// داشبورد و مسیرهای مدیریتی هرگز نباید ایندکس شوند — پروفایل تأییدنشده هم به همین شکل
// (خودِ صفحه‌ی /vakil/[slug] برای پروفایل غیرمنتشر ۴۰۴ برمی‌گرداند، اینجا فقط دفاع دوم است).
import type { MetadataRoute } from 'next'
import { getSiteUrl } from '@/lib/resume/site'

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: '*',
      allow: '/',
      disallow: ['/dashboard', '/api', '/login', '/reset-password'],
    },
    sitemap: `${getSiteUrl()}/sitemap.xml`,
  }
}
