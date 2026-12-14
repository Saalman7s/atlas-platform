export function csvEscape(value: unknown): string {
  if (value == null) return ''
  const text = String(value)
  const str = typeof value === 'string' && /^\s*[=+@-]/u.test(text) ? `'${text}` : text
  return /[",\r\n]/u.test(str) ? `"${str.replace(/"/g, '""')}"` : str
}
