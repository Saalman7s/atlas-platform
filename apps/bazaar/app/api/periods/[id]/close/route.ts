// فاز ۱۷ گام ۵ — بستن قطعی یک دورهٔ مالی (سند §۵-۴).
//
// همهٔ منطق در lib/periods/close-period.ts (یک $transaction، قفل مشورتی اول، preflight
// دوباره، claim خوش‌بینانهٔ OPEN→CLOSED، اسنپ‌شات، حرکت‌های سرمایه). این‌جا فقط session/
// نقش/ورودی و نگاشت خطا به کد HTTP — دقیقاً الگوی catch بلاک
// app/api/purchase-invoices/[id]/confirm/route.ts.
import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { jsonError, requireAdmin, requireOrgId, requireSession } from '@/lib/api-helpers'
import { db } from '@/lib/db'
import { closePeriod, PeriodPreflightFailedError } from '@/lib/periods/close-period'
import { NoActiveStakeholdersError } from '@/lib/capital/profit-split'

const closeBodySchema = z
  .object({
    settlement: z.enum(['RETAINED', 'PAID']).optional(),
    paymentMethod: z.enum(['CASH', 'CARD_TRANSFER', 'CARD_READER']).optional(),
  })
  .optional()

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await requireSession()
  if (!user) return jsonError('دسترسی غیرمجاز', 401)
  const deny = requireAdmin(user)
  if (deny) return deny

  const organizationId = await requireOrgId(user)
  if (!organizationId) return jsonError('کاربر به سازمانی متصل نیست', 403)

  let rawBody: unknown = undefined
  const text = await req.text()
  if (text.trim().length > 0) {
    try {
      rawBody = JSON.parse(text)
    } catch {
      return jsonError('بدنهٔ درخواست نامعتبر است', 400)
    }
  }
  const parsed = closeBodySchema.safeParse(rawBody)
  if (!parsed.success) return jsonError(parsed.error.issues[0]?.message ?? 'دادهٔ نامعتبر', 422)

  const { id } = await params
  const existing = await db.accountingPeriod.findFirst({ where: { id, organizationId } })
  if (!existing) return jsonError('دورهٔ مالی یافت نشد', 404)
  if (existing.status !== 'OPEN') return jsonError('این دوره قبلاً بسته شده است', 409)

  try {
    const { period } = await closePeriod(db, {
      periodId: id,
      organizationId,
      actorId: user.id,
      settlement: parsed.data?.settlement,
      paymentMethod: parsed.data?.paymentMethod,
    })

    return NextResponse.json({ success: true, data: period })
  } catch (err) {
    if (err instanceof PeriodPreflightFailedError) {
      return NextResponse.json(
        { success: false, error: 'بستن دوره رد شد — پیش‌شرط‌ها برآورده نیست', findings: err.findings },
        { status: 422 },
      )
    }
    if (err instanceof NoActiveStakeholdersError) {
      return jsonError(
        'این سازمان ماژول سرمایه را روشن کرده ولی هیچ ذی‌نفع فعالی ندارد — پیش از بستن دوره، شریک یا سرمایه‌گذار را در «ذی‌نفعان و سرمایه» تعریف یا فعال کنید',
        422,
      )
    }
    const message = (err as Error).message
    if (message === 'ALREADY_CLOSED') return jsonError('این دوره قبلاً بسته شده است', 409)
    if (message === 'PERIOD_NOT_FOUND') return jsonError('دورهٔ مالی یافت نشد', 404)
    if (message === 'ORGANIZATION_NOT_FOUND') return jsonError('سازمان یافت نشد', 404)
    if ((err as { code?: string }).code === 'P2002') {
      return jsonError('توزیع سود این دوره قبلاً ثبت شده است — این دوره باید درست بازگشایی شود', 409)
    }
    throw err
  }
}
