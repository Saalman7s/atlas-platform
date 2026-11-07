// sitemap.xml — تنها صفحه‌ی عمومی اعتبار صفحه‌ی فرود است. پویا به همان دلیل robots.ts.
import type { MetadataRoute } from 'next'
import { getLandingContent } from '@/config/landing'

export const dynamic = 'force-dynamic'

export default function sitemap(): MetadataRoute.Sitemap {
  const { siteUrl } = getLandingContent().seo
  return [{ url: `${siteUrl}/`, changeFrequency: 'monthly', priority: 1 }]
}
