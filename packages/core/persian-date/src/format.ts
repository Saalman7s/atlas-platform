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
