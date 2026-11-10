// فاز ۲۷ کارت ۰۹ (Q32=الف): شمارهٔ خودکار تاریخ‌دار پارتی برای خروجی تولید — تاریخ شمسی
// از `@atlas/persian-date` می‌آید (هرگز دستی فرمت نمی‌شود)، فرمت فقط یک‌بار این‌جا ساخته
// می‌شود و هیچ‌جای دیگری (کارت‌های ۱۹ و ۲۳) خودش رشته نمی‌سازد.
//
// فرمت: `<کد کالا>-<تاریخ شمسی فشرده (YYYYMMDD، ارقام فارسی)>-<شمارهٔ روز، دو رقمی فارسی>`

import { toJalali } from '@atlas/persian-date'

const PERSIAN_DIGITS = ['۰', '۱', '۲', '۳', '۴', '۵', '۶', '۷', '۸', '۹']

function toPersianDigits(value: string): string {
  return value.replace(/\d/g, (d) => PERSIAN_DIGITS[Number(d)] as string)
}

export interface NextBatchNumberInput {
  productSku: string
  /** لحظه‌ای که به تاریخ شمسی تبدیل می‌شود — این فایل خودش تبدیل می‌کند، صدازننده رشته نمی‌دهد */
  jalaliDate: Date
  /** چندمین شماره‌گذاری همین کالا در همین روز است (از ۱ شروع می‌شود) */
  seqInDay: number
}

export function nextBatchNumber({ productSku, jalaliDate, seqInDay }: NextBatchNumberInput): string {
  const compactDate = toJalali(jalaliDate).replace(/\//g, '')
  const seqPart = toPersianDigits(String(seqInDay).padStart(2, '0'))
  return `${productSku}-${compactDate}-${seqPart}`
}
