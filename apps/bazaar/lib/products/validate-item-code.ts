// فاز ۲۷ کارت ۰۷ — Q6=ب: کد کالای دستی (itemCode)، در کنار SKU تولیدی سامانه (Q6=الف).
// این فایل عمداً خالص است — یکتایی per-organization قید دیتابیسی روی ستون است
// (schema.prisma: `@@unique([organizationId, itemCode])`، کارت ۰۴) به‌همراه یک
// پیش‌بررسی در کارت ۱۲ (لایهٔ API)؛ این‌جا هیچ کوئری‌ای زده نمی‌شود تا تابع
// بی‌وابستگی و تست‌پذیر بماند (دقیقاً همان مرز lib/units/convert-request-qty.ts).
export const ITEM_CODE_MAX_LENGTH = 64

export type ItemCodeValidation = { ok: true; itemCode: string } | { ok: false; error: string }

/**
 * `itemCode` اختیاری است — خالی/نال یعنی کاربر وارد نکرده و SKU تولیدی تنها کد
 * می‌ماند (رفتار پیش‌فرض Q6). وقتی وارد شده: trim می‌شود، نمی‌تواند خالی یا
 * فقط-فاصله باشد، و نباید از سقف طول تعیین‌شده بگذرد.
 */
export function validateItemCode(itemCode: string | null | undefined): ItemCodeValidation {
  if (itemCode === null || itemCode === undefined) return { ok: true, itemCode: '' }

  const trimmed = itemCode.trim()
  if (trimmed.length === 0) {
    return { ok: false, error: 'کد کالا نمی‌تواند خالی یا فقط فاصله باشد' }
  }
  if (trimmed.length > ITEM_CODE_MAX_LENGTH) {
    return { ok: false, error: `کد کالا نمی‌تواند بیش از ${ITEM_CODE_MAX_LENGTH} نویسه باشد` }
  }

  return { ok: true, itemCode: trimmed }
}
