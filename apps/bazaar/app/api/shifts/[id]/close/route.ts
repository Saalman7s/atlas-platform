// POST /api/shifts/[id]/close — بستن شیفت با مغایرت‌گیری نقد
import { NextRequest, NextResponse } from 'next/server'
import { z } from 'zod'
import { db } from '@/lib/db'
import { jsonError, requireOrgId, requireSession } from '@/lib/api-helpers'
import { computeExpectedCash } from '@/lib/shift/compute-expected-cash'
import { sumRial } from '@/lib/money/decimal'

const closeShiftSchema = z.object({
  countedCash: z.number().int().min(0, 'مبلغ شمارش‌شده نمی‌تواند منفی باشد'),
  note: z.string().trim().optional(),
})

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const user = await requireSession()
  if (!user) return jsonError('دسترسی غیرمجاز', 401)

  const organizationId = await requireOrgId(user)
  if (!organizationId) return jsonError('کاربر به سازمانی متصل نیست', 403)

  const shift = await db.shift.findUnique({ where: { id } })
  if (!shift || shift.organizationId !== organizationId) return jsonError('شیفت یافت نشد', 404)
  if (shift.status === 'CLOSED') return jsonError('این شیفت قبلاً بسته شده است', 409)

  // بستن شیفت: صاحب شیفت یا ADMIN/SUPER_ADMIN
  const isOwner  = shift.openedById === user.id
  const isAdmin  = user.role === 'ADMIN' || user.role === 'SUPER_ADMIN'
  if (!isOwner && !isAdmin) return jsonError('فقط صاحب شیفت یا مدیر می‌تواند آن را ببندد', 403)

  let body: unknown
  try { body = await req.json() } catch { return jsonError('بدنهٔ درخواست نامعتبر است', 400) }

  const parsed = closeShiftSchema.safeParse(body)
  if (!parsed.success) return jsonError(parsed.error.issues[0]?.message ?? 'دادهٔ نامعتبر', 422)

  const { countedCash, note } = parsed.data

  // محاسبهٔ نقد انتظاری: موجودی ابتدایی + پرداخت‌های CASH موفق − استردادهای نقدی
  const [cashPaymentsAgg, cashRefundsAgg] = await Promise.all([
    db.payment.aggregate({
      where: { shiftId: id, method: 'CASH', status: 'SUCCESS' },
      _sum: { amount: true },
    }),
    // مرجوعی‌های تأییدشده در بازهٔ زمانی شیفت — استرداد به مشتری در نقد
    db.salesReturn.aggregate({
      where: {
        organizationId,
        status: 'CONFIRMED',
        confirmedAt: { gte: shift.openedAt },
      },
      _sum: { refundCustomer: true },
    }),
  ])

  const cashPaymentsTotal = sumRial(cashPaymentsAgg._sum.amount)
  const cashRefundsTotal  = sumRial(cashRefundsAgg._sum.refundCustomer)

  const expectedCash = computeExpectedCash({
    openingCash: shift.openingCash,
    cashPaymentsTotal,
    cashRefundsTotal,
  })

  const difference = countedCash - expectedCash

  // اگر اختلاف وجود دارد، توضیح اجباری
  if (difference !== 0 && !note) {
    return jsonError('در صورت وجود مغایرت، توضیح الزامی است', 422)
  }

  const now = new Date()
  const closed = await db.shift.update({
    where: { id },
    data: {
      status: 'CLOSED',
      closedById: user.id,
      closedAt: now,
      countedCash,
      expectedCash,
      difference,
      note: note || null,
    },
    include: {
      openedBy: { select: { id: true, name: true } },
      closedBy: { select: { id: true, name: true } },
    },
  })

  return NextResponse.json({ success: true, data: closed })
}
