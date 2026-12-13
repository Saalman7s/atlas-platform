/**
 * کلاینت مشترک درگاه پرداخت زیبال (الگو از apps/etebar/lib/zibal.ts).
 *
 * قواعد ثابت این ماژول:
 *  – مبلغ در API زیبال همیشه ریال است، نه تومان.
 *  – هر درخواست شبکه timeout دارد و خطای شبکه به `{ ok: false }` تبدیل می‌شود، نه exception.
 *    (در etebar همین نبود باعث شد ردیف PENDING بدون trackId بسازد و خرید بعدی را قفل کند.)
 *  – `verify` تنها مرجع تایید پرداخت است؛ پارامترهای callback هرگز کافی نیستند.
 *  – `ok: false` یعنی «نتیجه نامعلوم»، نه «پرداخت نشد».
 */

const DEFAULT_BASE_URL = 'https://gateway.zibal.ir/v1';
const REQUEST_TIMEOUT_MS = 20_000;

export interface ZibalRequestParams {
  /** مبلغ به ریال (نه تومان) */
  amountRial: number;
  callbackUrl: string;
  description: string;
  orderId: string;
}

export interface ZibalRequestResult {
  ok: boolean;
  trackId?: string;
  paymentUrl?: string;
  error?: string;
}

export interface ZibalVerifyResult {
  ok: boolean;
  paid: boolean;
  refNumber?: string;
  /** شماره کارت ماسک‌شده توسط زیبال (مثل `6219********1234`) — هرگز PAN کامل. */
  cardNumber?: string;
  /** کد خام verify (۱۰۰ موفق، ۲۰۱ قبلاً تأیید شده) — فضای کد جدا از callback است. */
  result?: number;
  /** مبلغ تاییدشده به ریال، اگر درگاه برگرداند. */
  amountRial?: number;
  raw: unknown;
}

export interface ZibalInquiryResult {
  /** `false` یعنی نتیجه نامعلوم (خطای شبکه/HTTP/JSON) — caller نباید پرداخت را شکست قطعی بزند. */
  ok: boolean;
  /** کد `status` — همان فضای کد callback (−۱ هنوز روی درگاه، ۱/۲ پرداخت‌شده، ۳..۱۲ شکست). */
  status?: number;
  amountRial?: number;
  raw: unknown;
}

function getConfig() {
  // زیبال تک پذیرنده است: رشدانه و اعتبار از همان کلید محرمانهٔ محیط استفاده می‌کنند.
  const merchant = process.env.ZIBAL_MERCHANT_ID || process.env.ETEBAR_ZIBAL_MERCHANT;
  const baseUrl = (process.env.ZIBAL_API_URL || process.env.ETEBAR_ZIBAL_BASE_URL || DEFAULT_BASE_URL).replace(/\/$/, '');
  // ZIBAL_API_URL ممکن است به‌صورت gateway.zibal.ir (بدون /v1) ست شده باشد
  const apiBase = baseUrl.endsWith('/v1') ? baseUrl : `${baseUrl}/v1`;
  return { merchant, apiBase };
}

async function postJson(apiBase: string, path: string, body: Record<string, unknown>): Promise<
  { ok: true; data: Record<string, unknown> } | { ok: false; error: string }
> {
  try {
    const res = await fetch(`${apiBase}${path}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });
    if (!res.ok) return { ok: false, error: `http_${res.status}` };
    const data = await res.json().catch(() => null);
    if (!data || typeof data !== 'object') return { ok: false, error: 'invalid_json' };
    return { ok: true, data: data as Record<string, unknown> };
  } catch (error) {
    return { ok: false, error: String(error) };
  }
}

export function isZibalConfigured(): boolean {
  return Boolean(getConfig().merchant);
}

export async function requestZibalPayment(params: ZibalRequestParams): Promise<ZibalRequestResult> {
  const { merchant, apiBase } = getConfig();
  if (!merchant) {
    return { ok: false, error: 'تنظیمات درگاه پرداخت (زیبال) تکمیل نشده است' };
  }

  const response = await postJson(apiBase, '/request', {
    merchant,
    amount: params.amountRial,
    callbackUrl: params.callbackUrl,
    description: params.description,
    orderId: params.orderId,
  });
  if (!response.ok) {
    // `http_…` و `invalid_json` نتیجه نامعلوم‌اند ولی برای ساخت پرداخت هر دو شکست‌اند.
    return { ok: false, error: 'خطا در اتصال به درگاه پرداخت' };
  }

  const trackId = response.data.trackId;
  if (!trackId) return { ok: false, error: `درخواست پرداخت رد شد (کد ${String(response.data.result)})` };

  return {
    ok: true,
    trackId: String(trackId),
    paymentUrl: `https://gateway.zibal.ir/start/${trackId}`,
  };
}

/** تایید نهایی تراکنش — همیشه سمت سرور، هرگز فقط به query param callback اعتماد نکن. */
export async function verifyZibalPayment(trackId: string): Promise<ZibalVerifyResult> {
  const { merchant, apiBase } = getConfig();
  if (!merchant) return { ok: false, paid: false, raw: { error: 'missing_merchant' } };

  const response = await postJson(apiBase, '/verify', { merchant, trackId });
  if (!response.ok) return { ok: false, paid: false, raw: { error: response.error } };

  const data = response.data;
  // 100 = تایید موفق، 201 = قبلاً تایید شده (idempotent)
  const paid = data.result === 100 || data.result === 201;
  const rawCardNumber = data.cardNumber ? String(data.cardNumber) : undefined;
  // زیبال خودش ماسک می‌کند؛ اگر یک‌وقت بدون `*` برسد، نگه نمی‌داریم (شاید PAN کامل باشد).
  const cardNumber = rawCardNumber && rawCardNumber.includes('*') ? rawCardNumber : undefined;
  return {
    ok: true,
    paid,
    refNumber: data.refNumber ? String(data.refNumber) : undefined,
    cardNumber,
    result: typeof data.result === 'number' ? data.result : undefined,
    amountRial: typeof data.amount === 'number' ? data.amount : undefined,
    raw: data,
  };
}

/**
 * استعلام فقط‌خوان وضعیت (`POST /v1/inquiry`) — رایگان و بدون تسویه.
 * برای reconcile ردیف‌های PENDING گیرکرده؛ هرگز جای `verify` برای اعمال نهایی نیست.
 */
export async function inquiryZibalPayment(trackId: string): Promise<ZibalInquiryResult> {
  const { merchant, apiBase } = getConfig();
  if (!merchant) return { ok: false, raw: { error: 'missing_merchant' } };

  const response = await postJson(apiBase, '/inquiry', { merchant, trackId });
  if (!response.ok) return { ok: false, raw: { error: response.error } };

  const { status, amount } = response.data;
  return {
    ok: true,
    status: typeof status === 'number' ? status : undefined,
    amountRial: typeof amount === 'number' ? amount : undefined,
    raw: response.data,
  };
}
