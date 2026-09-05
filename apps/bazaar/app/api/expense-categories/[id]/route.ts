// فاز ۱۷ گام ۲ — ویرایش دستهٔ هزینه.
import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { db } from '@/lib/db'
import { jsonError, requireAdmin, requireOrgId, requireSession } from '@/lib/api-helpers'
import { EXPENSE_STAGE_VALUES, expenseKindForStage } from '@/lib/costing/expense-stage'

// 🔴 `kind` عمداً این‌جا نیست: تابع محضِ `stage` است و فقط از آن مشتق می‌شود.
const updateSchema = z.object({
  name: z.string().trim().min(1, 'نام دسته الزامی است').optional(),
  stage: z.enum(EXPENSE_STAGE_VALUES).optional(),
  parentId: z.string().trim().nullable().optional(),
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
    select: { id: true, kind: true, stage: true, _count: { select: { expenseDocs: true } } },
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

  // ⚠️ عوض‌کردن مرحلهٔ یک دستهٔ استفاده‌شده — وقتی `kind` را هم عوض کند — یعنی همهٔ
  // هزینه‌های گذشتهٔ آن دسته یک‌شبه معنای حسابداری‌شان برمی‌گردد، بدون اینکه سرشکن‌های
  // ثبت‌شده تغییر کنند. تمام‌شده و سود هر دو غلط می‌شوند و هیچ ردی هم نمی‌ماند. دستهٔ
  // اشتباه باید غیرفعال و دستهٔ تازه ساخته شود.
  //
  // ⚠️ جابه‌جایی **داخل** یک kind آزاد است (مثلاً PURCHASE → PACKAGING): سرشکن‌های
  // ثبت‌شده دست‌نخورده معتبر می‌مانند و فقط گروه‌بندی گزارش دقیق‌تر می‌شود.
  const nextStage = parsed.data.stage
  if (
    nextStage &&
    expenseKindForStage(nextStage) !== existing.kind &&
    existing._count.expenseDocs > 0
  ) {
    return jsonError(
      'مرحلهٔ دسته‌ای که هزینه‌ای به آن ثبت شده طوری قابل تغییر نیست که رفتار حسابداری‌اش عوض شود — دستهٔ جدید بسازید',
      409,
    )
  }

  const parentId = parsed.data.parentId === undefined ? undefined : parsed.data.parentId?.trim() || null
  if (parentId) {
    if (parentId === id) return jsonError('دسته نمی‌تواند مادرِ خودش باشد', 422)
    const parent = await db.expenseCategory.findFirst({
      where: { id: parentId, organizationId },
      select: { id: true, parentId: true },
    })
    if (!parent) return jsonError('دستهٔ مادر یافت نشد', 404)
    // سلسله‌مراتب عمداً فقط **دو سطح** است: مادر و فرزند. درخت عمیق‌تر یعنی گزارش باید
    // بازگشتی جمع بزند و هیچ‌کدام از نمونه‌های سعید هم به آن نیاز نداشت.
    if (parent.parentId) return jsonError('سلسله‌مراتب دستهٔ هزینه بیش از دو سطح نمی‌شود', 422)
  }

  const category = await db.expenseCategory.update({
    where: { id },
    data: {
      ...(parsed.data.name !== undefined ? { name: parsed.data.name } : {}),
      ...(parsed.data.isActive !== undefined ? { isActive: parsed.data.isActive } : {}),
      ...(parentId !== undefined ? { parentId } : {}),
      // kind همیشه همراه stage و از روی آن — هرگز جدا
      ...(nextStage ? { stage: nextStage, kind: expenseKindForStage(nextStage) } : {}),
    },
  })

  return NextResponse.json({ success: true, data: category })
}
