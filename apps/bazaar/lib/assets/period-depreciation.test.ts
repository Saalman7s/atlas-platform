import { describe, expect, it } from 'vitest'
import { jalaliMonthRange, jalaliQuarterRange } from '@/lib/periods/jalali-quarter'
import type { DepreciableAsset } from './depreciation-schedule'
import { jalaliMonthsInRange, resolvePeriodDepreciation } from './period-depreciation'

const Q1_1404 = [
  { jalaliYear: 1404, jalaliMonth: 1 },
  { jalaliYear: 1404, jalaliMonth: 2 },
  { jalaliYear: 1404, jalaliMonth: 3 },
]

/** پایه‌ی مشترک — دارایی‌ای که همهٔ فصل ۱ سال ۱۴۰۴ در خدمت است و استهلاکِ غیرصفر
 *  می‌گیرد (۲۰٬۰۰۰ در ماه)، همان الگوی `depreciation-schedule.test.ts`. هر تست فقط
 *  تفاوتش را override می‌کند. */
function makeAsset(overrides: Partial<DepreciableAsset> = {}): DepreciableAsset {
  return {
    cost: 1_200_000,
    salvageValue: 0,
    method: 'STRAIGHT_LINE',
    usefulLifeYears: 5,
    annualRatePercent: null,
    depreciationStartJalaliYear: 1404,
    depreciationStartJalaliMonth: 1,
    priorAccumulatedDepreciation: 0,
    disposedAtJalaliYear: null,
    disposedAtJalaliMonth: null,
    ...overrides,
  }
}

describe('resolvePeriodDepreciation', () => {
  it('COVERED — هر ماهِ انتظاررفته داخل دوره یک اجرا دارد ⟹ قید برداشته می‌شود و depreciationExpense جمعِ اجراهاست', () => {
    const result = resolvePeriodDepreciation({
      months: Q1_1404,
      runs: [
        { jalaliYear: 1404, jalaliMonth: 1, totalAmount: 100_000 },
        { jalaliYear: 1404, jalaliMonth: 2, totalAmount: 120_000 },
        { jalaliYear: 1404, jalaliMonth: 3, totalAmount: 90_000 },
      ],
      assetCount: 2,
      assets: [makeAsset()], // در خدمت و هر سه ماه استهلاکِ غیرصفر می‌گیرد
    })

    expect(result.coverage).toBe('COVERED')
    expect(result.missingMonths).toEqual([])
    expect(result.depreciationExpense).toBe(310_000)
    expect(result.assetCount).toBe(2)
    expect(result.noneSubject).toBe(false)
  })

  it('PARTIAL — ماه میانی (دوم از سه) انتظار می‌رفت و جامانده ⟹ قید فاز ۱۷ می‌ماند و فقط آن ماه در missingMonths است', () => {
    const result = resolvePeriodDepreciation({
      months: Q1_1404,
      runs: [
        { jalaliYear: 1404, jalaliMonth: 1, totalAmount: 100_000 },
        { jalaliYear: 1404, jalaliMonth: 3, totalAmount: 90_000 },
      ],
      assetCount: 1,
      assets: [makeAsset()],
    })

    expect(result.coverage).toBe('PARTIAL')
    expect(result.missingMonths).toEqual([{ jalaliYear: 1404, jalaliMonth: 2 }])
    // استهلاک فقط دو ماهِ موجود — ماه جامانده هزینه‌ای ندارد که جمع شود
    expect(result.depreciationExpense).toBe(190_000)
    expect(result.noneSubject).toBe(false)
  })

  it('NO_ASSET_REGISTER — سازمان هیچ FixedAsset ندارد ⟹ missingMonths خالی است، نه فهرست کامل ماه‌ها، و noneSubject پرچم جدا است', () => {
    const result = resolvePeriodDepreciation({
      months: Q1_1404,
      runs: [],
      assetCount: 0,
      assets: [],
    })

    expect(result.coverage).toBe('NO_ASSET_REGISTER')
    expect(result.missingMonths).toEqual([])
    expect(result.depreciationExpense).toBe(0)
    expect(result.assetCount).toBe(0)
    // ق۱۳/OQ-6: NO_ASSET_REGISTER قید اطلاعاتی جداگانهٔ خودش را دارد — noneSubject
    // (که برای ثبت‌شده‌های «نه مشمول»ست) همیشه false می‌ماند، دو حالت قاطی نمی‌شوند.
    expect(result.noneSubject).toBe(false)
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
      assets: [],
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
      assets: [makeAsset()],
    })

    expect(result.coverage).toBe('COVERED')
    expect(result.missingMonths).toEqual([])
    expect(result.depreciationExpense).toBe(120_000)
  })

  it('ق۱۳ بند ۱ — سازمانی که همهٔ دارایی‌هایش «نه مشمول»اند (هیچ‌کدام تاریخ شروع ندارند) ⟹ COVERED، صفر، noneSubject: true', () => {
    const result = resolvePeriodDepreciation({
      months: Q1_1404,
      runs: [],
      assetCount: 2, // دو FixedAsset ثبت شده، هیچ‌کدام تاریخ آمادهٔ بهره‌برداری ندارند
      assets: [], // پس هیچ‌کدام در لیست «در خدمت» نیست
    })

    expect(result.coverage).toBe('COVERED')
    expect(result.missingMonths).toEqual([])
    expect(result.depreciationExpense).toBe(0)
    expect(result.assetCount).toBe(2)
    expect(result.noneSubject).toBe(true)
  })

  it('OQ-5 = ب — دارایی‌ای که عمر مفیدش پیش از دوره تمام شده مثل «نه مشمول» است، نه جامانده', () => {
    const exhaustedAsset = makeAsset({
      cost: 120_000,
      usefulLifeYears: 1, // ۱۲ ماه؛ شروع ۱۴۰۲/۰۱ یعنی تا ۱۴۰۴ کاملاً مستهلک شده
      depreciationStartJalaliYear: 1402,
      depreciationStartJalaliMonth: 1,
    })

    const result = resolvePeriodDepreciation({
      months: Q1_1404,
      runs: [],
      assetCount: 1,
      assets: [exhaustedAsset],
    })

    expect(result.coverage).toBe('COVERED')
    expect(result.missingMonths).toEqual([])
    expect(result.depreciationExpense).toBe(0)
    expect(result.noneSubject).toBe(true)
  })

  it('ماهِ پیش از تنها ماه شروع دارایی انتظار نمی‌رود — نبودِ اجرا در آن ماه جاماندگی نیست', () => {
    const asset = makeAsset({ depreciationStartJalaliYear: 1404, depreciationStartJalaliMonth: 2 })

    const result = resolvePeriodDepreciation({
      months: Q1_1404,
      runs: [
        { jalaliYear: 1404, jalaliMonth: 2, totalAmount: 20_000 },
        { jalaliYear: 1404, jalaliMonth: 3, totalAmount: 20_000 },
      ],
      assetCount: 1,
      assets: [asset],
    })

    expect(result.coverage).toBe('COVERED')
    expect(result.missingMonths).toEqual([])
    expect(result.depreciationExpense).toBe(40_000)
    expect(result.noneSubject).toBe(false)
  })

  it('ماهِ بعد از واگذاری انتظار نمی‌رود — نبودِ اجرا در آن ماه جاماندگی نیست', () => {
    const asset = makeAsset({ disposedAtJalaliYear: 1404, disposedAtJalaliMonth: 2 })

    const result = resolvePeriodDepreciation({
      months: Q1_1404,
      runs: [
        { jalaliYear: 1404, jalaliMonth: 1, totalAmount: 20_000 },
        { jalaliYear: 1404, jalaliMonth: 2, totalAmount: 20_000 },
        // ماه سوم — بعد از واگذاری — هیچ اجرایی ندارد و نباید جامانده حساب شود
      ],
      assetCount: 1,
      assets: [asset],
    })

    expect(result.coverage).toBe('COVERED')
    expect(result.missingMonths).toEqual([])
    expect(result.depreciationExpense).toBe(40_000)
  })

  it('اجرای یک ماهِ غیرمنتظره (یتیم) باز هم در depreciationExpense جمع می‌شود، ولی coverage/missingMonths را عوض نمی‌کند', () => {
    const result = resolvePeriodDepreciation({
      months: Q1_1404,
      runs: [{ jalaliYear: 1404, jalaliMonth: 2, totalAmount: 75_000 }],
      assetCount: 1, // دارایی هست ولی «نه مشمول» است — هیچ ماهی انتظار نمی‌رود
      assets: [],
    })

    expect(result.coverage).toBe('COVERED')
    expect(result.missingMonths).toEqual([])
    expect(result.depreciationExpense).toBe(75_000)
    expect(result.noneSubject).toBe(true)
  })

  it('دورهٔ آمیخته — یک دارایی همیشه در خدمت و یکی هنوز «نه مشمول» ⟹ PARTIAL با فهرست درست ماه‌های جامانده', () => {
    const inService = makeAsset()
    // دارایی دومِ «نه مشمول» هرگز وارد `assets` نمی‌شود (کارت ۳۶، ق۱۳ بند ۱) — خوانندهٔ
    // دیتابیس (کارت ۳۶) همین حالا با `depreciationStartJalaliYear: { not: null }` فیلترش
    // می‌کند؛ این تست فقط اثرش روی `assetCount` (۲ ثبت‌شده، یکی‌شان در این آرایه) را می‌سنجد.

    const result = resolvePeriodDepreciation({
      months: Q1_1404,
      runs: [{ jalaliYear: 1404, jalaliMonth: 1, totalAmount: 20_000 }],
      assetCount: 2,
      // دارایی «نه مشمول» هرگز وارد این آرایه نمی‌شود (کارت ۳۶) — همین‌جا هم تکرار نشده
      assets: [inService],
    })

    expect(result.coverage).toBe('PARTIAL')
    expect(result.missingMonths).toEqual([
      { jalaliYear: 1404, jalaliMonth: 2 },
      { jalaliYear: 1404, jalaliMonth: 3 },
    ])
    expect(result.depreciationExpense).toBe(20_000)
    expect(result.noneSubject).toBe(false)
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
