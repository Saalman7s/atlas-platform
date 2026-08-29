import { describe, expect, it } from 'vitest'
import {
  computeCategoryDiscount,
  computeSponsorSplit,
  computeSplitWithoutSponsor,
  resolveItemDiscountPercent,
  type InvoiceTotals,
} from './compute-sponsor-split'

describe('computeCategoryDiscount', () => {
  it('تخفیف لوازم‌التحریر ۲۰٪ روی مبلغ قلم', () => {
    expect(computeCategoryDiscount(5_000_000, 20)).toBe(1_000_000)
  })
  it('دستهٔ بدون تخفیف — صفر', () => {
    expect(computeCategoryDiscount(1_000_000, 0)).toBe(0)
  })
})

describe('resolveItemDiscountPercent', () => {
  it('تخفیف محصول اگر تنظیم شده باشد، اولویت دارد', () => {
    expect(resolveItemDiscountPercent(15, 20)).toBe(15)
    expect(resolveItemDiscountPercent(0, 20)).toBe(0) // صفرِ صریح هم معتبر است، نه «تنظیم‌نشده»
  })
  it('بدون تخفیف محصول (null) — از دسته ارث می‌برد', () => {
    expect(resolveItemDiscountPercent(null, 20)).toBe(20)
  })
  it('یک فاکتور با یک کالای دارای تخفیف محصولی و یکی بدون آن — هرکدام درصد درست خودش را می‌گیرد', () => {
    const withProductOverride = resolveItemDiscountPercent(10, 20)
    const withoutOverride = resolveItemDiscountPercent(null, 20)
    expect(computeCategoryDiscount(1_000_000, withProductOverride)).toBe(100_000)
    expect(computeCategoryDiscount(1_000_000, withoutOverride)).toBe(200_000)
  })
})

describe('computeSponsorSplit', () => {
  it('فاکتور ۵ میلیونی فقط لوازم‌التحریر — تخفیف ۱م / شرکت ۲م / مشتری ۲م (سازگاری با فاز ۳)', () => {
    const invoice: InvoiceTotals = { total: 5_000_000, discountAmount: 1_000_000, planEligibleBase: 5_000_000 }
    const r = computeSponsorSplit(invoice, 0)
    expect(r.discountAmount).toBe(1_000_000)
    expect(r.sponsorAmount).toBe(2_000_000)
    expect(r.customerAmount).toBe(2_000_000)
  })

  it('نمونهٔ ترکیبی پیوست ۱ بند ۱-۳: لوازم‌التحریر ۵م + پوشاک ۱م → تخفیف ۱م، شرکت ۲م، مشتری ۳م', () => {
    // پوشاک تخفیف ندارد، پس فقط لوازم‌التحریر در تخفیف کل و پایهٔ مشمول شرکت می‌کند
    const invoice: InvoiceTotals = {
      total: 6_000_000, // ۵م لوازم‌التحریر + ۱م پوشاک
      discountAmount: 1_000_000, // فقط ۲۰٪ از ۵م لوازم‌التحریر
      planEligibleBase: 5_000_000, // فقط لوازم‌التحریر
    }
    const r = computeSponsorSplit(invoice, 0)
    expect(r.sponsorAmount).toBe(2_000_000) // ۴۰٪ × ۵م
    expect(r.discountAmount).toBe(1_000_000)
    expect(r.customerAmount).toBe(3_000_000) // ۶م − ۱م − ۲م
  })

  it('سقف پله‌ای است — سقف بین چند فاکتور همان کد ملی مصرف می‌شود', () => {
    const invoice: InvoiceTotals = { total: 4_000_000, discountAmount: 800_000, planEligibleBase: 4_000_000 }
    const r = computeSponsorSplit(invoice, 2_000_000)
    expect(r.eligibleAmount).toBe(3_000_000) // باقیماندهٔ سقف = ۵م − ۲م = ۳م
    expect(r.sponsorAmount).toBe(1_200_000)
    expect(r.customerAmount).toBe(2_000_000)
    expect(r.remainingCeiling).toBe(0)
  })

  it('سقف تمام‌شده — شرکت سهمی ندارد ولی تخفیف دسته سر جایش است', () => {
    const invoice: InvoiceTotals = { total: 1_000_000, discountAmount: 200_000, planEligibleBase: 1_000_000 }
    const r = computeSponsorSplit(invoice, 5_000_000)
    expect(r.sponsorAmount).toBe(0)
    expect(r.discountAmount).toBe(200_000)
    expect(r.customerAmount).toBe(800_000)
  })

  it('جمع سه سهم همیشه دقیقاً برابر مبلغ فاکتور است، حتی با ارقام فرد', () => {
    for (const total of [1_234_567, 999_999, 7_777_777, 3, 5_000_001]) {
      const invoice: InvoiceTotals = { total, discountAmount: Math.round(total * 0.2), planEligibleBase: total }
      const r = computeSponsorSplit(invoice, 0)
      expect(r.discountAmount + r.sponsorAmount + r.customerAmount).toBe(total)
    }
  })

  it('بند ۱-۶ — نگهبان: تغییر مبلغ اقلام غیرمشمول هیچ اثری روی سهم شرکت و مصرف اعتبار ندارد', () => {
    const base: InvoiceTotals = { total: 6_000_000, discountAmount: 1_000_000, planEligibleBase: 5_000_000 }
    const withMoreClothing: InvoiceTotals = { total: 9_000_000, discountAmount: 1_000_000, planEligibleBase: 5_000_000 }
    const r1 = computeSponsorSplit(base, 0)
    const r2 = computeSponsorSplit(withMoreClothing, 0)
    expect(r1.sponsorAmount).toBe(r2.sponsorAmount)
    expect(r1.eligibleAmount).toBe(r2.eligibleAmount)
    expect(r1.remainingCeiling).toBe(r2.remainingCeiling)
    // فقط سهم مشتری (که همهٔ کل فاکتور را جذب می‌کند) فرق می‌کند
    expect(r2.customerAmount - r1.customerAmount).toBe(3_000_000)
  })
})

describe('computeSplitWithoutSponsor', () => {
  it('مشتری آزاد (بدون طرح) هم تخفیف دسته را می‌گیرد — سهم شرکت صفر', () => {
    const r = computeSplitWithoutSponsor({ total: 6_000_000, discountAmount: 1_000_000 })
    expect(r.discountAmount).toBe(1_000_000)
    expect(r.customerAmount).toBe(5_000_000)
  })
})
