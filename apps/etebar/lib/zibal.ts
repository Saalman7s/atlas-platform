/**
 * کلاینت درگاه پرداخت زیبال — الگو پورت‌شده از پیاده‌سازی واقعی پروژه‌ی shaback
 * (~/projects/shaback/backend/app/api/payments.py).
 *
 * نکته‌ی مهم: مبلغ در API زیبال همیشه به ریال است، نه تومان.
 */

const ZIBAL_BASE_URL = process.env.ETEBAR_ZIBAL_BASE_URL || 'https://gateway.zibal.ir/v1'

interface ZibalRequestResult {
  ok: boolean
  trackId?: string
  paymentUrl?: string
  error?: string
}

export async function requestZibalPayment(params: {
  amountRial: number
  callbackUrl: string
  description: string
  orderId: string
}): Promise<ZibalRequestResult> {
  const merchant = process.env.ETEBAR_ZIBAL_MERCHANT
  if (!merchant) {
    return { ok: false, error: 'تنظیمات درگاه پرداخت (زیبال) تکمیل نشده است' }
  }

  const res = await fetch(`${ZIBAL_BASE_URL}/request`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      merchant,
      amount: params.amountRial,
      callbackUrl: params.callbackUrl,
      description: params.description,
      orderId: params.orderId,
    }),
  })

  if (!res.ok) return { ok: false, error: 'خطا در اتصال به درگاه پرداخت' }

  const data = await res.json()
  const trackId = data?.trackId
  if (!trackId) return { ok: false, error: `درخواست پرداخت رد شد (کد ${data?.result})` }

  return {
    ok: true,
    trackId: String(trackId),
    paymentUrl: `https://gateway.zibal.ir/start/${trackId}`,
  }
}

interface ZibalVerifyResult {
  ok: boolean
  paid: boolean
  refNumber?: string
  raw: unknown
}

/** تایید نهایی تراکنش — همیشه سمت سرور، هرگز فقط به query param callback اعتماد نکن */
export async function verifyZibalPayment(trackId: string): Promise<ZibalVerifyResult> {
  const merchant = process.env.ETEBAR_ZIBAL_MERCHANT
  if (!merchant) return { ok: false, paid: false, raw: { error: 'missing_merchant' } }

  const res = await fetch(`${ZIBAL_BASE_URL}/verify`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ merchant, trackId }),
  })

  if (!res.ok) return { ok: false, paid: false, raw: { httpStatus: res.status } }

  const data = await res.json()
  const paid = data?.result === 100
  return { ok: true, paid, refNumber: data?.refNumber ? String(data.refNumber) : undefined, raw: data }
}
