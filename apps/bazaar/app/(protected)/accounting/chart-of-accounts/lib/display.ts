// فاز ۲۴ گام ۱ / کارت ۵ — نمایش کد حساب با ارقام فارسی (ت۴: دیتابیس لاتین، UI فارسی).
// الگو از apps/bazaar/lib/units/catalog.ts (toPersianDigits محلی) — @atlas/persian-text
// معادل عمومی‌اش را صادر نمی‌کند، پس هر مصرف‌کننده‌ای که فقط رقم می‌خواهد (نه Date/Jalali)
// یک نسخهٔ محلی کوچک دارد؛ تکرارش سه‌خطی و ارزان‌تر از یک وابستگی تازه است.
const PERSIAN_DIGITS = ['۰', '۱', '۲', '۳', '۴', '۵', '۶', '۷', '۸', '۹']

export function toPersianDigits(value: string | number): string {
  return String(value).replace(/[0-9]/g, (d) => PERSIAN_DIGITS[Number(d)]!)
}
