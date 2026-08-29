import { describe, expect, it } from 'vitest'
import { computeReturnSplit, type InvoiceShares, type PreviousReturnTotals, type ReturnLineItem } from './compute-return-split'

const ZERO_PREV: PreviousReturnTotals = {
  refundCustomer: 0,
  refundSponsor: 0,
  reversedDiscount: 0,
  eligibleAmount: 0,
}

describe('computeReturnSplit', () => {
  // فاکتور نمونه: total=1_000_000، شرکت ۴۰٪ مشمول، تخفیف ۲۰٪
  // eligibleAmount=1_000_000، sponsorAmount=400_000، discountAmount=200_000، customerAmount=400_000
  const invoice: InvoiceShares = {
    total: 1_000_000,
    customerAmount: 400_000,
    sponsorAmount: 400_000,
    discountAmount: 200_000,
    eligibleAmount: 1_000_000,
  }

  it('مرجوعی کامل در یک مرحله — سه سهم دقیقاً برابر فاکتور', () => {
    const items: ReturnLineItem[] = [{ lineTotal: 1_000_000, discountAmount: 200_000 }]
    const split = computeReturnSplit(items, invoice, ZERO_PREV, true)
    expect(split.totalAmount).toBe(1_000_000)
    expect(split.refundCustomer).toBe(400_000)
    expect(split.refundSponsor).toBe(400_000)
    expect(split.reversedDiscount).toBe(200_000)
    expect(split.refundCustomer + split.refundSponsor + split.reversedDiscount).toBe(split.totalAmount)
    expect(split.eligibleAmount).toBe(1_000_000)
  })

  it('مرجوعی جزئی ۳۰٪ — تخفیف مستقیم از اقلام واقعی، بقیه از تفریق', () => {
    const items: ReturnLineItem[] = [{ lineTotal: 300_000, discountAmount: 60_000 }]
    const split = computeReturnSplit(items, invoice, ZERO_PREV, false)
    expect(split.totalAmount).toBe(300_000)
    expect(split.reversedDiscount).toBe(60_000) // دقیق، نه تخمینی
    expect(split.refundCustomer + split.refundSponsor + split.reversedDiscount).toBe(300_000)
  })

  it('چند مرجوعی جزئی — مجموع دقیقاً برابر فاکتور اصلی می‌ماند', () => {
    // مرجوعی اول: ۳۰٪ (300_000، تخفیف ۶۰_۰۰۰)
    const first = computeReturnSplit([{ lineTotal: 300_000, discountAmount: 60_000 }], invoice, ZERO_PREV, false)

    // مرجوعی دوم: ۵۰٪ (500_000، تخفیف ۱۰۰_۰۰۰)
    const prev2: PreviousReturnTotals = {
      refundCustomer: first.refundCustomer,
      refundSponsor: first.refundSponsor,
      reversedDiscount: first.reversedDiscount,
      eligibleAmount: first.eligibleAmount,
    }
    const second = computeReturnSplit([{ lineTotal: 500_000, discountAmount: 100_000 }], invoice, prev2, false)

    // مرجوعی آخر: ۲۰٪ (200_000، تخفیف ۴۰_۰۰۰) — exhausting
    const prev3: PreviousReturnTotals = {
      refundCustomer: first.refundCustomer + second.refundCustomer,
      refundSponsor: first.refundSponsor + second.refundSponsor,
      reversedDiscount: first.reversedDiscount + second.reversedDiscount,
      eligibleAmount: first.eligibleAmount + second.eligibleAmount,
    }
    const third = computeReturnSplit([{ lineTotal: 200_000, discountAmount: 40_000 }], invoice, prev3, true)

    const totalCustomer = first.refundCustomer + second.refundCustomer + third.refundCustomer
    const totalSponsor = first.refundSponsor + second.refundSponsor + third.refundSponsor
    const totalDiscount = first.reversedDiscount + second.reversedDiscount + third.reversedDiscount
    const totalEligible = first.eligibleAmount + second.eligibleAmount + third.eligibleAmount

    expect(totalCustomer).toBe(invoice.customerAmount)
    expect(totalSponsor).toBe(invoice.sponsorAmount)
    expect(totalDiscount).toBe(invoice.discountAmount)
    expect(totalEligible).toBe(invoice.eligibleAmount)
    expect(totalCustomer + totalSponsor + totalDiscount).toBe(invoice.total)
  })

  it('فاکتور بدون شرکت پشتیبان — sponsorAmount=0', () => {
    const inv: InvoiceShares = {
      total: 500_000,
      customerAmount: 400_000,
      sponsorAmount: 0,
      discountAmount: 100_000,
      eligibleAmount: 0,
    }
    const split = computeReturnSplit([{ lineTotal: 500_000, discountAmount: 100_000 }], inv, ZERO_PREV, true)
    expect(split.refundSponsor).toBe(0)
    expect(split.refundCustomer + split.refundSponsor + split.reversedDiscount).toBe(500_000)
  })

  it('اعداد فرد — بدون اختلاف ریاضی در مرجوعی کامل', () => {
    // عمداً اعداد فرد که ضرب مستقیم اختلاف می‌سازد
    const inv: InvoiceShares = {
      total: 999_999,
      customerAmount: 399_999,
      sponsorAmount: 399_999,
      discountAmount: 200_001,
      eligibleAmount: 999_999,
    }
    const split = computeReturnSplit([{ lineTotal: 999_999, discountAmount: 200_001 }], inv, ZERO_PREV, true)
    expect(split.refundCustomer + split.refundSponsor + split.reversedDiscount).toBe(999_999)
  })

  it('چند قلم با تخفیف متفاوت در یک مرجوعی — تخفیف کل، جمع دقیق اقلام است', () => {
    const items: ReturnLineItem[] = [
      { lineTotal: 200_000, discountAmount: 40_000 }, // مشمول طرح
      { lineTotal: 100_000, discountAmount: 0 }, // غیرمشمول، بدون تخفیف
    ]
    const split = computeReturnSplit(items, invoice, ZERO_PREV, false)
    expect(split.totalAmount).toBe(300_000)
    expect(split.reversedDiscount).toBe(40_000)
  })
})
