export function maskCardNumber(value: string | null | undefined) {
  if (!value) return null
  const digits = value.replace(/\D/g, '')
  return digits.length >= 4 ? `•••• •••• •••• ${digits.slice(-4)}` : '••••'
}

export function maskPhone(value: string | null | undefined) {
  if (!value) return null
  return value.length > 4 ? `${value.slice(0, 3)}***${value.slice(-2)}` : '***'
}

export function financialProjection<T extends { destinationCardNumber: string | null; payerName: string | null; [key: string]: unknown }>(row: T) {
  const { destinationCardNumber, payerName, ...rest } = row
  return { ...rest, destinationCardNumber: maskCardNumber(destinationCardNumber), payerName: payerName ? `${payerName.slice(0, 1)}***` : null }
}
