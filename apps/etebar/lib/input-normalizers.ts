/**
 * ETB-M15-07 — ابزارهای تبدیل ارقام فارسی/عربی به لاتین برای فیلدهای عددی فرم‌ها.
 *
 * الگوی react-hook-form: withLatinDigits(register('nationalCode'))
 * الگوی inline-edit (state):   setValue(latinDigitsValue(e.target.value))
 */
import { toLatinDigits } from '@atlas/kyc/utils'
import type { UseFormRegisterReturn } from 'react-hook-form'

/**
 * Wraps a react-hook-form register() result so that Persian/Arabic digit
 * characters (۰-۹ and ٠-٩) are converted to their Latin equivalents in
 * real time as the user types.  Add `inputMode="numeric"` and `dir="ltr"`
 * to the Input alongside this wrapper.
 */
export function withLatinDigits(r: UseFormRegisterReturn): UseFormRegisterReturn {
  const { onChange, ...rest } = r
  return {
    ...rest,
    onChange: (e: React.ChangeEvent<HTMLInputElement>) => {
      const latin = toLatinDigits(e.target.value)
      if (latin !== e.target.value) {
        // Preserve cursor position after in-place replacement.
        const start = e.target.selectionStart
        const end = e.target.selectionEnd
        e.target.value = latin
        e.target.setSelectionRange(start, end)
      }
      return onChange(e)
    },
  }
}

/**
 * Converts Persian/Arabic digits in a plain string value.  Use in
 * inline-edit components that manage their own string state:
 *   onChange={e => setValue(latinDigitsValue(e.target.value))}
 */
export function latinDigitsValue(val: string): string {
  return toLatinDigits(val)
}
