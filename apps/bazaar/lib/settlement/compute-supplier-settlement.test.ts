import { describe, expect, it } from 'vitest'
import {
  computeSupplierSettlementForInvoice,
  mergeSupplierSettlements,
  prorateAcrossLines,
  type SettlementLineItem,
} from './compute-supplier-settlement'

describe('prorateAcrossLines', () => {
  it('مجموع سهم‌ها همیشه دقیقاً برابر مبلغ اصلی می‌ماند، حتی با ارقام فرد', () => {
    const cases: [number[], number][] = [
      [[100_000, 200_000, 300_000], 33_333],
      [[1, 1, 1], 100],
      [[7, 13, 5, 5], 999_999],
    ]
    for (const [weights, amount] of cases) {
      const shares = prorateAcrossLines(weights, amount)
      expect(shares.reduce((s, v) => s + v, 0)).toBe(amount)
    }
  })

  it('سرشکن‌سازی به نسبت وزن است', () => {
    const shares = prorateAcrossLines([100_000, 300_000], 40_000)
    expect(shares[0]).toBe(10_000)
    expect(shares[1]).toBe(30_000)
  })

  it('بدون قلم یا بدون مبلغ، همه صفر است', () => {
    expect(prorateAcrossLines([], 1000)).toEqual([])
    expect(prorateAcrossLines([100, 200], 0)).toEqual([0, 0])
  })
})

describe('computeSupplierSettlementForInvoice', () => {
  it('یک فاکتور تک‌تأمین‌کننده — بدهی، درآمد و سود ناخالص درست حساب می‌شود', () => {
    const items: SettlementLineItem[] = [
      { supplierId: 's1', qty: 2, lineTotal: 200_000, purchaseUnitCost: 60_000 },
      { supplierId: 's1', qty: 1, lineTotal: 100_000, purchaseUnitCost: 50_000 },
    ]
    const [result] = computeSupplierSettlementForInvoice(items, 30_000)
    expect(result.itemCount).toBe(2)
    expect(result.qty).toBe(3)
    expect(result.debtToSupplier).toBe(2 * 60_000 + 1 * 50_000) // ۱۷۰٬۰۰۰
    expect(result.grossRevenue).toBe(300_000)
    expect(result.discountShare).toBe(30_000) // فقط یک تأمین‌کننده — کل تخفیف مال اوست
    expect(result.netMargin).toBe(300_000 - 170_000 - 30_000)
  })

  it('فاکتور چندتأمین‌کننده — تخفیف فاکتور به نسبت مبلغ قلم سرشکن می‌شود', () => {
    const items: SettlementLineItem[] = [
      { supplierId: 's1', qty: 1, lineTotal: 300_000, purchaseUnitCost: 200_000 },
      { supplierId: 's2', qty: 1, lineTotal: 100_000, purchaseUnitCost: 70_000 },
    ]
    const shares = computeSupplierSettlementForInvoice(items, 40_000)
    const s1 = shares.find((s) => s.supplierId === 's1')!
    const s2 = shares.find((s) => s.supplierId === 's2')!
    expect(s1.discountShare).toBe(30_000) // ۷۵٪ از ۴۰هزار
    expect(s2.discountShare).toBe(10_000) // ۲۵٪ از ۴۰هزار
    expect(s1.discountShare + s2.discountShare).toBe(40_000)
  })

  it('چند قلم از یک تأمین‌کننده در فاکتوری با چند تأمین‌کننده — جمع دقیقاً برابر تخفیف فاکتور می‌ماند', () => {
    const items: SettlementLineItem[] = [
      { supplierId: 's1', qty: 1, lineTotal: 111_111, purchaseUnitCost: 50_000 },
      { supplierId: 's1', qty: 1, lineTotal: 222_222, purchaseUnitCost: 90_000 },
      { supplierId: 's2', qty: 1, lineTotal: 333_333, purchaseUnitCost: 100_000 },
    ]
    const shares = computeSupplierSettlementForInvoice(items, 77_777)
    const totalDiscount = shares.reduce((s, v) => s + v.discountShare, 0)
    expect(totalDiscount).toBe(77_777)
  })
})

describe('mergeSupplierSettlements', () => {
  it('چند فاکتور را به‌ازای هر تأمین‌کننده جمع می‌زند', () => {
    const invoice1 = computeSupplierSettlementForInvoice(
      [{ supplierId: 's1', qty: 1, lineTotal: 100_000, purchaseUnitCost: 60_000 }],
      0,
    )
    const invoice2 = computeSupplierSettlementForInvoice(
      [{ supplierId: 's1', qty: 2, lineTotal: 200_000, purchaseUnitCost: 60_000 }],
      0,
    )
    const [merged] = mergeSupplierSettlements([invoice1, invoice2])
    expect(merged.itemCount).toBe(2)
    expect(merged.qty).toBe(3)
    expect(merged.grossRevenue).toBe(300_000)
    expect(merged.debtToSupplier).toBe(60_000 + 120_000)
  })
})
