import { toGregorian } from '@atlas/persian-date'

/**
 * تاریخ تولد شمسی ورودی از اکسل (ستون «ت ت») را که فرمت یکدستی ندارد پارس می‌کند —
 * نمونه‌ها: «59/ 9/ 18» (سال دو رقمی با فاصله) یا «1337/05/01» (سال چهار رقمی).
 * سال دو رقمی همیشه در بازه‌ی ۱۳۰۰ شمسی فرض می‌شود.
 */
export function parseJalaliDateString(value: unknown): Date | null {
  if (value == null) return null
  const text = String(value).trim()
  if (!text) return null

  const parts = text.split('/').map((p) => p.trim())
  if (parts.length !== 3) return null

  let [jYear, jMonth, jDay] = parts.map((p) => parseInt(p, 10))
  if (!Number.isFinite(jYear) || !Number.isFinite(jMonth) || !Number.isFinite(jDay)) return null
  if (jYear < 100) jYear += 1300
  if (jYear < 1200 || jYear > 1450 || jMonth < 1 || jMonth > 12 || jDay < 1 || jDay > 31) return null

  try {
    const { year, month, day } = toGregorian(jYear, jMonth, jDay)
    const date = new Date(Date.UTC(year, month - 1, day))
    return Number.isNaN(date.getTime()) ? null : date
  } catch {
    return null
  }
}
