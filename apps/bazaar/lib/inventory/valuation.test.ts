import { describe, expect, it } from 'vitest'
import { movingAverageCostAt, valueStockAt, type ValuationMove } from './valuation'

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

  it('رگرسیون bazaar_phase17_verify — «کرهٔ فلهٔ آزمایشی»: +۱۰۰@۱۰۵۰۰، −۱۰۰@۱۰۵۰۰، +۵۰@۱۱۰۰۰ (ق۵، تصحیح کارت ۰۴b)', () => {
    const moves: ValuationMove[] = [
      { productId: 'butter', qty: 100, unitCost: 10_500, createdAt: d(1) },
      { productId: 'butter', qty: -100, unitCost: 10_500, createdAt: d(2) }, // خروج کامل — موجودیِ وزن‌دهی را به ۰ می‌رساند
      { productId: 'butter', qty: 50, unitCost: 11_000, createdAt: d(3) },
    ]
    const result = valueStockAt(moves, d(4))
    const line = result.lines.find((l) => l.productId === 'butter')
    expect(line).toBeDefined()
    expect(line!.qty).toBe(50)
    // کارت ۰۴ (غلط، تجمعی): round((100×10,500+50×11,000)÷150)=round(1,600,000÷150)=10,667 ⟹ 533,350
    // کارت ۰۴b (میانگین متحرک واقعی): +100@10,500 ⟹ runningQty=100, avg=10,500.
    //   −100 (خروج) ⟹ runningQty=0, avg دست‌نخورده. +50@11,000: runningQty(0)<=0 ⟹
    //   ریست — «بهای همان خرید»: avg=11,000 (نه وزنی با موجودیِ از‌بین‌رفته).
    //   value = 50×11,000 = 550,000 — همان عددی که روش پیشاـفاز۱۹ («آخرین ورودی») می‌داد،
    //   ولی اینجا به دلیل ریست‌شدن میانگین روی موجودی صفرشده، نه رونویسی کل کالا.
    expect(line!.unitCost).toBe(11_000)
    expect(line!.value).toBe(550_000)
  })

  it('مثال ردکنندهٔ کارت ۰۴b — خروج ناقص قبل از خرید بعدی: میانگین متحرک واقعی ≠ میانگین تجمعی', () => {
    const moves: ValuationMove[] = [
      { productId: 'G', qty: 10, unitCost: 100, createdAt: d(1) },
      { productId: 'G', qty: -9, unitCost: null, createdAt: d(2) }, // فروش — ۱ واحد باقی می‌ماند
      { productId: 'G', qty: 10, unitCost: 200, createdAt: d(3) },
    ]
    const result = valueStockAt(moves, d(4))
    const line = result.lines.find((l) => l.productId === 'G')
    expect(line).toBeDefined()
    expect(line!.qty).toBe(11)
    // میانگین متحرک واقعی: (1×100 + 10×200) ÷ 11 = 2100 ÷ 11 = 190.9… ⟹ round = 191
    // روش تجمعی غلط کارت ۰۴: (10×100+10×200)÷20 = 150 — متفاوت، همین تفاوت کارت ۰۴ را رد می‌کند
    expect(line!.unitCost).toBe(191)
    expect(line!.value).toBe(11 * 191)
  })

  it('ریست پس از موجودی منفی — خروج بی‌خرید قبلی، بعد خرید باقیمت: بهای همان خرید، نه میانگین با منفی', () => {
    const moves: ValuationMove[] = [
      { productId: 'H', qty: -5, unitCost: null, createdAt: d(1) }, // خروج بدون هیچ ورودی قبلی — موجودیِ وزن‌دهی منفی می‌شود
      { productId: 'H', qty: 10, unitCost: 300, createdAt: d(2) },
    ]
    const result = valueStockAt(moves, d(3))
    const line = result.lines.find((l) => l.productId === 'H')
    expect(line).toBeDefined()
    expect(line!.qty).toBe(5)
    expect(line!.unitCost).toBe(300)
    expect(line!.value).toBe(1500)
  })

  it('ورودی بی‌بها بعد از میانگینِ شناخته‌شده با همان میانگین وارد می‌شود و در خرید بعدی وزن می‌گیرد', () => {
    const moves: ValuationMove[] = [
      { productId: 'I', qty: 10, unitCost: 100, createdAt: d(1) },
      { productId: 'I', qty: 10, unitCost: null, createdAt: d(2) }, // مثلاً مرجوعی بی‌بها — با میانگین فعلی (۱۰۰) وارد می‌شود
      { productId: 'I', qty: 10, unitCost: 200, createdAt: d(3) },
    ]
    const result = valueStockAt(moves, d(4))
    const line = result.lines.find((l) => l.productId === 'I')
    expect(line).toBeDefined()
    expect(line!.qty).toBe(30)
    // (20×100 + 10×200) ÷ 30 = 4000 ÷ 30 = 133.33… ⟹ round = 133
    expect(line!.unitCost).toBe(133)
    expect(line!.value).toBe(30 * 133)
  })

  it('ورودی بی‌بها پیش از هر میانگینی هیچ‌وقت در وزن‌دهی شرکت نمی‌کند — اولین خریدِ باقیمت میانگین را از همان خرید شروع می‌کند', () => {
    const moves: ValuationMove[] = [
      { productId: 'J', qty: 5, unitCost: null, createdAt: d(1) },
      { productId: 'J', qty: 10, unitCost: 200, createdAt: d(2) },
    ]
    const result = valueStockAt(moves, d(3))
    const line = result.lines.find((l) => l.productId === 'J')
    expect(line).toBeDefined()
    expect(line!.qty).toBe(15)
    expect(line!.unitCost).toBe(200)
    expect(line!.value).toBe(3000)
  })

  it('ترتیب ورودی آرایه روی نتیجه اثر ندارد — همان حرکت‌های مثال ردکننده، به‌هم‌ریخته', () => {
    const shuffled: ValuationMove[] = [
      { productId: 'G', qty: 10, unitCost: 200, createdAt: d(3) },
      { productId: 'G', qty: 10, unitCost: 100, createdAt: d(1) },
      { productId: 'G', qty: -9, unitCost: null, createdAt: d(2) },
    ]
    const result = valueStockAt(shuffled, d(4))
    const line = result.lines.find((l) => l.productId === 'G')
    expect(line).toBeDefined()
    expect(line!.qty).toBe(11)
    expect(line!.unitCost).toBe(191)
    expect(line!.value).toBe(11 * 191)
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

describe('movingAverageCostAt', () => {
  it('کالای فروخته‌شده تا صفر هنوز بهای شناخته‌شده دارد — حتی وقتی valueStockAt برایش ردیفی نمی‌سازد (افزودهٔ مدیر، کارت ۰۴b)', () => {
    const moves: ValuationMove[] = [
      { productId: 'K', qty: 10, unitCost: 100, createdAt: d(1) },
      { productId: 'K', qty: -10, unitCost: null, createdAt: d(2) },
    ]
    expect(movingAverageCostAt(moves, d(3))).toBe(100)

    const stockValuation = valueStockAt(moves, d(3))
    expect(stockValuation.lines.find((l) => l.productId === 'K')).toBeUndefined()
  })
})
