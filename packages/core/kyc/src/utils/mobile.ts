import { toLatinDigits } from './to-latin-digits'

/** ارقام فارسی/عربی → لاتین و پیشوندهای رایج (+98، 0098، بدون صفر ابتدایی) → 09xxxxxxxxx. */
export function normalizeIranMobile(mobile: string): string {
  let normalized = toLatinDigits(mobile).replace(/[\s-]/g, '').trim()

  if (normalized.startsWith('+98')) normalized = `0${normalized.slice(3)}`
  else if (normalized.startsWith('0098')) normalized = `0${normalized.slice(4)}`
  else if (normalized.startsWith('98') && normalized.length === 12) normalized = `0${normalized.slice(2)}`
  else if (normalized.startsWith('9') && normalized.length === 10) normalized = `0${normalized}`

  return normalized
}

export function isValidIranMobile(mobile: string): boolean {
  return /^09\d{9}$/.test(normalizeIranMobile(mobile))
}
