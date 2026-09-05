// فاز ۱۳ — ویرایش سازمان (فعال/غیرفعال، نام، ماژول‌ها). فقط SUPER_ADMIN.
import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { db } from '@/lib/db'
import { jsonError, requireSession, requireSuperAdmin } from '@/lib/api-helpers'

const orgSelect = {
  id: true,
  name: true,
  slug: true,
  isActive: true,
  featureSponsor: true,
  featureExhibition: true,
  featureCapital: true,
  createdAt: true,
} as const

const patchSchema = z.object({
  name: z.string().trim().min(2, 'نام سازمان حداقل ۲ کاراکتر').optional(),
  isActive: z.boolean().optional(),
  featureSponsor: z.boolean().optional(),
  featureExhibition: z.boolean().optional(),
  featureCapital: z.boolean().optional(),
})

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const user = await requireSession()
  if (!user) return jsonError('دسترسی غیرمجاز', 401)
  const deny = requireSuperAdmin(user)
  if (deny) return deny

  let body: unknown
  try {
    body = await req.json()
  } catch {
    return jsonError('بدنهٔ درخواست نامعتبر است', 400)
  }

  const parsed = patchSchema.safeParse(body)
  if (!parsed.success) return jsonError(parsed.error.issues[0]?.message ?? 'دادهٔ نامعتبر', 422)

  const existing = await db.organization.findUnique({ where: { id }, select: { id: true } })
  if (!existing) return jsonError('سازمان یافت نشد', 404)

  // ⚠️ غیرفعال کردن سازمانی که همین‌الان «سازمان فعال» سوپرادمین است چیزی را خراب
  // نمی‌کند: resolveActiveOrganizationId در api-helpers خودش isActive را چک می‌کند و
  // در صورت غیرفعال بودن به سازمان خانگی کاربر برمی‌گردد.
  const updated = await db.organization.update({
    where: { id },
    data: parsed.data,
    select: orgSelect,
  })

  console.log('[organizations] ویرایش سازمان', { by: user.id, org: id, changes: parsed.data, at: new Date().toISOString() })

  return NextResponse.json({ success: true, data: updated })
}
