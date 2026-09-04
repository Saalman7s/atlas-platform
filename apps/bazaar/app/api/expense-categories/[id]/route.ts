// فاز ۱۷ گام ۲ — ویرایش دستهٔ هزینه.
import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { db } from '@/lib/db'
import { jsonError, requireAdmin, requireOrgId, requireSession } from '@/lib/api-helpers'

const updateSchema = z.object({
  name: z.string().trim().min(1, 'نام دسته الزامی است').optional(),
  kind: z.enum(['PRODUCT_COST', 'PERIOD_COST']).optional(),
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
  const existing = await db.expenseCategory.findFirst({
    where: { id, organizationId },
    select: { id: true, kind: true, _count: { select: { expenseDocs: true } } },
  })
  if (!existing) return jsonError('دستهٔ هزینه یافت نشد', 404)

  let body: unknown
  try {
    body = await req.json()
  } catch {
    return jsonError('بدنهٔ درخواست نامعتبر است', 400)
  }

  const parsed = updateSchema.safeParse(body)
  if (!parsed.success) return jsonError(parsed.error.issues[0]?.message ?? 'دادهٔ نامعتبر', 422)

  // ⚠️ عوض‌کردن `kind` یک دستهٔ استفاده‌شده یعنی همهٔ هزینه‌های گذشتهٔ آن دسته یک‌شبه
  // معنای حسابداری‌شان عوض می‌شود، بدون اینکه سرشکن‌های ثبت‌شده تغییر کنند — تمام‌شده و
  // سود هر دو غلط می‌شوند و هیچ ردی هم نمی‌ماند. دستهٔ اشتباه باید غیرفعال و دستهٔ تازه
  // ساخته شود.
  if (parsed.data.kind && parsed.data.kind !== existing.kind && existing._count.expenseDocs > 0) {
    return jsonError('نوع دسته‌ای که هزینه‌ای به آن ثبت شده قابل تغییر نیست — دستهٔ جدید بسازید', 409)
  }

  const category = await db.expenseCategory.update({
    where: { id },
    data: parsed.data,
  })

  return NextResponse.json({ success: true, data: category })
}
