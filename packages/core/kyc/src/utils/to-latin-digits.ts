const PERSIAN_DIGITS = '۰۱۲۳۴۵۶۷۸۹'
const ARABIC_DIGITS = '٠١٢٣٤٥٦٧٨٩'
const NON_LATIN_DIGIT_REGEX = /[۰-۹٠-٩]/g

/** ارقام فارسی/عربی متن (کد ملی، موبایل، تاریخ) را به ارقام لاتین تبدیل می‌کند — زحل فقط لاتین می‌پذیرد. */
export function toLatinDigits(text: string): string {
  return text.replace(NON_LATIN_DIGIT_REGEX, (ch) => {
    const persianIndex = PERSIAN_DIGITS.indexOf(ch)
    if (persianIndex !== -1) return String(persianIndex)
    return String(ARABIC_DIGITS.indexOf(ch))
  })
}
