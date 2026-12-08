// اعتبارسنجی کد ملی ایران و شمارهٔ موبایل (الهام از ir_validation فلاتر)
export function normalizeIranianMobile(value: string): string {
  const digits = value
    .trim()
    .replace(/[۰-۹]/g, (d) => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(d)))
    .replace(/[٠-٩]/g, (d) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)))
    .replace(/[\s()-]/g, '')
    .replace(/^\+98/, '0')
    .replace(/^0098/, '0')
  return digits
}

export function isValidIranianMobile(value: string): boolean {
  const v = normalizeIranianMobile(value)
  return /^09\d{9}$/.test(v)
}

export function isValidIranianNationalCode(value: string): boolean {
  const v = value.trim().replace(/\s/g, '')
  if (!/^\d{10}$/.test(v)) return false
  if (/^(\d)\1{9}$/.test(v)) return false
  const check = Number(v[9])
  const sum =
    [0, 1, 2, 3, 4, 5, 6, 7, 8].reduce((acc, i) => acc + Number(v[i]) * (10 - i), 0) % 11
  const expected = sum < 2 ? sum : 11 - sum
  return expected === check
}

export function isValidUsername(value: string): boolean {
  return /^[A-Za-z0-9_]{3,32}$/.test(value.trim())
}

export function passwordStrength(value: string): 'weak' | 'medium' | 'strong' {
  if (value.length < 8) return 'weak'
  let score = 0
  if (/[a-z]/.test(value)) score++
  if (/[A-Z]/.test(value)) score++
  if (/\d/.test(value)) score++
  if (/[^A-Za-z0-9]/.test(value)) score++
  if (value.length >= 12) score++
  if (score >= 4) return 'strong'
  if (score >= 2) return 'medium'
  return 'weak'
}

export function isValidForeignNationalCode(value: string): boolean {
  const v = value.trim()
  return v.length >= 4 && v.length <= 32
}