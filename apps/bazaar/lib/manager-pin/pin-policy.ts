// فاز ۲۷ کارت ۳۰ (Q41=ب+ج، Q41-ب ۱الف ۲الف ۳الف) — سیاست «کد عبور مدیریت»: فرمت،
// رد الگوهای ضعیف، و دو ثابت قفل که Q41-ب قطعی کرده (تنظیم سازمان نمی‌شوند).
//
// این فایل عمداً خالص است — بدون db، همان مرز lib/products/validate-item-code.ts و
// lib/units/convert-request-qty.ts: تست‌پذیر بی هیچ وابستگی.
import { toLatinDigits } from '@atlas/persian-text'

/** تعداد تلاش ناموفق پیش از قفل — Q41-ب قطعی کرد، تنظیم سازمان نمی‌شود. */
export const PIN_MAX_FAILURES = 5

/** مدت قفل پس از PIN_MAX_FAILURES تلاش ناموفق، به دقیقه — Q41-ب قطعی کرد. */
export const PIN_LOCK_MINUTES = 15

export type PinFormatValidation = { ok: true; pin: string; length: 4 | 6 } | { ok: false; error: string }
export type WeakPinCheck = { ok: true } | { ok: false; error: string }

/**
 * فقط ۴ یا ۶ رقم لاتین — ارقام فارسی/عربی-هندی پیش از چک با همان نرمال‌سازی مشترک
 * بسته (toLatinDigits@persian-text، همان تابعی که app/api/accounts/route.ts و
 * products/lib/validation.ts برای ورودی عددی مصرف می‌کنند) به لاتین تبدیل می‌شوند —
 * یعنی «۴۷۲۸» هم قبول است.
 */
export function isValidPinFormat(pin: string): PinFormatValidation {
  const latin = toLatinDigits(pin)
  if (/^\d{4}$/.test(latin)) return { ok: true, pin: latin, length: 4 }
  if (/^\d{6}$/.test(latin)) return { ok: true, pin: latin, length: 6 }
  return { ok: false, error: 'کد عبور باید دقیقاً ۴ یا ۶ رقم باشد' }
}

/**
 * الگوهای ضعیف — همهٔ ارقام یکسان («۱۱۱۱»، «۰۰۰۰۰۰») یا رقم‌های صعودی/نزولی پیوسته
 * («۱۲۳۴»، «۶۵۴۳۲۱»). ورودی باید از قبل فرمت معتبر (فقط رقم لاتین، طول ۴ یا ۶) باشد —
 * isValidPinFormat پیش از این صدا زده می‌شود.
 */
export function rejectWeakPin(pin: string): WeakPinCheck {
  const digits = pin.split('').map(Number)

  const allSame = digits.every((d) => d === digits[0])
  if (allSame) {
    return { ok: false, error: 'کد عبور نمی‌تواند از یک رقم تکراری ساخته شده باشد' }
  }

  const ascending = digits.every((d, i) => i === 0 || d === digits[i - 1] + 1)
  const descending = digits.every((d, i) => i === 0 || d === digits[i - 1] - 1)
  if (ascending || descending) {
    return { ok: false, error: 'کد عبور نمی‌تواند رقم‌های پیوستهٔ صعودی یا نزولی باشد' }
  }

  return { ok: true }
}
