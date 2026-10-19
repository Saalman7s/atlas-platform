import { describe, expect, it } from 'vitest'
import { resolveInvoiceItemCost } from './resolve-invoice-item-cost'

// فاز ۱۷ گام ۸ کارت ۱۸.
describe('resolveInvoiceItemCost — بهای تمام‌شدهٔ اسنپ‌شات‌شدهٔ قلم فاکتور', () => {
  it('کالای فقط‌تولیدی (purchasePrice=null) با currentUnitCost اسنپ‌شات می‌شود، نه صفر', () => {
    // دقیقاً سناریوی کارت ۱۳g: محصول تولیدشده هیچ‌وقت purchasePrice نمی‌گیرد
    expect(
      resolveInvoiceItemCost({ currentUnitCost: 17_857, purchasePrice: null }),
    ).toBe(17_857)
  })

  it('کالای خریداری‌شدهٔ معمولی دست‌نخورده می‌ماند — همان purchasePrice قدیمی', () => {
    expect(
      resolveInvoiceItemCost({ currentUnitCost: null, purchasePrice: 10_000 }),
    ).toBe(10_000)
  })

  it('هیچ‌کدام معلوم نیست ⟹ ۰ (نه null، چون ستون DB نیاز به عدد دارد)', () => {
    expect(resolveInvoiceItemCost({ currentUnitCost: null, purchasePrice: null })).toBe(0)
    expect(resolveInvoiceItemCost(null)).toBe(0)
  })

  it('صفرِ صریح در currentUnitCost یک بهای معتبر است، نه «نامعلوم»', () => {
    expect(resolveInvoiceItemCost({ currentUnitCost: 0, purchasePrice: 10_000 })).toBe(0)
  })
})
