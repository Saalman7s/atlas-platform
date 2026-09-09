// Source: apps/bazaar/app/api/categories/route.ts (الگوی GET/POST + محدودهٔ سازمانی + requireAdmin)
//
// مدیریت کمپین قیمت جشنواره — docs/bazaar/features/price-campaigns.md. ساخت/ویرایش/حذف
// فقط ADMIN/SUPER_ADMIN (requireAdmin)؛ اعمال کمپین در فروش برای هر نقشی کار می‌کند —
// آن مسیر resolveEffectiveDiscount را مستقیم با getOrgCampaigns صدا می‌زند، نه این API.
import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { jsonError, requireAdmin, requireOrgId, requireSession } from '@/lib/api-helpers'
import { campaignApiSchema } from '../../(protected)/price-campaigns/lib/validation'

export async function GET(_req: NextRequest) {
  const user = await requireSession()
  if (!user) return jsonError('دسترسی غیرمجاز', 401)
  const deny = requireAdmin(user)
  if (deny) return deny

  const organizationId = await requireOrgId(user)
  if (!organizationId) return jsonError('کاربر به سازمانی متصل نیست', 403)

  // بدون صفحه‌بندی — تعداد کمپین‌های هر سازمان کم است (چند تا در سال)
  const items = await db.priceCampaign.findMany({
    where: { organizationId },
    orderBy: { startsAt: 'desc' },
  })

  return NextResponse.json({ success: true, data: { items } })
}

export async function POST(req: NextRequest) {
  const user = await requireSession()
  if (!user) return jsonError('دسترسی غیرمجاز', 401)
  const deny = requireAdmin(user)
  if (deny) return deny

  const organizationId = await requireOrgId(user)
  if (!organizationId) return jsonError('کاربر به سازمانی متصل نیست', 403)

  let body: unknown
  try {
    body = await req.json()
  } catch {
    return jsonError('بدنهٔ درخواست نامعتبر است', 400)
  }

  const parsed = campaignApiSchema.safeParse(body)
  if (!parsed.success) return jsonError(parsed.error.issues[0]?.message ?? 'دادهٔ نامعتبر', 422)
  const data = parsed.data

  const startsAt = new Date(data.startsAt)
  if (Number.isNaN(startsAt.getTime())) return jsonError('تاریخ شروع نامعتبر است', 422)
  let endsAt: Date | null = null
  if (data.endsAt) {
    endsAt = new Date(data.endsAt)
    if (Number.isNaN(endsAt.getTime())) return jsonError('تاریخ پایان نامعتبر است', 422)
    if (endsAt < startsAt) return jsonError('تاریخ پایان نمی‌تواند قبل از تاریخ شروع باشد', 422)
  }

  if (data.categoryIds.length > 0) {
    const count = await db.category.count({ where: { organizationId, id: { in: data.categoryIds } } })
    if (count !== data.categoryIds.length) return jsonError('یک یا چند دسته یافت نشد', 422)
  }

  const campaign = await db.priceCampaign.create({
    data: {
      organizationId,
      title: data.title,
      percent: data.percent,
      roundStep: data.roundStep,
      charmDelta: data.charmDelta,
      startsAt,
      endsAt,
      isActive: data.isActive,
      categoryIds: data.categoryIds,
    },
  })

  return NextResponse.json({ success: true, data: campaign }, { status: 201 })
}
