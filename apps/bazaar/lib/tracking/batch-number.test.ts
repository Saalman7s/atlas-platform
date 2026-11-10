import { describe, expect, it } from 'vitest'
import { nextBatchNumber } from './batch-number'

describe('nextBatchNumber', () => {
  it('برای یک تاریخ ثابت، رشته‌ای پایدار با ارقام فارسی می‌سازد', () => {
    const jalaliDate = new Date('2026-03-01T06:00:00.000Z') // ۱۰ اسفند ۱۴۰۴ به وقت تهران

    expect(nextBatchNumber({ productSku: 'SKU-001', jalaliDate, seqInDay: 1 })).toBe(
      'SKU-001-۱۴۰۴۱۲۱۰-۰۱',
    )
  })

  it('شمارهٔ روز دو رقمی و با ارقام فارسی است', () => {
    const jalaliDate = new Date('2026-03-01T06:00:00.000Z')

    expect(nextBatchNumber({ productSku: 'SKU-001', jalaliDate, seqInDay: 12 })).toBe(
      'SKU-001-۱۴۰۴۱۲۱۰-۱۲',
    )
  })
})
