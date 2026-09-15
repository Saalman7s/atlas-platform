/**
 * نرمال‌سازی سطر خام فایل مرجع سهامداران (SHAREHOLDER_REGISTER.md §۷ گام ۱) — بدون Prisma،
 * تست‌پذیر. کد ملی و موبایل از `@atlas/kyc/utils` (همان قواعد ورود لیست کارکنان)؛ تاریخ تولد
 * قاعدهٔ خاص همین فایل است: دو رقمی با فاصله (`59/ 9/ 18`) → `1359/09/18`.
 */
import { isValidJalaliDate, isValidNationalCode, normalizeIranMobile, normalizeNationalCode, toLatinDigits } from '@atlas/kyc/utils'
import { normalizePersianText } from '@atlas/excel-import'

export function cellText(value: unknown): string | null {
  if (value == null) return null
  const trimmed = String(value).trim()
  return trimmed === '' ? null : trimmed
}

/** کد ملی: ۸/۹ رقمی → صفر اول؛ فقط اگر checksum معتبر است برگردانده می‌شود */
export function normalizeReconcileNationalCode(value: unknown): { nationalCode: string | null; invalid: boolean } {
  const text = cellText(value)
  if (text == null) return { nationalCode: null, invalid: false }
  const digits = toLatinDigits(text).replace(/\D/g, '')
  if (digits === '') return { nationalCode: null, invalid: false }
  const normalized = normalizeNationalCode(digits)
  return isValidNationalCode(normalized) ? { nationalCode: normalized, invalid: false } : { nationalCode: null, invalid: true }
}

/**
 * تاریخ تولد فایل مرجع: دو رقمی با فاصلهٔ اضافه (`59/ 9/ 18`) یا چهاررقمی (`1359/9/18`) →
 * `YYYY/MM/DD` با ارقام لاتین و padding. فرمت ناشناخته یا تاریخ نامعتبر → `null` (بدشکل).
 */
export function normalizeReconcileBirthDate(value: unknown): { birthDate: string | null; malformed: boolean } {
  const text = cellText(value)
  if (text == null) return { birthDate: null, malformed: false }
  const latin = toLatinDigits(text)
  const parts = latin.split(/[/-]/).map((p) => p.trim()).filter((p) => p !== '')
  if (parts.length !== 3 || parts.some((p) => !/^\d+$/.test(p))) return { birthDate: null, malformed: true }

  let [year, month, day] = parts
  if (year.length === 2) year = `13${year}`
  if (year.length !== 4) return { birthDate: null, malformed: true }
  const candidate = `${year}/${month.padStart(2, '0')}/${day.padStart(2, '0')}`
  return isValidJalaliDate(candidate) ? { birthDate: candidate, malformed: false } : { birthDate: null, malformed: true }
}

/** موبایل: ۱۰ رقمی `9…` → `09…`؛ خالی/نامعتبر → `null` (بدون رد‌کردن کل ردیف) */
export function normalizeReconcileMobile(value: unknown): string | null {
  const text = cellText(value)
  if (text == null) return null
  const normalized = normalizeIranMobile(text)
  return /^09\d{9}$/.test(normalized) ? normalized : null
}

export function normalizeReconcileText(value: unknown): string | null {
  const text = cellText(value)
  return text == null ? null : normalizePersianText(text) || null
}

/** شماره عضویت/تعداد سهام: رقمی، با پشتیبانی از ارقام فارسی و اعشار (تعداد سهام اولیهٔ سری «ب») */
export function normalizeReconcileNumber(value: unknown): number | null {
  const text = cellText(value)
  if (text == null) return null
  const latin = toLatinDigits(text).replace(/,/g, '')
  const n = Number(latin)
  return Number.isFinite(n) ? n : null
}
