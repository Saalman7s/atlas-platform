import { describe, expect, it } from 'vitest'
import { computeAdjustment } from './compute-adjustment'

describe('computeAdjustment', () => {
  it('واقعیت بیشتر از سیستم → اختلاف مثبت (ورود اصلاحی)', () => {
    expect(computeAdjustment(10, 14)).toEqual({ qty: 4, hasDifference: true })
  })

  it('واقعیت کم‌تر از سیستم → اختلاف منفی (خروج اصلاحی)', () => {
    expect(computeAdjustment(10, 6)).toEqual({ qty: -4, hasDifference: true })
  })

  it('برابر بودن → بدون اختلاف', () => {
    expect(computeAdjustment(10, 10)).toEqual({ qty: 0, hasDifference: false })
  })

  it('موجودی سیستمی منفی هم قابل شمارش است (خودِ سند: موجودی منفی واقعیت است، نه خطا)', () => {
    expect(computeAdjustment(-3, 5)).toEqual({ qty: 8, hasDifference: true })
  })

  it('موجودی شمرده‌شدهٔ منفی یا اعشاری رد می‌شود', () => {
    expect(() => computeAdjustment(10, -1)).toThrow()
    expect(() => computeAdjustment(10, 1.5)).toThrow()
  })
})
