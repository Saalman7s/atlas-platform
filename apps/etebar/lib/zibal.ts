/**
 * کلاینت درگاه پرداخت زیبال — الگو پورت‌شده از پیاده‌سازی واقعی پروژه‌ی shaback
 * (~/projects/shaback/backend/app/api/payments.py).
 *
 * نکته‌ی مهم: مبلغ در API زیبال همیشه به ریال است، نه تومان.
 *
 * نگاشت کد → پیام: در `lib/zibal-status.ts` است (client-safe) — اینجا فقط re-export می‌شود.
 */
export { getZibalStatusMessage } from './zibal-status'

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

  // خطای شبکه/timeout باید به `{ ok: false }` تبدیل شود، نه exception — وگرنه ردیف‌های PENDING ی
  // ساخته‌شده در `POST /api/shares/purchase` بی trackId می‌مانند و خرید بعدی را قفل می‌کنند (ETB-M19)
  let data: { trackId?: unknown; result?: unknown } | null
  try {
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
      signal: AbortSignal.timeout(20_000),
    })
    if (!res.ok) return { ok: false, error: 'خطا در اتصال به درگاه پرداخت' }
    data = await res.json()
  } catch {
    return { ok: false, error: 'خطا در اتصال به درگاه پرداخت' }
  }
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

interface ZibalInquiryResult {
  /** `false` یعنی نتیجه نامعلوم (خطای شبکه/HTTP/JSON) — caller نباید خرید را FAILED کند، فقط دوباره تلاش کند. */
  ok: boolean
  /**
   * کد `status` پاسخ inquiry — همان فضای کد callback (−۱ تا ۱۲، جدول `lib/zibal-status.ts`):
   * −۱ یعنی هنوز روی درگاه در انتظار؛ ۱/۲ یعنی پرداخت‌شده (تأیید‌شده/تأیید‌نشده)؛ بقیه کدهای نهایی شکست‌اند.
   * `undefined` یعنی پاسخ معتبر JSON بود ولی فیلد `status` نداشت/غیرعددی بود.
   */
  status?: number
  raw: unknown
}

/**
 * استعلام فقط‌خوان وضعیت تراکنش (`POST /v1/inquiry`) — رایگان و بدون اثر جانبی روی درگاه؛
 * برخلاف verify هیچ تسویه‌ای انجام نمی‌دهد. برای reconcile دوره‌ای خریدهای `PENDING` گیرکرده
 * (`lib/shares/zibal-reconcile.ts`) — هرگز برای اعمال نهایی به‌جای verify استفاده نشود.
 */
export async function inquiryZibalPayment(trackId: string): Promise<ZibalInquiryResult> {
  const merchant = process.env.ETEBAR_ZIBAL_MERCHANT
  if (!merchant) return { ok: false, raw: { error: 'missing_merchant' } }

  let res: Response
  try {
    res = await fetch(`${ZIBAL_BASE_URL}/inquiry`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ merchant, trackId }),
      signal: AbortSignal.timeout(20_000),
    })
  } catch (error) {
    return { ok: false, raw: { error: String(error) } }
  }

  if (!res.ok) return { ok: false, raw: { httpStatus: res.status } }

  const data = await res.json().catch(() => null)
  if (!data) return { ok: false, raw: { error: 'invalid_json' } }

  return {
    ok: true,
    status: typeof data.status === 'number' ? data.status : undefined,
    raw: data,
  }
}
