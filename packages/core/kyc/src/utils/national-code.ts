import { toLatinDigits } from './to-latin-digits'

/** ارقام فارسی/عربی → لاتین، حذف غیرعدد، و padding کد ملی ۸/۹ رقمی با صفر از چپ. */
export function normalizeNationalCode(code: string): string {
  const digitsOnly = toLatinDigits(code).replace(/\D/g, '')
  return digitsOnly.padStart(10, '0')
}

export function isValidNationalCode(code: string): boolean {
  const normalized = normalizeNationalCode(code)
  if (!/^\d{10}$/.test(normalized)) return false
  if (/^(\d)\1{9}$/.test(normalized)) return false

  let sum = 0
  for (let i = 0; i < 9; i++) sum += parseInt(normalized[i], 10) * (10 - i)
  const rem = sum % 11
  const check = parseInt(normalized[9], 10)
  return (rem < 2 && check === rem) || (rem >= 2 && check === 11 - rem)
}
