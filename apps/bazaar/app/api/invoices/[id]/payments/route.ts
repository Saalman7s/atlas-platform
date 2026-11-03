// POST /api/invoices/[id]/payments — ثبت پرداخت(ها) برای یک فاکتور تأییدشده
// GET  /api/invoices/[id]/payments — خواندن پرداخت‌های ثبت‌شده
import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { db } from '@/lib/db'
import { getOrgFilter, jsonError, requireOrgId, requireSession } from '@/lib/api-helpers'
import { formatMoney, resolveMoneyDisplay } from '@/lib/money/display'
import { ensureOpenShift } from '@/lib/shift/ensure-open-shift'

const paymentRowSchema = z.object({
  method:      z.enum(['CASH', 'CARD_READER', 'CARD_TRANSFER']),
  amount:      z.number().int().positive('مبلغ پرداخت باید مثبت باشد'),
  terminalRef: z.string().trim().optional(),
  cardMask:    z.string().trim().optional(),
})

const paymentsCreateSchema = z.object({
  payments: z.array(paymentRowSchema).min(1, 'حداقل یک پرداخت الزامی است'),
})

export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const user = await requireSession()
  if (!user) return jsonError('دسترسی غیرمجاز', 401)
  const organizationId = await getOrgFilter(user)
  if (!organizationId) return jsonError('کاربر به سازمانی متصل نیست', 403)

  const invoice = await db.invoice.findUnique({ where: { id } })
  if (!invoice || invoice.organizationId !== organizationId) return jsonError('فاکتور یافت نشد', 404)

  const payments = await db.payment.findMany({
    where: { invoiceId: id },
    orderBy: { createdAt: 'asc' },
  })

  return NextResponse.json({ success: true, data: payments })
}

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const user = await requireSession()
  if (!user) return jsonError('دسترسی غیرمجاز', 401)

  const organizationId = await requireOrgId(user)
  if (!organizationId) return jsonError('کاربر به سازمانی متصل نیست', 403)

  const invoice = await db.invoice.findUnique({ where: { id } })
  if (!invoice || invoice.organizationId !== organizationId) return jsonError('فاکتور یافت نشد', 404)
  if (invoice.status !== 'CONFIRMED') return jsonError('فقط فاکتور تأییدشده پرداخت می‌پذیرد', 422)

  // شیفت خودکار است (۱۴۰۵/۰۶/۱۲): اگر باز نبود همین‌جا باز می‌شود و شیفت جامانده از
  // روز قبل در پایان روزِ خودش بسته می‌شود. پرداخت دیگر به‌خاطر نبودِ شیفت رد نمی‌شود —
  // سر صندوق، رد کردن پول مشتری بدترین حالت ممکن است.
  const activeShift = await db.$transaction((tx) =>
    ensureOpenShift(tx, { organizationId, userId: user.id }),
  )

  // جلوگیری از پرداخت دوگانه
  const existing = await db.payment.count({ where: { invoiceId: id, status: 'SUCCESS' } })
  if (existing > 0) return jsonError('این فاکتور قبلاً پرداخت شده است', 409)

  // فاز ۱۱: تراکنش کارتخوانی که هنوز نتیجه‌اش معلوم نیست نباید با یک پرداخت دستی
  // پوشانده شود — ممکن است پول واقعاً کسر شده باشد. تصمیمش با آدم است.
  const unresolved = await db.payment.count({
    where: { invoiceId: id, status: { in: ['PENDING', 'UNKNOWN', 'TIMEOUT'] } },
  })
  if (unresolved > 0) {
    return jsonError(
      'این فاکتور یک تراکنش کارتخوان با نتیجهٔ نامعلوم دارد. اول وضعیت آن را روی دستگاه بررسی و در صفحهٔ فاکتور تعیین تکلیف کنید.',
      409,
    )
  }

  let body: unknown
  try { body = await req.json() } catch { return jsonError('بدنهٔ درخواست نامعتبر است', 400) }

  const parsed = paymentsCreateSchema.safeParse(body)
  if (!parsed.success) return jsonError(parsed.error.issues[0]?.message ?? 'دادهٔ نامعتبر', 422)

  // قید اصلی: مجموع پرداخت‌ها = سهم مشتری (Invoice.customerAmount).
  //
  // فاز ۱۵ — استثنای گرد کردن نقدی: اگر فروشگاه گرد کردن را روشن کرده باشد و یکی از
  // پرداخت‌ها نقدی باشد، اختلاف تا نصف مضرب پذیرفته می‌شود (همان «سرک» واقعی صندوق).
  // مبلغ خود فاکتور دست‌نخورده می‌ماند؛ فقط مبلغ نقدِ دریافتی گرد شده است.
  const org = await db.organization.findUnique({
    where: { id: organizationId },
    select: { cashRoundingStep: true, displayTomanInsteadOfRial: true, tomanDisplayScope: true },
  })
  const step = org?.cashRoundingStep ?? 0
  const hasCash = parsed.data.payments.some((p) => p.method === 'CASH')
  const tolerance = hasCash && step > 1 ? Math.floor(step / 2) : 0

  const total = parsed.data.payments.reduce((s, p) => s + p.amount, 0)
  if (Math.abs(total - invoice.customerAmount) > tolerance) {
    const display = resolveMoneyDisplay(org ?? { displayTomanInsteadOfRial: false, tomanDisplayScope: 'INVOICE_AND_PRINT' }, 'SCREEN')
    return jsonError(
      `مجموع پرداخت‌ها (${formatMoney(total, display)}) باید برابر سهم مشتری (${formatMoney(invoice.customerAmount, display)}) باشد`,
      422,
    )
  }

  const created = await db.payment.createMany({
    data: parsed.data.payments.map((p) => ({
      organizationId,
      invoiceId: id,
      method:      p.method,
      amount:      p.amount,
      status:      'SUCCESS' as const,
      terminalRef: p.terminalRef || null,
      cardMask:    p.cardMask    || null,
      shiftId:     activeShift.id,
      createdById: user.id,
    })),
  })

  return NextResponse.json({ success: true, data: { count: created.count } }, { status: 201 })
}
