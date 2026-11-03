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

/**
 * جدول کدهای `status` بازگشتی زیبال روی callback (مستندات رسمی زیبال، بخش «کدهای وضعیت»).
 * هیچ نسخه‌ی محلی‌ای از این سند در `docs/core/integrations/` یافت نشد و دسترسی به
 * docs.zibal.ir از این محیط ممکن نبود؛ این جدول مستقیماً از کارت ۹ (PACK.md → Q8) گرفته شده —
 * اگر بعداً سند رسمی در دسترس بود، همان باید معیار باشد، نه این فایل.
 */
const ZIBAL_STATUS_MESSAGES: Record<number, string> = {
  [-1]: 'پرداخت در انتظار یا رهاشده',
  1: 'پرداخت شده - تأیید شده',
  2: 'پرداخت شده - تأیید نشده',
  3: 'پرداخت در صفحه‌ی بانک لغو شد',
  4: 'شماره کارت نامعتبر است',
  5: 'موجودی حساب کافی نیست',
  6: 'رمز پویا/کارت اشتباه وارد شده است',
  7: 'تعداد درخواست‌های تراکنش بیش از حد مجاز است',
  8: 'تعداد پرداخت اینترنتی روزانه بیش از حد مجاز است',
  9: 'مبلغ پرداخت اینترنتی روزانه بیش از حد مجاز است',
  10: 'صادرکننده‌ی کارت نامعتبر است',
  11: 'خطای سوییچ',
  12: 'کارت قابل دسترسی نیست',
}

/** پیام فارسی دقیق برای کد `status`/`result` زیبال؛ کد ناشناس ⇒ `undefined` (caller پیام عمومی نشان می‌دهد). */
export function getZibalStatusMessage(status: number | null | undefined): string | undefined {
  if (status == null) return undefined
  return ZIBAL_STATUS_MESSAGES[status]
}

interface ZibalVerifyResult {
  ok: boolean
  paid: boolean
  refNumber?: string
  /** شماره کارت ماسک‌شده توسط خود زیبال (مثل `6219********1234`) — هرگز PAN کامل. */
  cardNumber?: string
  /** کد `result` خام پاسخ verify زیبال (فضای کد متفاوت از `status` کال‌بک) — روی `SharePurchase.gatewayStatus` ذخیره می‌شود. */
  result?: number
  raw: unknown
}

/**
 * تایید نهایی تراکنش — همیشه سمت سرور، هرگز فقط به query param callback اعتماد نکن.
 *
 * `ok: false` یعنی **نتیجه نامعلوم** (خطای شبکه/HTTP) — نه «پرداخت نشد»؛ caller نباید خرید را FAILED
 * کند چون ممکن است پول کسر شده باشد. `result: 201` زیبال = «قبلاً تأیید شده» (callback تکراری یا
 * هم‌زمان) و پرداخت‌شده حساب می‌شود؛ جلوگیری از اعمال دوباره با compare-and-set وضعیت در caller است.
 */
export async function verifyZibalPayment(trackId: string): Promise<ZibalVerifyResult> {
  const merchant = process.env.ETEBAR_ZIBAL_MERCHANT
  if (!merchant) return { ok: false, paid: false, raw: { error: 'missing_merchant' } }

  let res: Response
  try {
    res = await fetch(`${ZIBAL_BASE_URL}/verify`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ merchant, trackId }),
      signal: AbortSignal.timeout(20_000),
    })
  } catch (error) {
    return { ok: false, paid: false, raw: { error: String(error) } }
  }

  if (!res.ok) return { ok: false, paid: false, raw: { httpStatus: res.status } }

  const data = await res.json().catch(() => null)
  if (!data) return { ok: false, paid: false, raw: { error: 'invalid_json' } }
  const paid = data.result === 100 || data.result === 201
  // زیبال خودش شماره کارت را ماسک می‌کند (مثل `6219********1234`)؛ اگر یک‌وقت بدون `*` برسد
  // (باگ/تغییر API)، هرگز آن را نگه نمی‌داریم — شاید PAN کامل باشد.
  const rawCardNumber = data.cardNumber ? String(data.cardNumber) : undefined
  const cardNumber = rawCardNumber && rawCardNumber.includes('*') ? rawCardNumber : undefined
  return {
    ok: true,
    paid,
    refNumber: data.refNumber ? String(data.refNumber) : undefined,
    cardNumber,
    result: typeof data.result === 'number' ? data.result : undefined,
    raw: data,
  }
}
