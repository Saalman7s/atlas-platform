// شبکه‌ی ماه شمسی — @atlas/persian-date چنین هلپری ندارد (فقط toJalali/toJalaliDateTime/
// formatJalali/jalaliToIso/getJalaliYear/getJalaliMonth/toGregorian/JalaliDatePicker صادر
// می‌کند)، طبق تله‌ی مستندشده‌ی spec خودمان می‌سازیم. تکنیک jalaliDayOfMonth همان چیزی است
// که apps/etebar/lib/utils/billing-period.ts با Intl.DateTimeFormat('fa-IR-u-ca-persian', …)
// استفاده می‌کند — کپی همان الگو، نه یک محاسبه‌ی دستی نامطمئن.
//
// این فایل «خالص» است (بدون import از @/lib/db) تا هم در صفحه‌ی سرور و هم در
// calendar-panel.tsx کلاینتی امن باشد؛ toGregorian از @atlas/persian-date از قبل در
// کامپوننت‌های 'use client' دیگر (apps/etebar) استفاده شده — در باندل کلاینت مشکلی ندارد.
import { toGregorian } from '@atlas/persian-date'

const PERSIAN_DIGITS = '۰۱۲۳۴۵۶۷۸۹'

function persianDigitsToEnglish(str: string): string {
  return str.replace(/[۰-۹]/g, (d) => PERSIAN_DIGITS.indexOf(d).toString())
}

/** روز از ماه شمسی (۱ تا ۲۹/۳۰/۳۱) برای یک تاریخ میلادی دلخواه */
export function jalaliDayOfMonth(date: Date): number {
  const parts = new Intl.DateTimeFormat('fa-IR-u-ca-persian', { day: 'numeric', timeZone: 'Asia/Tehran' }).formatToParts(date)
  return parseInt(persianDigitsToEnglish(parts.find((p) => p.type === 'day')?.value || '1'), 10)
}

/** تعداد روزهای یک ماه شمسی + اندیس روز هفته‌ی روز اول ماه (۰=شنبه … ۶=جمعه) */
export function getJalaliMonthGrid(jYear: number, jMonth: number): { monthLength: number; firstWeekday: number } {
  const g1 = toGregorian(jYear, jMonth, 1)
  const d1 = new Date(g1.year, g1.month - 1, g1.day)

  const { year: nextJYear, month: nextJMonth } = shiftJalaliMonth(jYear, jMonth, 1)
  const g2 = toGregorian(nextJYear, nextJMonth, 1)
  const d2 = new Date(g2.year, g2.month - 1, g2.day)

  const monthLength = Math.round((d2.getTime() - d1.getTime()) / 86_400_000)
  // Date.getDay(): یکشنبه=۰ … شنبه=۶ ← هفته‌ی شمسی: شنبه=۰ … جمعه=۶
  const firstWeekday = (d1.getDay() + 1) % 7

  return { monthLength, firstWeekday }
}

/** ماه/سال شمسی را با آفست (مثبت یا منفی) جابه‌جا می‌کند — برای دکمه‌ی ماه قبل/بعد */
export function shiftJalaliMonth(jYear: number, jMonth: number, delta: number): { year: number; month: number } {
  const total = jMonth - 1 + delta
  const year = jYear + Math.floor(total / 12)
  const month = ((total % 12) + 12) % 12 + 1
  return { year, month }
}

export const JALALI_MONTH_NAMES = [
  'فروردین', 'اردیبهشت', 'خرداد', 'تیر', 'مرداد', 'شهریور',
  'مهر', 'آبان', 'آذر', 'دی', 'بهمن', 'اسفند',
]
