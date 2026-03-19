export function formatNumber(value: number | string | null | undefined): string {
  if (value === null || value === undefined || value === '') return '—'
  const num = Number(value)
  if (isNaN(num)) return '—'
  return num.toLocaleString('fa-IR')
}

export function formatRial(value: number | string | null | undefined): string {
  const formatted = formatNumber(value)
  if (formatted === '—') return '—'
  return `${formatted} ریال`
}

export function formatDate(dateStr: string | null | undefined): string {
  if (!dateStr) return '—'
  // If already Jalali format (1404/02/01), return as is
  if (/^\d{4}\/\d{2}\/\d{2}$/.test(dateStr)) return dateStr
  // Try to parse ISO date
  try {
    const d = new Date(dateStr)
    if (isNaN(d.getTime())) return '—'
    return d.toLocaleDateString('fa-IR')
  } catch {
    return dateStr
  }
}
