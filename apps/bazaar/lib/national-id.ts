/**
 * رقم کنترلی کد ملی ایرانی — فقط برای هشدار، نه بلاک (بند ب-۵ فاز ۳): کد پرسنلی الگوی
 * استانداردی ندارد و ممکن است اصلاً عددی نباشد، پس این تابع هرگز نباید ورودی را رد کند.
 */
export function isValidIranianNationalId(code: string): boolean {
  const digits = code.trim()
  if (!/^\d{10}$/.test(digits)) return false
  if (/^(\d)\1{9}$/.test(digits)) return false // ۱۱۱۱۱۱۱۱۱۱ و مشابه، معتبر نیست

  const nums = digits.split('').map(Number)
  const check = nums[9]
  const sum = nums.slice(0, 9).reduce((acc, digit, idx) => acc + digit * (10 - idx), 0)
  const remainder = sum % 11
  return remainder < 2 ? check === remainder : check === 11 - remainder
}
