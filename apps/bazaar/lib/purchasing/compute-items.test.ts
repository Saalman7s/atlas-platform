import { describe, expect, it } from 'vitest'
import { getUnit, toBaseQty } from '../units/catalog'
import { computePurchaseItems } from './compute-items'

// تست پذیرش ۱ سند فیچر واحد واقعی — سناریوی واقعی شیرهٔ سعید.
describe('محصول کیلوگرمی — ۱۴٫۲۳۵ کیلو × ۶۰٬۰۰۰', () => {
  it('qty (پایه) = 14235، amount = 854100', () => {
    const factor = getUnit('KILOGRAM').factor
    const qtyBase = toBaseQty(14.235, 'KILOGRAM')
    const result = computePurchaseItems(
      [{ productId: 'p1', qty: qtyBase, factor, unitPrice: 60_000 }],
      0,
    )
    if ('error' in result) throw new Error(result.error)
    expect(result.items[0]!.qty).toBe(14235)
    expect(result.items[0]!.amount).toBe(854_100)
    expect(result.items[0]!.netAmount).toBe(854_100)
    expect(result.total).toBe(854_100)
  })
})

describe('کالای COUNT (بدون واحد، factor=۱) — رفتار قدیمی دست‌نخورده', () => {
  it('amount = qty × unitPrice، دقیقاً مثل قبل از فیچر', () => {
    const result = computePurchaseItems(
      [{ productId: 'p1', qty: 10, factor: 1, unitPrice: 25_000 }],
      0,
    )
    if ('error' in result) throw new Error(result.error)
    expect(result.items[0]!.amount).toBe(250_000)
  })
})

// تست پذیرش ۴ — فاکتور چندقلمی با مقدار اعشاری + سرشکن هزینه به نسبت netAmount
describe('چندقلمی با واحد مختلف — ناوردای Σ netAmount === total', () => {
  it('کیلوگرم + عدد با هم', () => {
    const kgFactor = getUnit('KILOGRAM').factor
    const result = computePurchaseItems(
      [
        { productId: 'kg-item', qty: toBaseQty(2.5, 'KILOGRAM'), factor: kgFactor, unitPrice: 40_000 },
        { productId: 'count-item', qty: 3, factor: 1, unitPrice: 15_000 },
      ],
      10_000, // تخفیف کل فاکتور
    )
    if ('error' in result) throw new Error(result.error)
    // ۲٫۵ × ۴۰٬۰۰۰ = ۱۰۰٬۰۰۰ ، ۳ × ۱۵٬۰۰۰ = ۴۵٬۰۰۰ ⟹ subtotal = ۱۴۵٬۰۰۰
    expect(result.subtotal).toBe(145_000)
    const sumNet = result.items.reduce((s, i) => s + i.netAmount, 0)
    expect(sumNet).toBe(result.total)
    expect(result.total).toBe(135_000)
  })
})
