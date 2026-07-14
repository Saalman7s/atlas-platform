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
 * تبدیل تاریخ شمسی به میلادی
 * @param jYear سال شمسی
 * @param jMonth ماه شمسی (1-12)
 * @param jDay روز شمسی
 * @returns تاریخ میلادی
 */
export function toGregorian(jYear: number, jMonth: number, jDay: number): { year: number; month: number; day: number } {
  // استفاده از react-date-object برای تبدیل دقیق
  // این کتابخانه همان کتابخانه‌ای است که در JalaliDatePicker استفاده می‌شود
  try {
    // استفاده از import داینامیک در سمت سرور
    // نکته: کالندرهای react-date-object (بر خلاف خودِ DateObject) با .default اکسپورت نمی‌شن —
    // قبلاً اینجا `.default` اضافه اشتباهاً باعث می‌شد calendar همیشه undefined بشه و DateObject
    // بی‌صدا به gregorian fallback کنه، یعنی عملاً هیچ تبدیلی انجام نمی‌شد (اعداد شمسی/میلادی قاطی می‌شدن)
    const DateObject = require('react-date-object').default
    const persian = require('react-date-object/calendars/persian')
    
    const jalaliDate = new DateObject({
      year: jYear,
      month: jMonth,
      day: jDay,
      calendar: persian
    })
    
    const gregorianDate = jalaliDate.toDate()
    
    return {
      year: gregorianDate.getFullYear(),
      month: gregorianDate.getMonth() + 1, // JavaScript month is 0-based
      day: gregorianDate.getDate()
    }
  } catch (error) {
    // Fallback: استفاده از الگوریتم ساده در صورت عدم دسترسی به کتابخانه
    console.error('Error in toGregorian:', error)
    // برای سادگی، فرض می‌کنیم تاریخ میلادی همان تاریخ شمسی + 621 سال است (تقریبی)
    return { year: jYear + 621, month: jMonth, day: jDay }
  }
}
