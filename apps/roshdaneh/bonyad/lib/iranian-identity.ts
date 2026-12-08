export function normalizeIranianDigits(value: string): string {
  return value.trim()
    .replace(/[۰-۹]/g, (digit) => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(digit)))
    .replace(/[٠-٩]/g, (digit) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(digit)))
}

/** Validates the Iranian national-code checksum; it does not verify identity against a registry. */
export function isValidIranianNationalCode(value: string): boolean {
  const code = normalizeIranianDigits(value)
  if (!/^\d{10}$/.test(code) || /^(\d)\1{9}$/.test(code)) return false
  const sum = Array.from(code.slice(0, 9), Number).reduce((total, digit, index) => total + digit * (10 - index), 0)
  const remainder = sum % 11
  const checkDigit = Number(code[9])
  return remainder < 2 ? checkDigit === remainder : checkDigit === 11 - remainder
}
