import { describe, expect, it } from 'vitest'
import {
  computeSupplierSettlementForInvoice,
  mergeSupplierSettlements,
  type SettlementLineItem,
} from './compute-supplier-settlement'

describe('computeSupplierSettlementForInvoice', () => {
  it('یک فاکتور تک‌تأمین‌کننده — بدهی، درآمد و سود ناخالص درست حساب می‌شود', () => {
    const items: SettlementLineItem[] = [
      { supplierId: 's1', qty: 2, lineTotal: 200_000, purchaseUnitCost: 60_000, discountAmount: 20_000 },
      { supplierId: 's1', qty: 1, lineTotal: 100_000, purchaseUnitCost: 50_000, discountAmount: 10_000 },
    ]
    const [result] = computeSupplierSettlementForInvoice(items)
    expect(result.itemCount).toBe(2)
    expect(result.qty).toBe(3)
    expect(result.debtToSupplier).toBe(2 * 60_000 + 1 * 50_000) // ۱۷۰٬۰۰۰
    expect(result.grossRevenue).toBe(300_000)
    expect(result.discountShare).toBe(30_000) // مجموع تخفیف واقعی اقلام، بدون سرشکن‌سازی
    expect(result.netMargin).toBe(300_000 - 170_000 - 30_000)
  })

  it('فاکتور چندتأمین‌کننده — تخفیف واقعی هر قلم مستقیم به تأمین‌کنندهٔ همان قلم می‌رود', () => {
    const items: SettlementLineItem[] = [
      { supplierId: 's1', qty: 1, lineTotal: 300_000, purchaseUnitCost: 200_000, discountAmount: 60_000 },
      { supplierId: 's2', qty: 1, lineTotal: 100_000, purchaseUnitCost: 70_000, discountAmount: 0 },
    ]
    const shares = computeSupplierSettlementForInvoice(items)
    const s1 = shares.find((s) => s.supplierId === 's1')!
    const s2 = shares.find((s) => s.supplierId === 's2')!
    expect(s1.discountShare).toBe(60_000)
    expect(s2.discountShare).toBe(0)
  })

  it('مجموع discountShare روی همهٔ تأمین‌کنندگان دقیقاً برابر مجموع تخفیف واقعی اقلام فاکتور می‌ماند', () => {
    const items: SettlementLineItem[] = [
      { supplierId: 's1', qty: 1, lineTotal: 111_111, purchaseUnitCost: 50_000, discountAmount: 22_222 },
      { supplierId: 's1', qty: 1, lineTotal: 222_222, purchaseUnitCost: 90_000, discountAmount: 44_444 },
      { supplierId: 's2', qty: 1, lineTotal: 333_333, purchaseUnitCost: 100_000, discountAmount: 11_111 },
    ]
    const shares = computeSupplierSettlementForInvoice(items)
    const totalDiscount = shares.reduce((s, v) => s + v.discountShare, 0)
    const expectedTotal = items.reduce((s, i) => s + i.discountAmount, 0)
    expect(totalDiscount).toBe(expectedTotal)
  })
})

describe('mergeSupplierSettlements', () => {
  it('چند فاکتور را به‌ازای هر تأمین‌کننده جمع می‌زند', () => {
    const invoice1 = computeSupplierSettlementForInvoice([
      { supplierId: 's1', qty: 1, lineTotal: 100_000, purchaseUnitCost: 60_000, discountAmount: 0 },
    ])
    const invoice2 = computeSupplierSettlementForInvoice([
      { supplierId: 's1', qty: 2, lineTotal: 200_000, purchaseUnitCost: 60_000, discountAmount: 0 },
    ])
    const [merged] = mergeSupplierSettlements([invoice1, invoice2])
    expect(merged.itemCount).toBe(2)
    expect(merged.qty).toBe(3)
    expect(merged.grossRevenue).toBe(300_000)
    expect(merged.debtToSupplier).toBe(60_000 + 120_000)
  })
})
