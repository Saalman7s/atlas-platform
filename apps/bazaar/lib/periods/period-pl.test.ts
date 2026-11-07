import { describe, expect, it } from 'vitest'
import { computePeriodPL } from './period-pl'

describe('computePeriodPL', () => {
  it('ق۱ — مثال کره: بدون فروش، cogs باید صفر شود و X (هزینهٔ تبدیل) پیدا شود، نه totalCost کامل', () => {
    // خرید ۱۰۰ کیلو کره تمام‌شده ۱٬۰۰۰٬۰۰۰ → مصرف در تولید + دستمزد ۲۰۰٬۰۰۰ → خروجی ۷۰ کیلو، چیزی فروخته نشده
    const result = computePeriodPL({
      openingInventoryValue: 0,
      purchasesValue: 1_000_000,
      productionConversionValue: 200_000, // X — نه totalCost (۱٬۲۰۰٬۰۰۰)
      closingInventoryValue: 1_200_000,
      revenue: 0,
      periodExpenses: 0,
      nonOperatingIncome: 0,
      nonOperatingExpense: 0,
    })

    expect(result.cogs).toBe(0)
    expect(result.grossProfit).toBe(0)
    expect(result.netProfit).toBe(0)
  })

  it('اگر به‌جای هزینهٔ تبدیل، totalCost کامل پاس داده شود cogs منفی و غلط می‌شود — همان تلهٔ ق۱', () => {
    const wrong = computePeriodPL({
      openingInventoryValue: 0,
      purchasesValue: 1_000_000,
      productionConversionValue: 1_200_000, // اشتباه: این totalCost است نه هزینهٔ تبدیل
      closingInventoryValue: 1_200_000,
      revenue: 0,
      periodExpenses: 0,
      nonOperatingIncome: 0,
      nonOperatingExpense: 0,
    })
    expect(wrong.cogs).toBe(1_000_000) // نتیجهٔ غلط — دلیل همان نگهبانی که نام فیلد می‌دهد
  })

  it('cogs = opening + purchases + productionConversion − closing', () => {
    const result = computePeriodPL({
      openingInventoryValue: 500_000,
      purchasesValue: 2_000_000,
      productionConversionValue: 300_000,
      closingInventoryValue: 800_000,
      revenue: 0,
      periodExpenses: 0,
      nonOperatingIncome: 0,
      nonOperatingExpense: 0,
    })
    expect(result.cogs).toBe(500_000 + 2_000_000 + 300_000 - 800_000) // 2,000,000
  })

  it('grossProfit = revenue − cogs', () => {
    const result = computePeriodPL({
      openingInventoryValue: 0,
      purchasesValue: 1_000_000,
      productionConversionValue: 0,
      closingInventoryValue: 0,
      revenue: 3_000_000,
      periodExpenses: 0,
      nonOperatingIncome: 0,
      nonOperatingExpense: 0,
    })
    expect(result.cogs).toBe(1_000_000)
    expect(result.grossProfit).toBe(2_000_000)
  })

  it('netProfit = operatingProfit (= grossProfit − periodExpenses) وقتی غیرعملیاتی صفر است، و می‌تواند منفی باشد — این خطا نیست (BRIEF ت۲)', () => {
    const result = computePeriodPL({
      openingInventoryValue: 0,
      purchasesValue: 500_000,
      productionConversionValue: 0,
      closingInventoryValue: 0,
      revenue: 400_000,
      periodExpenses: 300_000,
      nonOperatingIncome: 0,
      nonOperatingExpense: 0,
    })
    expect(result.grossProfit).toBe(-100_000)
    expect(result.operatingProfit).toBe(-400_000)
    expect(result.nonOperatingResult).toBe(0)
    expect(result.netProfit).toBe(-400_000)
    expect(result.netProfit).toBeLessThan(0)
  })

  it('ورودی‌ها عیناً در خروجی تکرار می‌شوند — برای نویسندهٔ اسنپ‌شات یک شیء کافی است', () => {
    const input = {
      openingInventoryValue: 1,
      purchasesValue: 2,
      productionConversionValue: 3,
      closingInventoryValue: 4,
      revenue: 5,
      periodExpenses: 6,
      nonOperatingIncome: 7,
      nonOperatingExpense: 8,
    }
    const result = computePeriodPL(input)
    expect(result).toMatchObject(input)
  })

  it('همهٔ صفرها → همه‌چیز صفر', () => {
    const result = computePeriodPL({
      openingInventoryValue: 0,
      purchasesValue: 0,
      productionConversionValue: 0,
      closingInventoryValue: 0,
      revenue: 0,
      periodExpenses: 0,
      nonOperatingIncome: 0,
      nonOperatingExpense: 0,
    })
    expect(result.cogs).toBe(0)
    expect(result.grossProfit).toBe(0)
    expect(result.netProfit).toBe(0)
  })

  it('ق۱۰ — بدون زیان واگذاری nonOperatingExpense باید صفرِ مثبت باشد، نه −0 (collect-period-inputs.ts تله‌ای که −(۰) می‌ساخت)', () => {
    // −0 ورودیِ عمدی: دقیقاً همان مقداری که `-(disposalLossAgg._sum.result ?? 0)` با
    // هیچ ردیف زیانی تولید می‌کرد، پیش از رفع آن با Math.abs.
    const result = computePeriodPL({
      openingInventoryValue: 0,
      purchasesValue: 0,
      productionConversionValue: 0,
      closingInventoryValue: 0,
      revenue: 0,
      periodExpenses: 0,
      nonOperatingIncome: 0,
      nonOperatingExpense: -0,
    })
    expect(Object.is(result.nonOperatingExpense, 0)).toBe(true)
    expect(Object.is(result.nonOperatingExpense, -0)).toBe(false)
    expect(Object.is(result.nonOperatingResult, 0)).toBe(true)
    expect(Object.is(result.nonOperatingResult, -0)).toBe(false)
    expect(Object.is(result.netProfit, 0)).toBe(true)
  })

  // ق۱۰ (افزودهٔ ۱۴۰۵/۰۷/۲۸ به پاسخ ۰۴ به س۲) — واگذاری دارایی ثابت، غیرعملیاتی و جزء netProfit علامت‌دار.

  it('ق۱۰ — فقط سود واگذاری: nonOperatingIncome بالا می‌برد netProfit را فراتر از operatingProfit', () => {
    const result = computePeriodPL({
      openingInventoryValue: 0,
      purchasesValue: 0,
      productionConversionValue: 0,
      closingInventoryValue: 0,
      revenue: 1_000_000,
      periodExpenses: 200_000,
      nonOperatingIncome: 300_000, // سود واگذاری
      nonOperatingExpense: 0,
    })
    expect(result.operatingProfit).toBe(800_000)
    expect(result.nonOperatingResult).toBe(300_000)
    expect(result.netProfit).toBe(1_100_000)
  })

  it('ق۱۰ — فقط زیان واگذاری: nonOperatingExpense پایین می‌برد netProfit را', () => {
    const result = computePeriodPL({
      openingInventoryValue: 0,
      purchasesValue: 0,
      productionConversionValue: 0,
      closingInventoryValue: 0,
      revenue: 1_000_000,
      periodExpenses: 200_000,
      nonOperatingIncome: 0,
      nonOperatingExpense: 150_000, // زیان واگذاری — قدرِ مطلق
    })
    expect(result.operatingProfit).toBe(800_000)
    expect(result.nonOperatingResult).toBe(-150_000)
    expect(result.netProfit).toBe(650_000)
  })

  it('ق۱۰ — هم سود هم زیان واگذاری در یک دوره: هر دو ستون غیرمنفی، تفاضلشان وارد netProfit می‌شود', () => {
    const result = computePeriodPL({
      openingInventoryValue: 0,
      purchasesValue: 0,
      productionConversionValue: 0,
      closingInventoryValue: 0,
      revenue: 1_000_000,
      periodExpenses: 200_000,
      nonOperatingIncome: 500_000, // واگذاری دارایی ۱: سود
      nonOperatingExpense: 350_000, // واگذاری دارایی ۲: زیان
    })
    expect(result.operatingProfit).toBe(800_000)
    expect(result.nonOperatingResult).toBe(150_000)
    expect(result.netProfit).toBe(950_000)
  })

  it('ق۱۰ — یک nonOperatingResult منفی می‌تواند operatingProfit مثبت را به زیان خالص دوره تبدیل کند', () => {
    const result = computePeriodPL({
      openingInventoryValue: 0,
      purchasesValue: 0,
      productionConversionValue: 0,
      closingInventoryValue: 0,
      revenue: 500_000,
      periodExpenses: 300_000,
      nonOperatingIncome: 0,
      nonOperatingExpense: 400_000, // زیان بزرگ واگذاری — بیشتر از کل operatingProfit
    })
    expect(result.operatingProfit).toBe(200_000)
    expect(result.nonOperatingResult).toBe(-400_000)
    expect(result.netProfit).toBe(-200_000)
    expect(result.netProfit).toBeLessThan(0)
  })
})
