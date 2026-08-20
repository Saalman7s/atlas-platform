// Source: apps/onboarding-uzify/app/sitemap.ts (الگو) — دیتا داینامیک از پروفایل‌های منتشرشده
import type { MetadataRoute } from 'next'
import { db } from '@/lib/db'
import { getSiteUrl, profileUrl } from '@/lib/resume/site'

// دیتابیس‌محور است — نباید در build-time prerender شود (در محیط build واقعاً به DB
// وصل نیست)؛ در runtime تولید می‌شود تا همیشه لیست پروفایل‌های منتشرشده‌ی واقعی را بدهد.
export const dynamic = 'force-dynamic'

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const profiles = await db.lawyerProfile.findMany({
    where: { status: 'PUBLISHED' },
    select: { slug: true, updatedAt: true },
  })

  return [
    {
      url: getSiteUrl(),
      lastModified: new Date(),
      changeFrequency: 'weekly',
      priority: 1,
    },
    ...profiles.map((p) => ({
      url: profileUrl(p.slug),
      lastModified: p.updatedAt,
      changeFrequency: 'weekly' as const,
      priority: 0.8,
    })),
  ]
}
