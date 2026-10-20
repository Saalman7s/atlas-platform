// فاز ۱۷ گام ۵ — جزئیات یک دورهٔ مالی، و ویرایش محدود آن.
//
// ق۷/۱۴: 🔴 این مسیر هیچ فیلدی را که وضعیت یا اسنپ‌شات منجمد را تکان بدهد نمی‌پذیرد —
// نه `status`، نه `closedAt/closedById`، نه ستون‌های بازگشایی، نه خودِ اسنپ‌شات. تنها
// راه `CLOSED → OPEN` کارت ۱۵ (`POST …/reopen`) است، نه این‌جا.
//
// امروز هیچ فیلد کاربرپسندی روی AccountingPeriod نیست (نه note، نه title) — پس
// `ALLOWED_PATCH_FIELDS` عمداً خالی است. این یک پیاده‌سازی ناقص نیست: PATCH به‌جای
// این‌که نبود نیازش را با نساختن مسیر پوشش بدهد، مسیر را با یک **فهرست‌سفید خالی**
// می‌سازد — اگر فردا فیلدی قابل‌ویرایش اضافه شود (مثلاً note)، فقط اسمش به این فهرست
// اضافه می‌شود؛ تا آن لحظه هر بدنه‌ای رد می‌شود، نه پذیرفته و نادیده گرفته.
import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { jsonError, requireAdmin, requireOrgId, requireSession } from '@/lib/api-helpers'

/** فیلدهای قابل‌ویرایش روی یک دورهٔ OPEN — امروز خالی (بالا را بخوانید). */
const ALLOWED_PATCH_FIELDS: readonly string[] = []

export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await requireSession()
  if (!user) return jsonError('دسترسی غیرمجاز', 401)
  const deny = requireAdmin(user)
  if (deny) return deny

  const organizationId = await requireOrgId(user)
  if (!organizationId) return jsonError('کاربر به سازمانی متصل نیست', 403)

  const { id } = await params
  const period = await db.accountingPeriod.findFirst({
    where: { id, organizationId },
    include: {
      distributions: { include: { stakeholder: { select: { id: true, name: true } } } },
      capitalMoves: { include: { stakeholder: { select: { id: true, name: true } } } },
      // فاز ۲۱ کارت ۳۲ (ق۱۲ بند ۳) — فقط برای ساختن depreciationApproval زیر؛ خودِ این
      // رابطه در پاسخ نمایش داده نمی‌شود (duplicate با depreciationApproval).
      depreciationApprovedBy: { select: { name: true } },
    },
  })
  if (!period) return jsonError('دورهٔ مالی یافت نشد', 404)

  const { depreciationApprovedBy, ...periodFields } = period

  return NextResponse.json({
    success: true,
    data: {
      ...periodFields,
      // ق۱۲ بند ۳/۴ب — کارت ۳۳ این را به دیالوگ بازگشایی («تأیید … پاک می‌شود») و به
      // coverage.approval بلوک سود دوره می‌دهد. برای دورهٔ باز همیشه null — بازگشایی
      // هر دو ستون را NULL می‌کند (reopen-period.ts، clearDepreciationApproval)، پس
      // این‌جا هیچ شاخهٔ جدایی برای OPEN لازم نیست.
      depreciationApproval: periodFields.depreciationApprovedAt
        ? {
            approvedAt: periodFields.depreciationApprovedAt,
            approvedByName: depreciationApprovedBy?.name ?? null,
          }
        : null,
    },
  })
}

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await requireSession()
  if (!user) return jsonError('دسترسی غیرمجاز', 401)
  const deny = requireAdmin(user)
  if (deny) return deny

  const organizationId = await requireOrgId(user)
  if (!organizationId) return jsonError('کاربر به سازمانی متصل نیست', 403)

  const { id } = await params
  const period = await db.accountingPeriod.findFirst({ where: { id, organizationId } })
  if (!period) return jsonError('دورهٔ مالی یافت نشد', 404)

  // ق۷: دورهٔ بسته‌شده هیچ ویرایشی نمی‌پذیرد — راه بازگشایی فقط کارت ۱۵ است.
  if (period.status !== 'OPEN') {
    return jsonError('این دوره بسته شده است و قابل ویرایش نیست', 409)
  }

  let body: unknown
  try {
    body = await req.json()
  } catch {
    return jsonError('بدنهٔ درخواست نامعتبر است', 400)
  }

  if (typeof body !== 'object' || body === null) return jsonError('بدنهٔ درخواست نامعتبر است', 400)

  const bodyKeys = Object.keys(body as Record<string, unknown>)
  const rejectedField = bodyKeys.find((key) => !ALLOWED_PATCH_FIELDS.includes(key))
  if (rejectedField || bodyKeys.length === 0) {
    return jsonError(
      ALLOWED_PATCH_FIELDS.length === 0
        ? 'این دوره هیچ فیلد قابل‌ویرایشی ندارد'
        : `فیلد «${rejectedField}» قابل ویرایش نیست`,
      422,
    )
  }

  // بدنه خالی از فیلد مجاز هم به بالا رد شد؛ این‌جا فقط برای کامل‌بودن منطق می‌ماند —
  // با ALLOWED_PATCH_FIELDS خالی هرگز به این خط نمی‌رسیم.
  return jsonError('این دوره هیچ فیلد قابل‌ویرایشی ندارد', 422)
}
