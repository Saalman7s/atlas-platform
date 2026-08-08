export const vehicleTypeLabels: Record<string, string> = {
  CAR: 'سواری',
  MOTORCYCLE: 'موتور سیکلت',
}

/** حروف مجاز پلاک خودروی سواری ایران (به‌جز حروف اختصاصی دیپلمات/نظامی و غیره). */
export const PLATE_LETTERS = [
  'الف', 'ب', 'پ', 'ت', 'ث', 'ج', 'د', 'ز', 'ژ', 'س', 'ش', 'ص', 'ط', 'ع',
  'ف', 'ق', 'ک', 'گ', 'ل', 'م', 'ن', 'و', 'ه', 'ی',
]

const PERSIAN_DIGITS = '۰۱۲۳۴۵۶۷۸۹'

/** ارقام انگلیسی پلاک را برای نمایش به ارقام فارسی تبدیل می‌کند. */
export function toPersianDigits(value?: string | null): string {
  return (value ?? '').replace(/[0-9]/g, (d) => PERSIAN_DIGITS[Number(d)])
}

