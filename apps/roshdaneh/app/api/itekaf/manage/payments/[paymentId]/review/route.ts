import { NextResponse } from 'next/server'
import { z } from 'zod'
import { getItekafManagerScope } from '@/bonyad/lib/itekaf/access'
import { paymentApprove } from '@/bonyad/lib/clubs/access'
import { reviewCardToCardPayment } from '@/bonyad/lib/payments/card-to-card'

export const runtime = 'nodejs'

const reviewSchema = z.object({
  action: z.enum(['APPROVE', 'REJECT']),
  note: z.string().trim().max(500).optional().default(''),
})

export async function POST(request: Request, context: { params: Promise<{ paymentId: string }> }) {
  const manager = await getItekafManagerScope(paymentApprove)
  if (!manager) return NextResponse.json({ error: 'دسترسی مدیر مجموعه لازم است.' }, { status: 403 })
  const { paymentId } = await context.params
  const parsed = reviewSchema.safeParse(await request.json().catch(() => null))
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message || 'اطلاعات بررسی معتبر نیست.' }, { status: 422 })
  try {
    const result = await reviewCardToCardPayment({
      organizationId: manager.organizationId,
      reviewerId: manager.userId,
      paymentId,
      action: parsed.data.action,
      note: parsed.data.note,
    })
    if (!result.ok) return NextResponse.json({ error: result.error }, { status: result.status })
    return NextResponse.json({ success: true, status: result.status, applicationStatus: result.applicationStatus })
  } catch (error) {
    console.error('[itekaf][card-to-card] review failed', error instanceof Error ? error.name : 'unknown')
    return NextResponse.json({ error: 'ثبت نتیجهٔ بررسی انجام نشد؛ دوباره تلاش کنید.' }, { status: 500 })
  }
}
