import { describe, expect, it } from 'vitest'
import { computeRepresentativeUnitCost, computeUnitCosts } from './unpack-cost'

describe('computeUnitCosts', () => {
  it('معیار پذیرش سند: خرید یک بسته و فروش تک‌تک همهٔ واحدها → مجموع دقیقاً برابر قیمت بسته', () => {
    // مثال خودِ سند: ۳٬۵۰۰٬۰۰۰ ÷ ۱۲
    const costs = computeUnitCosts(3_500_000, 12)
    expect(costs).toHaveLength(12)
    expect(costs.reduce((sum, c) => sum + c, 0)).toBe(3_500_000)
  })

  it('باقیمانده فقط به آخرین واحدها می‌رود، نه گرد کردن مستقل هرکدام', () => {
    const costs = computeUnitCosts(100, 3) // 33.33 → 33,33,34
    expect(costs).toEqual([33, 33, 34])
    expect(costs.reduce((s, c) => s + c, 0)).toBe(100)
  })

  it('بخش‌پذیر دقیق → همهٔ واحدها برابرند', () => {
    const costs = computeUnitCosts(1200, 12)
    expect(costs.every((c) => c === 100)).toBe(true)
  })

  it('packQty=1 → کل قیمت روی همان یک واحد', () => {
    expect(computeUnitCosts(50_000, 1)).toEqual([50_000])
  })

  it('قیمت صفر مجاز است (مثلاً هدیه) و همه صفر می‌گیرند', () => {
    expect(computeUnitCosts(0, 4)).toEqual([0, 0, 0, 0])
  })

  it('ورودی نامعتبر خطا می‌دهد', () => {
    expect(() => computeUnitCosts(-1, 4)).toThrow()
    expect(() => computeUnitCosts(100, 0)).toThrow()
    expect(() => computeUnitCosts(100.5, 4)).toThrow()
  })
})

describe('computeRepresentativeUnitCost', () => {
  it('نزدیک‌ترین عدد صحیح به تقسیم را برمی‌گرداند', () => {
    expect(computeRepresentativeUnitCost(3_500_000, 12)).toBe(291_667)
  })
})
