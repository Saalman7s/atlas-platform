export const MONTH_NAMES = [
  'فروردین', 'اردیبهشت', 'خرداد', 'تیر', 'مرداد', 'شهریور',
  'مهر', 'آبان', 'آذر', 'دی', 'بهمن', 'اسفند',
]

export function monthName(month: number | undefined | null): string {
  if (!month) return ''
  return MONTH_NAMES[month - 1] ?? ''
}

export function isPdfUrl(url: string | null | undefined): boolean {
  return !!url && url.split('?')[0].toLowerCase().endsWith('.pdf')
}

/** Download name like payslip-1405-06.jpg, keeping the stored file extension. */
export function payslipDownloadName(url: string, year?: number, month?: number): string {
  const ext = url.split('?')[0].split('.').pop()?.toLowerCase() || 'jpg'
  const period = year && month ? `${year}-${String(month).padStart(2, '0')}` : 'file'
  return `payslip-${period}.${ext}`
}
