// Source: apps/bazaar/app/api/categories/[id]/route.ts (الگوی PATCH/DELETE با محدودهٔ organizationId)
import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { jsonError, requireAdmin, requireOrgId, requireSession } from '@/lib/api-helpers'
import { campaignApiSchema } from '../../../(protected)/price-campaigns/lib/validation'

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await requireSession()
  if (!user) return jsonError('دسترسی غیرمجاز', 401)
  const deny = requireAdmin(user)
  if (deny) return deny

  const organizationId = await requireOrgId(user)
  if (!organizationId) return jsonError('کاربر به سازمانی متصل نیست', 403)

  const { id } = await params
  const existing = await db.priceCampaign.findFirst({ where: { id, organizationId } })
  if (!existing) return jsonError('کمپین یافت نشد', 404)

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

  const campaign = await db.priceCampaign.update({
    where: { id },
    data: {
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

  return NextResponse.json({ success: true, data: campaign })
}

// ⚠️ حذف واقعی، نه غیرفعال‌سازی — بر خلاف الگوی معمول این کدبیس (تأمین‌کننده/دسته که
// حذف را برای جلوگیری از یتیم‌شدن رکورد وابسته مسدود می‌کنند)، کمپین هیچ رکورد وابسته‌ای
// ندارد: InvoiceItem.discountLabel/discountAmount اسنپ‌شات متن/عدد است، نه FK به این مدل.
// خاموش‌کردن هم با PATCH (isActive=false) ممکن است؛ حذف برای کمپین آزمایشی/اشتباه است.
export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await requireSession()
  if (!user) return jsonError('دسترسی غیرمجاز', 401)
  const deny = requireAdmin(user)
  if (deny) return deny

  const organizationId = await requireOrgId(user)
  if (!organizationId) return jsonError('کاربر به سازمانی متصل نیست', 403)

  const { id } = await params
  const existing = await db.priceCampaign.findFirst({ where: { id, organizationId } })
  if (!existing) return jsonError('کمپین یافت نشد', 404)

  await db.priceCampaign.delete({ where: { id } })
  return NextResponse.json({ success: true })
}
