export function toJalali(date: string | Date | null | undefined): string {
  if (!date) return '—'
  const d = date instanceof Date ? date : new Date(date)
  if (isNaN(d.getTime())) return '—'
  return d.toLocaleDateString('fa-IR', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  })
}

export function toJalaliDateTime(date: string | Date | null | undefined): string {
  if (!date) return '—'
  const d = date instanceof Date ? date : new Date(date)
  if (isNaN(d.getTime())) return '—'
  const datePart = d.toLocaleDateString('fa-IR', { year: 'numeric', month: '2-digit', day: '2-digit' })
  const timePart = d.toLocaleTimeString('fa-IR', { hour: '2-digit', minute: '2-digit' })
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
  const jalaliStr = date.toLocaleDateString('fa-IR', { month: 'numeric' })
  const month = parseInt(jalaliStr.replace(/[۰-۹]/g, (d) => '۰۱۲۳۴۵۶۷۸۹'.indexOf(d).toString()))
  return isNaN(month) ? 1 : month
}
