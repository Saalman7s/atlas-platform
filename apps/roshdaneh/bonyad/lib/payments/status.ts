/**
 * جدول کدهای وضعیت زیبال + برچسب‌های پرداخت — client-safe (بدون import سرور-فقط)
 * تا هم در routeها و هم در کامپوننت‌ها قابل استفاده باشد.
 *
 * نکته: فضای کد callback (`status`، −۱ تا ۱۲) با فضای کد verify (`result`: ۱۰۰/۲۰۱/…) فرق دارد.
 * این ماژول فقط فضای callback را ترجمه می‌کند.
 */
const ZIBAL_STATUS_MESSAGES: Record<number, string> = {
  [-1]: 'پرداخت در انتظار یا رهاشده',
  1: 'پرداخت شده - تأیید شده',
  2: 'پرداخت شده - تأیید نشده',
  3: 'پرداخت در صفحهٔ بانک لغو شد',
  4: 'شمارهٔ کارت نامعتبر است',
  5: 'موجودی حساب کافی نیست',
  6: 'رمز پویا یا اطلاعات کارت اشتباه وارد شده است',
  7: 'تعداد درخواست‌های تراکنش بیش از حد مجاز است',
  8: 'تعداد پرداخت اینترنتی روزانه بیش از حد مجاز است',
  9: 'مبلغ پرداخت اینترنتی روزانه بیش از حد مجاز است',
  10: 'صادرکنندهٔ کارت نامعتبر است',
  11: 'خطای سوییچ بانکی',
  12: 'کارت قابل دسترسی نیست',
}

/** پیام فارسی دقیق برای کد `status`؛ کد ناشناس یا خالی ⇒ `undefined`. */
export function getPaymentStatusMessage(status: number | null | undefined): string | undefined {
  if (status == null || !Number.isInteger(status)) return undefined
  return ZIBAL_STATUS_MESSAGES[status]
}

export type PaymentStatus = 'PENDING' | 'PAID' | 'FAILED' | 'AWAITING_REVIEW' | 'REJECTED'
export type PaymentMethod = 'ZIBAL' | 'CARD_TO_CARD'

export const PAYMENT_STATUS_LABELS: Record<PaymentStatus, string> = {
  PENDING: 'در انتظار درگاه',
  PAID: 'پرداخت موفق',
  FAILED: 'ناموفق',
  AWAITING_REVIEW: 'بررسی واریزی',
  REJECTED: 'واریزی تأییدنشده',
}

export const PAYMENT_METHOD_LABELS: Record<PaymentMethod, string> = {
  ZIBAL: 'درگاه زیبال',
  CARD_TO_CARD: 'کارت‌به‌کارت',
}

export function paymentStatusVariant(status: string): 'success' | 'warning' | 'destructive' {
  if (status === 'PAID') return 'success'
  if (status === 'PENDING' || status === 'AWAITING_REVIEW') return 'warning'
  return 'destructive'
}

export type PaymentResult = 'success' | 'failed' | 'pending'

/** `?result=` را فقط در سه مقدار شناخته‌شده می‌پذیرد (هر چیز دیگر ⇒ null). */
export function parsePaymentResult(value: string | null | undefined): PaymentResult | null {
  return value === 'success' || value === 'failed' || value === 'pending' ? value : null
}

/** `?code=` — فقط عدد صحیح؛ ورودی نامعتبر ⇒ null. */
export function parseGatewayStatusCode(value: string | null | undefined): number | null {
  if (value == null || value.trim() === '') return null
  const code = Number(value)
  return Number.isInteger(code) ? code : null
}
