// خواندن کمپین‌های یک سازمان از دیتابیس — جدا از resolve-effective-discount.ts (که خالص
// است) چون این‌جا Prisma وارد می‌شود؛ همان مرز .server که resolve-pricing.server.ts دارد.
//
// همهٔ کمپین‌های سازمان خوانده می‌شوند، نه فقط «فعال طبق فیلتر SQL» — تعداد کمپین‌های هر
// سازمان کم است (چند تا در سال)، و فیلتر isActive/تاریخ در resolveEffectiveDiscount با
// «الان»ِ همان لحظه انجام می‌شود تا سرور همیشه مرجع باشد، نه کلاینت.
import { db } from '@/lib/db'
import type { CampaignForMatching } from './resolve-effective-discount'

export async function getOrgCampaigns(organizationId: string): Promise<CampaignForMatching[]> {
  return db.priceCampaign.findMany({
    where: { organizationId },
    select: {
      id: true,
      title: true,
      percent: true,
      roundStep: true,
      charmDelta: true,
      startsAt: true,
      endsAt: true,
      isActive: true,
      categoryIds: true,
      createdAt: true,
    },
  })
}
