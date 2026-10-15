import { describe, expect, it } from 'vitest'
import { valueStockAt, type ValuationMove } from './valuation'

const d = (day: number) => new Date(2026, 0, day) // روزهای فرضی ۱۴۰۵ — فقط ترتیب مهم است

describe('valueStockAt', () => {
  it('بها از آخرین ورودیِ **قبل از asOf** می‌آید، نه از آخرین ورودی کل دفتر (که بعد از asOf است)', () => {
    const moves: ValuationMove[] = [
      { productId: 'A', qty: 5, unitCost: 100, createdAt: d(1) }, // قدیمی‌ترین
      { productId: 'A', qty: 5, unitCost: 120, createdAt: d(2) }, // آخرینِ تا asOf (باید همین انتخاب شود)
      { productId: 'A', qty: 5, unitCost: 200, createdAt: d(3) }, // آخرین کل دفتر، ولی بعد از asOf — نادیده
    ]
    const asOf = d(2)
    const result = valueStockAt(moves, asOf)
    const line = result.lines.find((l) => l.productId === 'A')
    expect(line).toBeDefined()
    expect(line!.qty).toBe(10) // فقط دو حرکت اول — سومی بعد از asOf است
    expect(line!.unitCost).toBe(120)
    expect(line!.value).toBe(1200)
  })

  it('کالای فقط-ADJUSTMENT (بدون هیچ ورودی باقیمت) ⟹ unitCost null و uncostedProductCount=1 و ارزشش ۰', () => {
    const moves: ValuationMove[] = [{ productId: 'B', qty: 8, unitCost: null, createdAt: d(1) }]
    const result = valueStockAt(moves, d(2))
    const line = result.lines.find((l) => l.productId === 'B')
    expect(line).toBeDefined()
    expect(line!.qty).toBe(8)
    expect(line!.unitCost).toBeNull()
    expect(line!.value).toBe(0)
    expect(result.uncostedProductCount).toBe(1)
    expect(result.negativeQtyProductCount).toBe(0)
  })

  it('موجودی منفی (مجاز از فاز ۰) ⟹ negativeQtyProductCount=1 و ارزشش ۰، حتی اگر بهایی شناخته باشد', () => {
    const moves: ValuationMove[] = [
      { productId: 'C', qty: 2, unitCost: 50, createdAt: d(1) },
      { productId: 'C', qty: -5, unitCost: null, createdAt: d(2) }, // فروش — qty خالص: ۲ − ۵ = −۳
    ]
    const result = valueStockAt(moves, d(3))
    const line = result.lines.find((l) => l.productId === 'C')
    expect(line).toBeDefined()
    expect(line!.qty).toBe(-3)
    expect(line!.value).toBe(0)
    expect(result.negativeQtyProductCount).toBe(1)
    expect(result.uncostedProductCount).toBe(0)
  })

  it('حرکت RETURN بدون بها (unitCost=null) هرگز بهای حل‌شده را بازنویسی نمی‌کند', () => {
    const moves: ValuationMove[] = [
      { productId: 'D', qty: 4, unitCost: 90, createdAt: d(1) }, // ورود خرید، باقیمت
      { productId: 'D', qty: 3, unitCost: null, createdAt: d(2) }, // مرجوعی بدون بهای شناخته‌شده — جدیدتر، ولی نباید جایگزین ۹۰ شود
    ]
    const result = valueStockAt(moves, d(3))
    const line = result.lines.find((l) => l.productId === 'D')
    expect(line).toBeDefined()
    expect(line!.qty).toBe(7) // مقدار هر دو حرکت را می‌بیند
    expect(line!.unitCost).toBe(90) // ولی بها همان خرید می‌ماند، نه null
    expect(line!.value).toBe(630)
  })

  it('کالای با qty خالص صفر در lines نمی‌آید و در هیچ شمارنده‌ای حساب نمی‌شود', () => {
    const moves: ValuationMove[] = [
      { productId: 'E', qty: 5, unitCost: 10, createdAt: d(1) },
      { productId: 'E', qty: -5, unitCost: null, createdAt: d(2) },
    ]
    const result = valueStockAt(moves, d(3))
    expect(result.lines.find((l) => l.productId === 'E')).toBeUndefined()
    expect(result.uncostedProductCount).toBe(0)
    expect(result.negativeQtyProductCount).toBe(0)
  })

  it('totalValue دقیقاً برابر Σ lines.value است — روی ترکیب همهٔ موارد بالا', () => {
    const moves: ValuationMove[] = [
      { productId: 'A', qty: 5, unitCost: 100, createdAt: d(1) },
      { productId: 'A', qty: 5, unitCost: 120, createdAt: d(2) },
      { productId: 'A', qty: 5, unitCost: 200, createdAt: d(3) },
      { productId: 'B', qty: 8, unitCost: null, createdAt: d(1) },
      { productId: 'C', qty: 2, unitCost: 50, createdAt: d(1) },
      { productId: 'C', qty: -5, unitCost: null, createdAt: d(2) },
      { productId: 'D', qty: 4, unitCost: 90, createdAt: d(1) },
      { productId: 'D', qty: 3, unitCost: null, createdAt: d(2) },
      { productId: 'E', qty: 5, unitCost: 10, createdAt: d(1) },
      { productId: 'E', qty: -5, unitCost: null, createdAt: d(2) },
    ]
    const asOf = d(2) // «A» سومین حرکتش (روز ۳) را نمی‌بیند، باقی را کامل می‌بیند
    const result = valueStockAt(moves, asOf)

    const sumOfLines = result.lines.reduce((sum, l) => sum + l.value, 0)
    expect(result.totalValue).toBe(sumOfLines)

    // A: qty=10، unitCost=120 ⟹ 1200 | C: qty=-3 ⟹ 0 | D: qty=7، unitCost=90 ⟹ 630 | B: uncosted ⟹ 0 | E: صفر، حذف
    expect(result.totalValue).toBe(1200 + 0 + 630)
    expect(result.uncostedProductCount).toBe(1) // B
    expect(result.negativeQtyProductCount).toBe(1) // C
    expect(result.lines.find((l) => l.productId === 'E')).toBeUndefined()
  })
})
