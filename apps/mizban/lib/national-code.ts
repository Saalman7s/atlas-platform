/**
 * منبع واحد قاعده‌ی کد ملی (۱۰ رقم + الگوریتم checksum ایران).
 * هرگز این منطق را در جای دیگری تکرار نکنید.
 */
export function isValidNationalCode(code: string): boolean {
  if (!/^\d{10}$/.test(code)) return false
  if (/^(\d)\1{9}$/.test(code)) return false

  let sum = 0
  for (let i = 0; i < 9; i++) sum += parseInt(code[i], 10) * (10 - i)
  const rem = sum % 11
  const check = parseInt(code[9], 10)
  return (rem < 2 && check === rem) || (rem >= 2 && check === 11 - rem)
}
