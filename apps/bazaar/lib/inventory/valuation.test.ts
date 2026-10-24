import { describe, expect, it } from 'vitest'
import { valueStockAt, type ValuationMove } from './valuation'

const d = (day: number) => new Date(2026, 0, day) // روزهای فرضی ۱۴۰۵ — فقط ترتیب مهم است

describe('valueStockAt', () => {
  it('دو ورودی باقیمت با بهای متفاوت ⟹ میانگین موزون دستی‌حساب‌شده (پ۱۳، OQ-1 ج)', () => {
    const moves: ValuationMove[] = [
      { productId: 'A', qty: 10, unitCost: 100, createdAt: d(1) },
      { productId: 'A', qty: 5, unitCost: 130, createdAt: d(2) },
    ]
    const result = valueStockAt(moves, d(3))
    const line = result.lines.find((l) => l.productId === 'A')
    expect(line).toBeDefined()
    expect(line!.qty).toBe(15)
    // دستی: (10×100 + 5×130) ÷ 15 = 1650 ÷ 15 = 110 — تقسیم‌پذیر، بدون گرد کردن
    expect(line!.unitCost).toBe(110)
    expect(line!.value).toBe(1650)
  })

  it('حرکتی بعد از asOf نادیده گرفته می‌شود — حتی اگر از همهٔ حرکت‌های دیگر جدیدتر باشد', () => {
    const moves: ValuationMove[] = [
      { productId: 'A', qty: 5, unitCost: 100, createdAt: d(1) },
      { productId: 'A', qty: 5, unitCost: 200, createdAt: d(5) }, // بعد از asOf — نباید در میانگین باشد
    ]
    const asOf = d(2)
    const result = valueStockAt(moves, asOf)
    const line = result.lines.find((l) => l.productId === 'A')
    expect(line).toBeDefined()
    expect(line!.qty).toBe(5)
    expect(line!.unitCost).toBe(100)
    expect(line!.value).toBe(500)
  })

  it('ورودی با بهای صریح صفر (اشانتیون) ⟹ در میانگین شرکت می‌کند و آن را به نسبت مقدارش پایین می‌کشد، کالا را صفر نمی‌کند', () => {
    const moves: ValuationMove[] = [
      { productId: 'A', qty: 10, unitCost: 100, createdAt: d(1) },
      { productId: 'A', qty: 10, unitCost: 0, createdAt: d(2) }, // ورودی رایگان، صریحاً صفر — null نیست (ق۱۰)
    ]
    const result = valueStockAt(moves, d(3))
    const line = result.lines.find((l) => l.productId === 'A')
    expect(line).toBeDefined()
    expect(line!.qty).toBe(20)
    // (10×100 + 10×0) ÷ 20 = 1000 ÷ 20 = 50 — نه ۱۰۰ (نادیده گرفتن ورودی رایگان)، نه ۰ (صفر کردن کل کالا)
    expect(line!.unitCost).toBe(50)
    expect(line!.value).toBe(1000)
  })

  it('ورودیِ بی‌بها (unitCost=null) از میانگین کنار گذاشته می‌شود، نه با بهای صفر وارد — اگر تنها ورودی باشد کالا uncosted می‌ماند', () => {
    const moves: ValuationMove[] = [{ productId: 'F', qty: 6, unitCost: null, createdAt: d(1) }]
    const result = valueStockAt(moves, d(2))
    const line = result.lines.find((l) => l.productId === 'F')
    expect(line).toBeDefined()
    expect(line!.qty).toBe(6)
    expect(line!.unitCost).toBeNull()
    expect(line!.value).toBe(0)
    expect(result.uncostedProductCount).toBe(1)
  })

  it('رگرسیون bazaar_phase17_verify — «کرهٔ فلهٔ آزمایشی»: +۱۰۰@۱۰۵۰۰، −۱۰۰@۱۰۵۰۰، +۵۰@۱۱۰۰۰ (ق۵)', () => {
    const moves: ValuationMove[] = [
      { productId: 'butter', qty: 100, unitCost: 10_500, createdAt: d(1) },
      { productId: 'butter', qty: -100, unitCost: 10_500, createdAt: d(2) }, // خروج — در میانگین شرکت نمی‌کند
      { productId: 'butter', qty: 50, unitCost: 11_000, createdAt: d(3) },
    ]
    const result = valueStockAt(moves, d(4))
    const line = result.lines.find((l) => l.productId === 'butter')
    expect(line).toBeDefined()
    expect(line!.qty).toBe(50)
    // روش قدیم («آخرین ورودی باقیمت»): unitCost=11,000 ⟹ value=550,000 (ق۵)
    // روش تازه (پ۱۳، OQ-1 ج): میانگین موزون = round((100×10,500 + 50×11,000) ÷ 150)
    //   = round(1,600,000 ÷ 150) = round(10,666.67) = 10,667 ⟹ value = 50×10,667 = 533,350
    expect(line!.unitCost).toBe(10_667)
    expect(line!.value).toBe(533_350)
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

    // A: qty=10، میانگین (5×100+5×120)÷10=110 ⟹ 1100 | C: qty=-3 ⟹ 0 | D: qty=7، unitCost=90 ⟹ 630 | B: uncosted ⟹ 0 | E: صفر، حذف
    expect(result.totalValue).toBe(1100 + 0 + 630)
    expect(result.uncostedProductCount).toBe(1) // B
    expect(result.negativeQtyProductCount).toBe(1) // C
    expect(result.lines.find((l) => l.productId === 'E')).toBeUndefined()
  })
})
