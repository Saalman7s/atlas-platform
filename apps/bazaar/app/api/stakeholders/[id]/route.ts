// فاز ۱۷ گام ۴ — ویرایش ذی‌نفع.
import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { db } from '@/lib/db'
import { jsonError, requireAdmin, requireOrgId, requireSession } from '@/lib/api-helpers'
import { sumRial } from '@/lib/money/decimal'

const updateSchema = z.object({
  name: z.string().trim().min(1, 'نام ذی‌نفع الزامی است').optional(),
  kind: z.enum(['PARTNER', 'INVESTOR']).optional(),
  managementSharePercent: z.number().int().min(0).max(100).optional(),
  title: z.string().trim().nullable().optional(),
  phone: z.string().trim().nullable().optional(),
  userId: z.string().trim().nullable().optional(),
  isActive: z.boolean().optional(),
})

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await requireSession()
  if (!user) return jsonError('دسترسی غیرمجاز', 401)
  const deny = requireAdmin(user)
  if (deny) return deny

  const organizationId = await requireOrgId(user)
  if (!organizationId) return jsonError('کاربر به سازمانی متصل نیست', 403)

  const { id } = await params
  const existing = await db.stakeholder.findFirst({
    where: { id, organizationId },
    select: { id: true, kind: true },
  })
  if (!existing) return jsonError('ذی‌نفع یافت نشد', 404)

  let body: unknown
  try {
    body = await req.json()
  } catch {
    return jsonError('بدنهٔ درخواست نامعتبر است', 400)
  }

  const parsed = updateSchema.safeParse(body)
  if (!parsed.success) return jsonError(parsed.error.issues[0]?.message ?? 'دادهٔ نامعتبر', 422)
  const data = parsed.data

  const userId = data.userId === undefined ? undefined : data.userId?.trim() || null
  if (userId) {
    const linked = await db.user.findFirst({ where: { id: userId, organizationId }, select: { id: true } })
    if (!linked) return jsonError('کاربر انتخاب‌شده در این سازمان یافت نشد', 404)
  }

  const kind = data.kind ?? existing.kind

  const stakeholder = await db.stakeholder.update({
    where: { id },
    data: {
      ...(data.name ? { name: data.name } : {}),
      ...(data.kind ? { kind: data.kind } : {}),
      // همان قاعدهٔ POST: سرمایه‌گذار سهم مدیریت ندارد. اگر شریک به سرمایه‌گذار تبدیل
      // شود، درصد قبلی‌اش هم باید صفر شود وگرنه یک عدد یتیم در فرمول گام ۵ می‌ماند.
      ...(kind === 'INVESTOR'
        ? { managementSharePercent: 0 }
        : data.managementSharePercent !== undefined
          ? { managementSharePercent: data.managementSharePercent }
          : {}),
      ...(data.title !== undefined ? { title: data.title?.trim() || null } : {}),
      ...(data.phone !== undefined ? { phone: data.phone?.trim() || null } : {}),
      ...(userId !== undefined ? { userId } : {}),
      ...(data.isActive !== undefined ? { isActive: data.isActive } : {}),
    },
  })

  const sum = await db.capitalMove.aggregate({
    where: { organizationId, stakeholderId: id },
    _sum: { amount: true },
  })

  return NextResponse.json({
    success: true,
    data: { ...stakeholder, capitalBalance: sumRial(sum._sum.amount) },
  })
}
