export function formatToman(value: number | null | undefined): string {
  if (value === null || value === undefined) return '—'
  return `${value.toLocaleString('en-US')} تومان`
}

/** Strips everything but digits so a formatted "12,345" input can be parsed back to a number. */
export function parseTomanInput(raw: string): number | null {
  const digits = raw.replace(/[^\d]/g, '')
  if (!digits) return null
  return Number(digits)
}
