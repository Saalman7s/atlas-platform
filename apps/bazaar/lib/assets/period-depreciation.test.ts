import { describe, expect, it } from 'vitest'
import { jalaliMonthRange, jalaliQuarterRange } from '@/lib/periods/jalali-quarter'
import { jalaliMonthsInRange, resolvePeriodDepreciation } from './period-depreciation'

const Q1_1404 = [
  { jalaliYear: 1404, jalaliMonth: 1 },
  { jalaliYear: 1404, jalaliMonth: 2 },
  { jalaliYear: 1404, jalaliMonth: 3 },
]

describe('resolvePeriodDepreciation', () => {
  it('COVERED — هر ماه داخل دوره یک اجرا دارد ⟹ قید برداشته می‌شود و depreciationExpense جمعِ اجراهاست', () => {
    const result = resolvePeriodDepreciation({
      months: Q1_1404,
      runs: [
        { jalaliYear: 1404, jalaliMonth: 1, totalAmount: 100_000 },
        { jalaliYear: 1404, jalaliMonth: 2, totalAmount: 120_000 },
        { jalaliYear: 1404, jalaliMonth: 3, totalAmount: 90_000 },
      ],
      assetCount: 2,
    })

    expect(result.coverage).toBe('COVERED')
    expect(result.missingMonths).toEqual([])
    expect(result.depreciationExpense).toBe(310_000)
  })

  it('PARTIAL — ماه میانی (دوم از سه) جامانده ⟹ قید فاز ۱۷ می‌ماند و فقط آن ماه در missingMonths است', () => {
    const result = resolvePeriodDepreciation({
      months: Q1_1404,
      runs: [
        { jalaliYear: 1404, jalaliMonth: 1, totalAmount: 100_000 },
        { jalaliYear: 1404, jalaliMonth: 3, totalAmount: 90_000 },
      ],
      assetCount: 1,
    })

    expect(result.coverage).toBe('PARTIAL')
    expect(result.missingMonths).toEqual([{ jalaliYear: 1404, jalaliMonth: 2 }])
    // استهلاک فقط دو ماهِ موجود — ماه جامانده هزینه‌ای ندارد که جمع شود
    expect(result.depreciationExpense).toBe(190_000)
  })

  it('NO_ASSET_REGISTER — سازمان هیچ FixedAsset ندارد ⟹ missingMonths خالی است، نه فهرست کامل ماه‌ها', () => {
    const result = resolvePeriodDepreciation({
      months: Q1_1404,
      runs: [],
      assetCount: 0,
    })

    expect(result.coverage).toBe('NO_ASSET_REGISTER')
    expect(result.missingMonths).toEqual([])
    expect(result.depreciationExpense).toBe(0)
  })

  it('ق۵ — NO_ASSET_REGISTER برنده است حتی وقتی اجراهای یتیم (دارایی حذف‌شده) هر ماه را پوشش می‌دهند', () => {
    const result = resolvePeriodDepreciation({
      months: Q1_1404,
      runs: [
        { jalaliYear: 1404, jalaliMonth: 1, totalAmount: 50_000 },
        { jalaliYear: 1404, jalaliMonth: 2, totalAmount: 50_000 },
        { jalaliYear: 1404, jalaliMonth: 3, totalAmount: 50_000 },
      ],
      assetCount: 0, // همهٔ دارایی‌ها واگذار/حذف شده‌اند
    })

    expect(result.coverage).toBe('NO_ASSET_REGISTER')
    expect(result.missingMonths).toEqual([])
  })

  it('🔴 Σ فقط ماه‌های داخل دوره را می‌شمارد — اجرای ماهِ خارج از دوره نه COVERED می‌سازد و نه در جمع می‌آید', () => {
    const result = resolvePeriodDepreciation({
      months: [{ jalaliYear: 1404, jalaliMonth: 2 }], // فقط اردیبهشت
      runs: [
        { jalaliYear: 1404, jalaliMonth: 1, totalAmount: 100_000 }, // خارج از دوره
        { jalaliYear: 1404, jalaliMonth: 2, totalAmount: 120_000 }, // داخل دوره
        { jalaliYear: 1404, jalaliMonth: 3, totalAmount: 90_000 }, // خارج از دوره
      ],
      assetCount: 1,
    })

    expect(result.coverage).toBe('COVERED')
    expect(result.missingMonths).toEqual([])
    expect(result.depreciationExpense).toBe(120_000)
  })
})

describe('jalaliMonthsInRange', () => {
  it('فصل ۱ سال ۱۴۰۴ (فروردین–خرداد) → دقیقاً سه ماه، به ترتیب', () => {
    const range = jalaliQuarterRange(1404, 1)
    expect(jalaliMonthsInRange(range)).toEqual(Q1_1404)
  })

  it('🔴 مرز اسفند ۱۴۰۴ (سال کبیسه، ۳۰ روز) — فصل ۴ فقط دی/بهمن/اسفند را می‌دهد، بدون سرریز به فروردین ۱۴۰۵', () => {
    const range = jalaliQuarterRange(1404, 4)
    expect(jalaliMonthsInRange(range)).toEqual([
      { jalaliYear: 1404, jalaliMonth: 10 },
      { jalaliYear: 1404, jalaliMonth: 11 },
      { jalaliYear: 1404, jalaliMonth: 12 },
    ])
  })

  it('یک بازهٔ تک‌ماهه (خودِ jalaliMonthRange) → دقیقاً همان یک ماه', () => {
    const range = jalaliMonthRange(1404, 7)
    expect(jalaliMonthsInRange(range)).toEqual([{ jalaliYear: 1404, jalaliMonth: 7 }])
  })
})
