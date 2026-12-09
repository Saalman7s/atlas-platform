/**
 * کلاینت درگاه پرداخت زیبال — الگو مشترک با apps/etebar/lib/zibal.ts
 *
 * نکته‌ی مهم: مبلغ در API زیبال همیشه به ریال است. مبالغ داخل اپ aatilis-panel
 * به تومان ذخیره می‌شوند (فیلدهای `paidAmount` روی PluginPurchase/DesignOrder)،
 * پس قبل از ارسال به زیبال باید ×۱۰ شوند.
 */

const DEFAULT_BASE_URL = 'https://gateway.zibal.ir/v1';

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
  raw: unknown;
}

function getConfig() {
  // رشدانه می‌تواند از پیکربندی محرمانهٔ مشترک زیبال در اپ اعتبار استفاده کند؛
  // کلید فقط از محیط اجرا خوانده می‌شود و به فایل یا دیتابیس منتقل نمی‌شود.
  const merchant = process.env.ZIBAL_MERCHANT_ID || process.env.ETEBAR_ZIBAL_MERCHANT;
  const baseUrl = (process.env.ZIBAL_API_URL || process.env.ETEBAR_ZIBAL_BASE_URL || DEFAULT_BASE_URL).replace(/\/$/, '');
  // ZIBAL_API_URL ممکن است به‌صورت gateway.zibal.ir (بدون /v1) ست شده باشد
  const apiBase = baseUrl.endsWith('/v1') ? baseUrl : `${baseUrl}/v1`;
  return { merchant, apiBase };
}

export async function requestZibalPayment(params: ZibalRequestParams): Promise<ZibalRequestResult> {
  const { merchant, apiBase } = getConfig();
  if (!merchant) {
    return { ok: false, error: 'تنظیمات درگاه پرداخت (زیبال) تکمیل نشده است' };
  }

  const res = await fetch(`${apiBase}/request`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      merchant,
      amount: params.amountRial,
      callbackUrl: params.callbackUrl,
      description: params.description,
      orderId: params.orderId,
    }),
  });

  if (!res.ok) return { ok: false, error: 'خطا در اتصال به درگاه پرداخت' };

  const data = await res.json();
  const trackId = data?.trackId;
  if (!trackId) return { ok: false, error: `درخواست پرداخت رد شد (کد ${data?.result})` };

  return {
    ok: true,
    trackId: String(trackId),
    paymentUrl: `https://gateway.zibal.ir/start/${trackId}`,
  };
}

/** تایید نهایی تراکنش — همیشه سمت سرور، هرگز فقط به query param callback اعتماد نکن */
export async function verifyZibalPayment(trackId: string): Promise<ZibalVerifyResult> {
  const { merchant, apiBase } = getConfig();
  if (!merchant) return { ok: false, paid: false, raw: { error: 'missing_merchant' } };

  const res = await fetch(`${apiBase}/verify`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ merchant, trackId }),
  });

  if (!res.ok) return { ok: false, paid: false, raw: { httpStatus: res.status } };

  const data = await res.json();
  // 100 = تایید موفق، 201 = قبلاً تایید شده (idempotent)
  const paid = data?.result === 100 || data?.result === 201;
  return { ok: true, paid, refNumber: data?.refNumber ? String(data.refNumber) : undefined, raw: data };
}
