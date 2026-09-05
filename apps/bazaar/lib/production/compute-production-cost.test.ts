import { describe, expect, it } from 'vitest'
import {
  computeOutputYield,
  computeProductionCost,
  computeShortage,
  expectedOutputFromRecipe,
  productionInputAmount,
} from './compute-production-cost'

// فاز ۱۷ گام ۳ — سناریوهای واقعی آوین، همان‌هایی که در تست پذیرش هم اجرا می‌شوند.

describe('بسته‌بندی — حالت غالب آوین', () => {
  it('۱۰۰ واحد فله ⟹ ۲۰۰ بسته، با هزینهٔ بسته‌بندی و ظرف و لیبل', () => {
    // ۱۰۰ کیلو فله × ۵۰٬۰۰۰ = ۵٬۰۰۰٬۰۰۰
    // هزینه‌ها: بسته‌بندی ۳۰۰٬۰۰۰ + ظرف ۲۰۰٬۰۰۰ + لیبل ۱۰۰٬۰۰۰ = ۶۰۰٬۰۰۰
    const r = computeProductionCost([{ qty: 100, unitCost: 50_000 }], 600_000, 200)

    expect(r.inputsTotal).toBe(5_000_000)
    expect(r.expenseTotal).toBe(600_000)
    expect(r.totalCost).toBe(5_600_000)
    expect(r.outputUnitCost).toBe(28_000) // ۵٬۶۰۰٬۰۰۰ ÷ ۲۰۰
    expect(r.roundingDelta).toBe(0) // این یکی دقیقاً بخش‌پذیر است
  })

  it('ناوردا: totalCost === Σ ورودی‌ها + Σ ردیف‌های هزینه', () => {
    const inputs = [{ qty: 100, unitCost: 50_000 }]
    const r = computeProductionCost(inputs, 600_000, 200)
    const sumInputs = inputs.reduce((s, i) => s + productionInputAmount(i.qty, i.unitCost), 0)
    expect(r.totalCost).toBe(sumInputs + 600_000)
  })
})

describe('افت وزنی — بدون هیچ فیلد «افت»', () => {
  it('۱۰۰ کیلو کره ⟹ ۷۰ کیلو روغن زرد: کل بها حفظ، بهای واحد ≈۱.۴۳ برابر', () => {
    const r = computeProductionCost([{ qty: 100, unitCost: 200_000 }], 0, 70)

    expect(r.totalCost).toBe(20_000_000) // کل بهای ۱۰۰ کیلو کره
    expect(r.outputUnitCost).toBe(285_714) // ۲۰٬۰۰۰٬۰۰۰ ÷ ۷۰ = ۲۸۵٬۷۱۴.۲۸…
    // نسبت بهای خروجی به ورودی = ۱۰۰/۷۰ ≈ ۱.۴۲۸۶ — همان افت، بدون فیلد جدا
    expect(r.outputUnitCost / 200_000).toBeCloseTo(100 / 70, 4)
  })

  it('افت با اجرت تولید هم درست جمع می‌زند', () => {
    const r = computeProductionCost([{ qty: 100, unitCost: 200_000 }], 1_400_000, 70)
    expect(r.totalCost).toBe(21_400_000)
    expect(r.outputUnitCost).toBe(305_714) // ۲۱٬۴۰۰٬۰۰۰ ÷ ۷۰ = ۳۰۵٬۷۱۴.۲۸…
  })
})

describe('ترکیب چندورودی — سه‌شیره', () => {
  it('سه ورودی با نسبت‌های نامساوی، جمع بها دقیق', () => {
    const inputs = [
      { qty: 30, unitCost: 120_000 }, // شیرهٔ انگور
      { qty: 20, unitCost: 180_000 }, // شیرهٔ توت
      { qty: 50, unitCost: 90_000 }, // شیرهٔ خرما
    ]
    const r = computeProductionCost(inputs, 500_000, 100)

    expect(r.inputsTotal).toBe(3_600_000 + 3_600_000 + 4_500_000)
    expect(r.inputsTotal).toBe(11_700_000)
    expect(r.totalCost).toBe(12_200_000)
    expect(r.outputUnitCost).toBe(122_000)
    expect(r.roundingDelta).toBe(0)
  })
})

describe('🔴 گرد کردن — تنها جایی که ضرب به کل نمی‌رسد', () => {
  // تصمیم سعید ۱۴۰۵/۰۶/۱۵: outputUnitCost یک Int است و کل بها معمولاً بر outputQty
  // بخش‌پذیر نیست، پس `outputUnitCost × outputQty` **نمی‌تواند** برابر کل باشد.
  // ناوردای واقعی روی totalCost است، و roundingDelta اختلاف را صریح می‌کند.
  it('مبلغ فرد با تعداد خروجیِ بخش‌ناپذیر: totalCost دقیق می‌ماند', () => {
    const r = computeProductionCost([{ qty: 1, unitCost: 1_001 }], 0, 3)

    expect(r.totalCost).toBe(1_001) // 🔴 عدد دقیق و ممیزی‌پذیر
    expect(r.outputUnitCost).toBe(334) // گرد به نزدیک‌ترین تومان
    expect(r.outputUnitCost * 3).toBe(1_002) // ⚠️ ضرب به کل نمی‌رسد — و نباید برسد
    expect(r.roundingDelta).toBe(1) // اختلاف صریح است، پنهان نیست
  })

  it('گرد کردن به نزدیک‌ترین است نه رو به پایین — تا خطا نصف شود', () => {
    // ۱۰۰۰ ÷ ۳ = ۳۳۳.۳۳ ⟹ ۳۳۳ (پایین‌گرد هم همین)
    expect(computeProductionCost([{ qty: 1, unitCost: 1_000 }], 0, 3).outputUnitCost).toBe(333)
    // ۱۰۰۲ ÷ ۴ = ۲۵۰.۵ ⟹ ۲۵۱ (رو به بالا)، پایین‌گرد ۲۵۰ می‌داد
    expect(computeProductionCost([{ qty: 1, unitCost: 1_002 }], 0, 4).outputUnitCost).toBe(251)
  })

  it('روی مجموعه‌ای از اعداد فرد، totalCost همیشه دقیقاً برابر ورودی+هزینه است', () => {
    for (const [unitCost, expense, outputQty] of [
      [7, 3, 3],
      [999_983, 17, 7],
      [1, 0, 999],
      [12_345_679, 87_654_321, 13],
    ] as const) {
      const r = computeProductionCost([{ qty: 1, unitCost }], expense, outputQty)
      expect(r.totalCost).toBe(unitCost + expense)
    }
  })
})

describe('حالت‌های مرزی', () => {
  it('تولید بدون ورودی (فقط هزینه) — مثلاً بسته‌بندی از موجودی امانی', () => {
    const r = computeProductionCost([], 500_000, 10)
    expect(r.totalCost).toBe(500_000)
    expect(r.outputUnitCost).toBe(50_000)
  })

  it('تولید بدون هیچ هزینه‌ای — فروش دست‌نخوردهٔ بسته‌بندی‌شده', () => {
    const r = computeProductionCost([{ qty: 10, unitCost: 1_000 }], 0, 10)
    expect(r.totalCost).toBe(10_000)
    expect(r.outputUnitCost).toBe(1_000)
  })

  it('outputQty صفر ⟹ NaN وارد ستون Int نمی‌شود', () => {
    const r = computeProductionCost([{ qty: 10, unitCost: 1_000 }], 0, 0)
    expect(r.totalCost).toBe(10_000)
    expect(r.outputUnitCost).toBe(0)
    expect(Number.isNaN(r.outputUnitCost)).toBe(false)
  })
})

describe('computeShortage — کمبود ورودی', () => {
  it('موجودی کافی ⟹ صفر', () => {
    expect(computeShortage(10, 100)).toBe(0)
    expect(computeShortage(10, 10)).toBe(0)
  })

  it('موجودی ناکافی ⟹ همان اندازه که کم آمده', () => {
    expect(computeShortage(100, 30)).toBe(70)
    expect(computeShortage(100, 0)).toBe(100)
  })

  it('موجودی منفی (فروش بدون موجودی، حالت مجاز بازار) هم درست حساب می‌شود', () => {
    expect(computeShortage(10, -5)).toBe(15)
  })

  it('🔴 کالای بدون ردیابی موجودی ⟹ کمبود صفر، نه کمبودِ کل مقدار', () => {
    // null یعنی «موجودی برایش معنا ندارد»، نه «موجودی صفر است». یکی‌گرفتنشان یعنی
    // دفتر مغایرت فاز ۱۹ پر از نویز می‌شد.
    expect(computeShortage(100, null)).toBe(0)
  })
})

describe('computeOutputYield — ضایعات خروجی (افزودهٔ ۱۴۰۵/۰۶/۱۵)', () => {
  it('خروجی کمتر از انتظار ⟹ انحراف مثبت و بازده زیر ۱۰۰', () => {
    const r = computeOutputYield(190, 200)
    expect(r.varianceQty).toBe(10)
    expect(r.yieldPercent).toBe(95)
  })

  it('خروجی بیشتر از انتظار ⟹ انحراف منفی', () => {
    const r = computeOutputYield(210, 200)
    expect(r.varianceQty).toBe(-10)
    expect(r.yieldPercent).toBe(105)
  })

  it('بازده به یک رقم اعشار گرد می‌شود', () => {
    expect(computeOutputYield(2, 3).yieldPercent).toBe(66.7)
  })

  it('🔴 انتظار نامعلوم با «انحراف صفر» یکی نیست', () => {
    // اگر این دو یکی گرفته شوند، هر تولیدی که کاربر انتظارش را ننوشته «۱۰۰٪ بازده»
    // نشان می‌داد و گزارش بازده بی‌معنا می‌شد.
    expect(computeOutputYield(190, null)).toEqual({ varianceQty: null, yieldPercent: null })
    expect(computeOutputYield(190, undefined)).toEqual({ varianceQty: null, yieldPercent: null })
    expect(computeOutputYield(190, 0)).toEqual({ varianceQty: null, yieldPercent: null })
  })

  it('انحراف ذخیره نمی‌شود — همیشه از همین دو عدد مشتق است', () => {
    // ناوردا: خروجی + انحراف = انتظار. اگر جایی ستون شود، این می‌تواند بشکند.
    for (const [actual, expected] of [[190, 200], [70, 100], [301, 300]] as const) {
      const r = computeOutputYield(actual, expected)
      expect(actual + r.varianceQty!).toBe(expected)
    }
  })
})

describe('expectedOutputFromRecipe — مقیاس فرمول با ورودی واقعی', () => {
  const recipe = {
    outputQty: 70,
    inputs: [{ productId: 'کره', qty: 100 }],
  }

  it('مصرف کامل فرمول ⟹ همان خروجی فرمول', () => {
    expect(expectedOutputFromRecipe(recipe, [{ productId: 'کره', qty: 100 }])).toBe(70)
  })

  it('نصف مصرف ⟹ نصف خروجی', () => {
    expect(expectedOutputFromRecipe(recipe, [{ productId: 'کره', qty: 50 }])).toBe(35)
  })

  it('🔴 نسبت از کم‌ترین ورودی گرفته می‌شود، نه میانگین', () => {
    // سه‌شیره: اگر یکی از سه ماده نصف فرمول ریخته شده، خروجی هم حداکثر نصف درمی‌آید.
    // با میانگین، انتظار بیش از حد خوش‌بینانه می‌شد و هر تولیدی «کم‌بازده» نشان می‌داد.
    const threeInput = {
      outputQty: 100,
      inputs: [
        { productId: 'انگور', qty: 30 },
        { productId: 'توت', qty: 20 },
        { productId: 'خرما', qty: 50 },
      ],
    }
    const actual = [
      { productId: 'انگور', qty: 30 }, // نسبت ۱
      { productId: 'توت', qty: 10 }, // نسبت ۰.۵  ← محدودکننده
      { productId: 'خرما', qty: 50 }, // نسبت ۱
    ]
    expect(expectedOutputFromRecipe(threeInput, actual)).toBe(50)
  })

  it('مادهٔ فرمول که اصلاً مصرف نشده ⟹ نسبت صفر، نه «نادیده بگیر»', () => {
    const twoInput = {
      outputQty: 100,
      inputs: [
        { productId: 'الف', qty: 10 },
        { productId: 'ب', qty: 10 },
      ],
    }
    expect(expectedOutputFromRecipe(twoInput, [{ productId: 'الف', qty: 10 }])).toBeNull()
  })

  it('فرمول بی‌معنا ⟹ null، نه صفر', () => {
    expect(expectedOutputFromRecipe({ outputQty: 0, inputs: [] }, [])).toBeNull()
    expect(expectedOutputFromRecipe({ outputQty: 70, inputs: [] }, [])).toBeNull()
  })
})
