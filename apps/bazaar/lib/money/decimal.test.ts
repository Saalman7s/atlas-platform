// کارت ۰۱b — مرز خواندن مبلغ: Decimal در دیتابیس، number در برنامه.
// 🔴 این فایل decimal.ts را ویرایش نمی‌کند — فقط تستش را می‌نویسد.
import { describe, expect, it } from 'vitest'
import { Prisma } from '@prisma/bazaar-client'
import { MAX_SAFE_RIAL, sumRial, toRial, toRialOrNull } from './decimal'

describe('toRial', () => {
  it('یک Decimal به عدد معادلش تبدیل می‌شود', () => {
    expect(toRial(new Prisma.Decimal(12345))).toBe(12345)
  })

  it('یک number بدون تغییر عبور می‌کند', () => {
    expect(toRial(12345)).toBe(12345)
  })

  it('null به ۰ تبدیل می‌شود', () => {
    expect(toRial(null)).toBe(0)
  })

  it('undefined به ۰ تبدیل می‌شود', () => {
    expect(toRial(undefined)).toBe(0)
  })

  it('بالاتر از MAX_SAFE_RIAL throw می‌کند، نه یک عدد ناقص برمی‌گرداند', () => {
    const tooBig = new Prisma.Decimal(MAX_SAFE_RIAL).plus(1)
    expect(() => toRial(tooBig)).toThrow()
  })

  it('خودِ MAX_SAFE_RIAL throw نمی‌کند — سقف شامل است', () => {
    expect(toRial(new Prisma.Decimal(MAX_SAFE_RIAL))).toBe(MAX_SAFE_RIAL)
  })
})

describe('toRialOrNull', () => {
  it('یک Decimal به عدد معادلش تبدیل می‌شود', () => {
    expect(toRialOrNull(new Prisma.Decimal(500))).toBe(500)
  })

  it('null همان null می‌ماند — نه صفر', () => {
    expect(toRialOrNull(null)).toBeNull()
  })

  it('undefined هم null می‌شود', () => {
    expect(toRialOrNull(undefined)).toBeNull()
  })

  it('بالاتر از MAX_SAFE_RIAL throw می‌کند', () => {
    const tooBig = new Prisma.Decimal(MAX_SAFE_RIAL).plus(1)
    expect(() => toRialOrNull(tooBig)).toThrow()
  })
})

describe('sumRial', () => {
  it('نام دیگر toRial است — null به ۰', () => {
    expect(sumRial(null)).toBe(0)
  })

  it('یک Decimal را هم مثل toRial تبدیل می‌کند', () => {
    expect(sumRial(new Prisma.Decimal(999))).toBe(999)
  })
})
