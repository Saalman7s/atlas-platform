/**
 * تطبیق دوره‌ای پرداخت‌های PENDING (الگو: apps/etebar/lib/shares/zibal-reconcile.ts).
 *
 * چرا لازم است: اگر کاربر از درگاه برگردد ولی callback نرسد (بستن مرورگر، قطع شبکه، رستارت سرور)
 * ردیف برای همیشه PENDING می‌ماند و کاربر «در انتظار» می‌بیند. این job با inquiry رایگان وضعیت را
 * می‌پرسد و فقط در حالت پرداخت‌شده `verify` می‌زند (تسویه) — دقیقاً همان مسیر callback.
 *
 * مکانیزم: `apps/roshdaneh/instrumentation.ts` (هوک رسمی Next.js، بدون وابستگی تازه).
 * قفل درون‌فرایندی جلوی تیک هم‌زمان را می‌گیرد.
 */
import { inquiryZibalPayment, verifyZibalPayment } from '@aatilis/zibal'
import { db } from '@/bonyad/lib/db'
import { finalizePaymentTransaction } from './finalize'
import { classifyInquiryStatus } from './reconcile-policy'

export const RECONCILE_INTERVAL_MS = 5 * 60 * 1000
/** ردیف تازه‌ای که کاربر همین حالا در درگاه است را رقابت نکن. */
export const RECONCILE_MIN_AGE_MS = 5 * 60 * 1000
/** مهلت نشست پرداخت زیبال (۳۰ دقیقه) — بعد از آن، status=-1 دیگر تکمیل نمی‌شود. */
export const ZIBAL_SESSION_LIFETIME_MS = 30 * 60 * 1000

let reconcileRunning = false

async function reconcileOne(
  transaction: { trackId: string; createdAt: Date },
  now: number,
): Promise<'paid' | 'failed' | 'wait' | 'error'> {
  const inquiry = await inquiryZibalPayment(transaction.trackId)
  if (!inquiry.ok) {
    console.warn(`[payments-reconcile] inquiry error trackId=${transaction.trackId}`)
    return 'error'
  }

  const action = classifyInquiryStatus(
    inquiry.status,
    now - transaction.createdAt.getTime(),
    ZIBAL_SESSION_LIFETIME_MS,
  )
  if (action === 'WAIT') return 'wait'

  if (action === 'MARK_FAILED') {
    const outcome = await finalizePaymentTransaction({
      trackId: transaction.trackId,
      paid: false,
      gatewayStatus: inquiry.status ?? null,
    })
    return outcome === 'FAILED' || outcome === 'ALREADY_PAID' ? 'failed' : 'wait'
  }
  if (action === 'EXPIRE') {
    await finalizePaymentTransaction({ trackId: transaction.trackId, paid: false, gatewayStatus: -1 })
    return 'failed'
  }

  const verified = await verifyZibalPayment(transaction.trackId)
  if (!verified.ok) return 'error'
  const outcome = await finalizePaymentTransaction({
    trackId: transaction.trackId,
    paid: verified.paid,
    refNumber: verified.refNumber,
    cardNumber: verified.cardNumber,
    gatewayStatus: inquiry.status ?? null,
    verifiedAmountRial: verified.amountRial,
  })
  return outcome === 'PAID' || outcome === 'ALREADY_PAID' ? 'paid' : 'failed'
}

/** یک تیک reconcile. صدا زدن هم‌زمان ایمن است. */
export async function runPaymentReconcile(): Promise<void> {
  if (reconcileRunning) return
  reconcileRunning = true
  try {
    const cutoff = new Date(Date.now() - RECONCILE_MIN_AGE_MS)
    const candidates = await db.paymentTransaction.findMany({
      where: { status: 'PENDING', trackId: { not: null }, createdAt: { lt: cutoff } },
      select: { trackId: true, createdAt: true },
      take: 200,
    })

    let changed = 0
    const now = Date.now()
    for (const candidate of candidates) {
      if (!candidate.trackId) continue
      const result = await reconcileOne({ trackId: candidate.trackId, createdAt: candidate.createdAt }, now)
      if (result === 'paid' || result === 'failed') changed++
    }
    if (changed > 0) {
      console.log(`[payments-reconcile] checked ${candidates.length}, resolved ${changed}`)
    }
  } finally {
    reconcileRunning = false
  }
}
