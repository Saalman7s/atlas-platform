/**
 * سرویس شروع پرداخت — تنها نقطه‌ای که یک `PaymentTransaction` ساخته و به درگاه فرستاده می‌شود.
 * الگو از apps/etebar/app/api/shares/purchase و apps/aatilis/zibal گرفته شده است.
 *
 * قواعد (تجربهٔ همین پروژه‌ها):
 *  – ردیف پیش از درخواست درگاه ساخته می‌شود تا هر تلاش قابل ردیابی باشد.
 *  – اگر ساخت درخواست درگاه شکست بخورد، ردیف FAILED می‌شود و بی‌trackId نمی‌ماند.
 *  – نشست PENDING تازه (۱۵ دقیقه) دوباره استفاده می‌شود تا کلیک دوبارهٔ کاربر ردیف تکراری نسازد.
 *  – خطای ذخیرهٔ trackId به کاربر گزارش می‌شود، نه اینکه بی‌صدا رد شود.
 */
import { requestZibalPayment } from '@aatilis/zibal'
import { db } from '@/bonyad/lib/db'
import { isZibalConfigured } from '@/bonyad/lib/payment-config'

/** عمر مفید لینک پرداخت درگاه برای استفادهٔ دوباره (کوتاه‌تر از مهلت ۳۰ دقیقه‌ای نشست). */
export const PAYMENT_REUSE_WINDOW_MS = 15 * 60 * 1000

export interface StartPaymentInput {
  organizationId: string
  userId: string
  amountRial: number
  description: string
  /** نوع پرداخت، مثل `ITEKAF`. */
  purpose: string
  programId?: string | null
  applicationId?: string | null
  /** مسیر callback همین اپ، مثل `/api/itekaf/payment-callback`. */
  callbackPath: string
  /** آدرس کامل درخواست جاری برای ساخت origin امن. */
  requestUrl: string
}

export type StartPaymentResult =
  | { ok: true; paymentUrl: string; transactionId: string; reused: boolean }
  | { ok: false; status: number; error: string }

/** callback فقط روی همین دامنه ساخته می‌شود، نه از هدر قابل‌دستکاری Host. */
export function buildCallbackUrl(requestUrl: string, callbackPath: string): string {
  const base = process.env.NEXTAUTH_URL || new URL(requestUrl).origin
  return new URL(callbackPath, base).toString()
}

export async function startPayment(input: StartPaymentInput): Promise<StartPaymentResult> {
  if (!isZibalConfigured()) {
    return { ok: false, status: 503, error: 'درگاه پرداخت زیبال هنوز برای این محیط پیکربندی نشده است.' }
  }

  if (input.applicationId) {
    const reusable = await db.paymentTransaction.findFirst({
      where: {
        applicationId: input.applicationId,
        userId: input.userId,
        status: 'PENDING',
        trackId: { not: null },
        amountRial: input.amountRial,
        createdAt: { gt: new Date(Date.now() - PAYMENT_REUSE_WINDOW_MS) },
      },
      orderBy: { createdAt: 'desc' },
      select: { id: true, trackId: true },
    })
    if (reusable?.trackId) {
      return {
        ok: true,
        paymentUrl: `https://gateway.zibal.ir/start/${encodeURIComponent(reusable.trackId)}`,
        transactionId: reusable.id,
        reused: true,
      }
    }
  }

  const transaction = await db.paymentTransaction.create({
    data: {
      organizationId: input.organizationId,
      userId: input.userId,
      programId: input.programId ?? null,
      applicationId: input.applicationId ?? null,
      purpose: input.purpose,
      amountRial: input.amountRial,
      description: input.description.slice(0, 250),
    },
    select: { id: true, amountRial: true, description: true },
  })

  const gateway = await requestZibalPayment({
    amountRial: transaction.amountRial,
    callbackUrl: buildCallbackUrl(input.requestUrl, input.callbackPath),
    description: transaction.description,
    orderId: `${input.purpose.toLowerCase()}:${transaction.id}`,
  })

  if (!gateway.ok || !gateway.trackId || !gateway.paymentUrl) {
    await db.paymentTransaction.updateMany({
      where: { id: transaction.id, status: 'PENDING' },
      data: { status: 'FAILED' },
    })
    console.error(`[payments] gateway request failed for ${transaction.id}: ${gateway.error}`)
    return { ok: false, status: 502, error: gateway.error || 'ساخت درخواست پرداخت در درگاه ممکن نشد.' }
  }

  try {
    await db.paymentTransaction.update({ where: { id: transaction.id }, data: { trackId: gateway.trackId } })
  } catch (error) {
    console.error(`[payments] saving trackId failed for ${transaction.id}:`, error)
    await db.paymentTransaction.updateMany({
      where: { id: transaction.id, status: 'PENDING' },
      data: { status: 'FAILED' },
    })
    return { ok: false, status: 503, error: 'ثبت شناسهٔ پرداخت انجام نشد؛ با پشتیبانی تماس بگیرید.' }
  }

  return { ok: true, paymentUrl: gateway.paymentUrl, transactionId: transaction.id, reused: false }
}
