import { describe, expect, it } from 'vitest'
import { computeGrossProfit, computeItemProfit, sumItemsProfit } from './compute-gross-profit'

describe('computeItemProfit', () => {
  it('lineTotal منهای تخفیف منهای بهای تمام‌شده', () => {
    expect(computeItemProfit({ qty: 3, lineTotal: 300_000, discountAmount: 20_000, purchaseUnitCost: 50_000 }))
      .toBe(300_000 - 20_000 - 50_000 * 3) // 130,000
  })

  it('بدون تخفیف', () => {
    expect(computeItemProfit({ qty: 2, lineTotal: 100_000, discountAmount: 0, purchaseUnitCost: 30_000 }))
      .toBe(40_000)
  })
})

describe('sumItemsProfit', () => {
  it('جمع چند قلم', () => {
    const items = [
      { qty: 1, lineTotal: 100_000, discountAmount: 0, purchaseUnitCost: 40_000 },
      { qty: 2, lineTotal: 200_000, discountAmount: 10_000, purchaseUnitCost: 60_000 },
    ]
    expect(sumItemsProfit(items)).toBe(60_000 + 70_000)
  })

  it('آرایهٔ خالی صفر می‌دهد', () => {
    expect(sumItemsProfit([])).toBe(0)
  })
})

describe('computeGrossProfit', () => {
  it('سود مرجوعی از سود فاکتورها کم می‌شود', () => {
    const invoiceItems = [{ qty: 5, lineTotal: 500_000, discountAmount: 0, purchaseUnitCost: 60_000 }] // profit 200,000
    const returnItems = [{ qty: 1, lineTotal: 100_000, discountAmount: 0, purchaseUnitCost: 60_000 }] // profit 40,000
    expect(computeGrossProfit(invoiceItems, returnItems)).toBe(160_000)
  })

  it('بدون مرجوعی برابر سود فاکتورهاست', () => {
    const invoiceItems = [{ qty: 1, lineTotal: 100_000, discountAmount: 0, purchaseUnitCost: 40_000 }]
    expect(computeGrossProfit(invoiceItems, [])).toBe(60_000)
  })
})
