// Source: apps/bazaar/app/api/book-sets/[id]/route.ts (فاز ۲۴ کارت ۴) — همان الگوی
// $transaction برای «یکی و فقط یکی»، این‌جا برای isActive (دورهٔ جاری) و مقید به
// bookSetId (نه organizationId، چون دو دفتر همان سازمان هرکدام دورهٔ جاری خودشان را دارند).
//
// ⚠️ عمداً فقط یک فیلد قابل تغییر است: isActive=true. این کارت منطق بستن/بازگشایی دوره
// را طراحی نمی‌کند (ت۱۰ در docs/bazaar/tasks/phase-24/PACK.md) — status/closedAt این‌جا
// دست نمی‌خورند و هیچ‌جای این فایل آن‌ها را نمی‌نویسد. گام ۸ این PATCH را گسترش می‌دهد،
// از نو نمی‌سازد.
import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { db } from '@/lib/db'
import { jsonError, requireAdmin, requireBookSetId, requireOrgId, requireSession } from '@/lib/api-helpers'

const setCurrentFiscalYearSchema = z.object({
  isActive: z.boolean().refine((v) => v === true, 'فقط انتخاب دورهٔ جاری (isActive: true) از این مسیر مجاز است'),
})

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await requireSession()
  if (!user) return jsonError('دسترسی غیرمجاز', 401)
  const deny = requireAdmin(user)
  if (deny) return deny

  const organizationId = await requireOrgId(user)
  if (!organizationId) return jsonError('کاربر به سازمانی متصل نیست', 403)

  const bookSetId = await requireBookSetId(user)
  if (!bookSetId) return jsonError('این سازمان هنوز هیچ دفتری ندارد', 409)

  const { id } = await params
  const existing = await db.fiscalYear.findFirst({ where: { id, organizationId, bookSetId } })
  if (!existing) return jsonError('دورهٔ مالی یافت نشد', 404)

  let body: unknown
  try {
    body = await req.json()
  } catch {
    return jsonError('بدنهٔ درخواست نامعتبر است', 400)
  }

  const parsed = setCurrentFiscalYearSchema.safeParse(body)
  if (!parsed.success) return jsonError(parsed.error.issues[0]?.message ?? 'دادهٔ نامعتبر', 422)

  if (existing.isActive) {
    return NextResponse.json({ success: true, data: existing })
  }

  const fiscalYear = await db.$transaction(async (tx) => {
    await tx.fiscalYear.updateMany({ where: { bookSetId, isActive: true }, data: { isActive: false } })
    return tx.fiscalYear.update({ where: { id }, data: { isActive: true } })
  })

  return NextResponse.json({ success: true, data: fiscalYear })
}
