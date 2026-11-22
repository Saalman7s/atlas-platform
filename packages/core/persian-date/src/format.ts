import {
  isLeapJalaaliYear,
  jalaaliMonthLength,
  toGregorian as jalaaliToGregorian,
  toJalaali as jalaaliToJalali,
} from 'jalaali-js'

export function toJalali(date: string | Date | null | undefined): string {
  if (!date) return '—'
  const d = date instanceof Date ? date : new Date(date)
  if (isNaN(d.getTime())) return '—'
  return d.toLocaleDateString('fa-IR', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    timeZone: 'Asia/Tehran',
  })
}

export function toJalaliDateTime(date: string | Date | null | undefined): string {
  if (!date) return '—'
  const d = date instanceof Date ? date : new Date(date)
  if (isNaN(d.getTime())) return '—'
  const datePart = d.toLocaleDateString('fa-IR', { year: 'numeric', month: '2-digit', day: '2-digit', timeZone: 'Asia/Tehran' })
  const timePart = d.toLocaleTimeString('fa-IR', { hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Tehran' })
  return `${datePart} — ${timePart}`
}

export function formatJalali(dateStr: string | null | undefined): string {
  if (!dateStr) return '—'
  if (/^\d{4}\/\d{2}\/\d{2}$/.test(dateStr)) return dateStr
  return toJalali(dateStr)
}

export function jalaliToIso(jalali: string): string {
  if (!jalali) return ''
  if (/^\d{4}-\d{2}-\d{2}/.test(jalali)) return jalali.split('T')[0]
  return jalali
}

/**
 * استخراج سال شمسی از تاریخ
 * @param date تاریخ میلادی
 * @returns سال شمسی (مثلاً 1405)
 */
export function getJalaliYear(date: Date = new Date()): number {
  const jalaliStr = date.toLocaleDateString('fa-IR', {
    year: 'numeric',
    timeZone: 'Asia/Tehran',
  })
  // استخراج عدد از رشته فارسی
  const year = parseInt(jalaliStr.replace(/[۰-۹]/g, (d) => '۰۱۲۳۴۵۶۷۸۹'.indexOf(d).toString()))
  return isNaN(year) ? 1400 : year
}

/**
 * استخراج ماه شمسی از تاریخ
 * @param date تاریخ میلادی
 * @returns ماه شمسی (1-12)
 */
export function getJalaliMonth(date: Date = new Date()): number {
  const jalaliStr = date.toLocaleDateString('fa-IR', { month: 'numeric', timeZone: 'Asia/Tehran' })
  const month = parseInt(jalaliStr.replace(/[۰-۹]/g, (d) => '۰۱۲۳۴۵۶۷۸۹'.indexOf(d).toString()))
  return isNaN(month) ? 1 : month
}

/**
 * روز شمسی (۱ تا ۳۱) برای یک لحظه‌ی مشخص، در تایم‌زون تهران.
 * @param date تاریخ میلادی (لحظه، نه تاریخ تقویمی خام — برای تاریخ تقویمی محض از
 * `gregorianToJalali` استفاده کنید که وابسته به تایم‌زون نیست)
 */
export function getJalaliDay(date: Date = new Date()): number {
  const jalaliStr = date.toLocaleDateString('fa-IR', { day: 'numeric', timeZone: 'Asia/Tehran' })
  const day = parseInt(jalaliStr.replace(/[۰-۹]/g, (d) => '۰۱۲۳۴۵۶۷۸۹'.indexOf(d).toString()))
  return isNaN(day) ? 1 : day
}

/**
 * تبدیل تاریخ شمسی به میلادی — محاسبه‌ی تقویمی محض با الگوریتم Borkowski (`jalaali-js`)، بدون
 * هیچ Date/تایم‌زونی؛ منبع اقتدار یکتا برای این تبدیل در کل پلتفرم (ETB-M25-06). قبلاً اینجا از
 * `react-date-object/calendars/persian` استفاده می‌شد که نوروز ۱۳۰۹ و ۱۳۴۲ را یک روز دیر حساب
 * می‌کرد (فرمول کسری سال‌کبیسه‌ی آن کتابخانه)؛ `jalaali-js` با ICU/Intl (`ca-persian`) و تقویم
 * رسمی/ثبت احوال روی هر نوروز از ۱۱۷۸ تا ۱۵۰۲ یکی است.
 * @param jYear سال شمسی
 * @param jMonth ماه شمسی (1-12)
 * @param jDay روز شمسی
 * @returns تاریخ میلادی
 */
export function toGregorian(jYear: number, jMonth: number, jDay: number): { year: number; month: number; day: number } {
  const { gy, gm, gd } = jalaaliToGregorian(jYear, jMonth, jDay)
  return { year: gy, month: gm, day: gd }
}

/**
 * تبدیل تاریخ میلادی به شمسی — جهت معکوس `toGregorian`، همان الگوریتم و همان بدون‌تایم‌زون بودن.
 * برای یک تاریخ تقویمی محض (نه یک لحظه/timestamp) از این تابع استفاده کنید، نه `Intl`/`Date`.
 * @param gYear سال میلادی
 * @param gMonth ماه میلادی (1-12)
 * @param gDay روز میلادی
 * @returns تاریخ شمسی
 */
export function gregorianToJalali(gYear: number, gMonth: number, gDay: number): { year: number; month: number; day: number } {
  const { jy, jm, jd } = jalaaliToJalali(gYear, gMonth, gDay)
  return { year: jy, month: jm, day: jd }
}

/**
 * آیا سال شمسی کبیسه است (۳۶۶ روز) — الگوریتم دقیق Borkowski از `jalaali-js`، نه تقریب
 * چرخه‌ی ۳۳ساله (ETB-M25-07؛ تقریب قبلی در `@atlas/kyc` با سال‌های کبیسه‌ی واقعی معاصر
 * یکی بود اما منبع دومی برای همان حقیقت تقویمی بود).
 * @param jYear سال شمسی
 */
export function isLeapJalaliYear(jYear: number): boolean {
  return isLeapJalaaliYear(jYear)
}

/**
 * تعداد روزهای یک ماه شمسی (۲۹، ۳۰ یا ۳۱) — منبع یکتا برای این محاسبه؛ به‌جای هر
 * `month <= 6 ? 31 : month <= 11 ? 30 : isLeap ? 30 : 29` دستی در اپ‌ها از این استفاده کنید.
 * @param jYear سال شمسی
 * @param jMonth ماه شمسی (1-12)
 */
export function jalaliMonthLength(jYear: number, jMonth: number): number {
  return jalaaliMonthLength(jYear, jMonth)
}
