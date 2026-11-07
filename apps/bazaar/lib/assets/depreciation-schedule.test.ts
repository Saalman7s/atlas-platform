// فاز ۲۱ کارت ۰۲: تست‌های `monthlyDepreciation`/`bookValueAt` — خالص، بدون ساعت.
// 🔴 این فایل نباید به `Date`/`new Date()`/تایم‌زون سیستم وابسته باشد — `pass:` پک همین
// شمار و نتیجه را زیر `TZ=UTC` هم می‌خواهد؛ چون خودِ ماژول هیچ `Date` نمی‌سازد، این
// خودبه‌خود برقرار است.
import { describe, expect, it } from 'vitest'
import { bookValueAt, monthlyDepreciation, type DepreciableAsset } from './depreciation-schedule'

/** پایه‌ی مشترک تست‌ها — هر تست فقط تفاوتش را override می‌کند. */
function makeAsset(overrides: Partial<DepreciableAsset> = {}): DepreciableAsset {
  return {
    cost: 1_200_000,
    salvageValue: 0,
    method: 'STRAIGHT_LINE',
    usefulLifeYears: 5,
    annualRatePercent: null,
    depreciationStartJalaliYear: 1404,
    depreciationStartJalaliMonth: 2,
    priorAccumulatedDepreciation: 0,
    disposedAtJalaliYear: null,
    disposedAtJalaliMonth: null,
    ...overrides,
  }
}

describe('monthlyDepreciation — STRAIGHT_LINE', () => {
  it('ماهانه = (cost − salvageValue) ÷ (usefulLifeYears × ۱۲)', () => {
    const asset = makeAsset({ cost: 1_200_000, usefulLifeYears: 5 }) // base=1,200,000 / 60 = 20,000
    const result = monthlyDepreciation(asset, 1404, 2) // اولین ماه، میانی (نه آخر)
    expect(result.amount).toBe(20_000)
    expect(result.openingBookValue).toBe(1_200_000)
    expect(result.closingBookValue).toBe(1_180_000)
  })

  it('ماه دوم روی ارزش دفتریِ بعد از ماه اول ادامه می‌دهد', () => {
    const asset = makeAsset({ cost: 1_200_000, usefulLifeYears: 5 })
    const result = monthlyDepreciation(asset, 1404, 3)
    expect(result.openingBookValue).toBe(1_180_000)
    expect(result.amount).toBe(20_000)
    expect(result.closingBookValue).toBe(1_160_000)
  })

  it('ماه آخر عمر مفید مانده را جذب می‌کند؛ Σ کل برابر cost − salvageValue است (مورد تمیز)', () => {
    const asset = makeAsset({ cost: 1_200_000, usefulLifeYears: 5 }) // ۶۰ ماه، شروع از ۱۴۰۴/۰۲
    let sum = 0
    for (let m = 0; m < 60; m++) {
      const year = 1404 + Math.floor((2 - 1 + m) / 12)
      const month = ((2 - 1 + m) % 12) + 1
      sum += monthlyDepreciation(asset, year, month).amount
    }
    expect(sum).toBe(1_200_000)
    // ماه شصت‌و‌یکم باید صفر باشد — بعد از پایان عمر مفید
    const year61 = 1404 + Math.floor((2 - 1 + 60) / 12)
    const month61 = ((2 - 1 + 60) % 12) + 1
    const after = monthlyDepreciation(asset, year61, month61)
    expect(after.amount).toBe(0)
    expect(after.closingBookValue).toBe(0) // salvageValue=0
  })

  it('مورد زشت: cost=1,000,003 و usefulLifeYears=7 — Σ دقیقاً برابر base است، نه کم‌تر یا بیش‌تر', () => {
    const asset = makeAsset({ cost: 1_000_003, salvageValue: 0, usefulLifeYears: 7, depreciationStartJalaliYear: 1400, depreciationStartJalaliMonth: 1 })
    let sum = 0
    for (let m = 0; m < 7 * 12; m++) {
      const year = 1400 + Math.floor(m / 12)
      const month = (m % 12) + 1
      sum += monthlyDepreciation(asset, year, month).amount
    }
    expect(sum).toBe(1_000_003)
  })

  it('🔴 محک ممیزی: prior بزرگ هرگز نباید ارزش دفتری را زیر salvageValue ببرد (یخچال ۱۲۰M، prior ۴۸M)', () => {
    // cost=120M, salvage=0, life=5y=60mo, flat=2M. prior=48M یعنی ارزش دفتری آغازین=72M
    // ⟹ باید دقیقاً بعد از ۳۶ ماه (۷۲M/۲M) به salvageValue برسد، نه بعد از ۶۰ ماه خام.
    const asset = makeAsset({
      cost: 120_000_000,
      salvageValue: 0,
      usefulLifeYears: 5,
      priorAccumulatedDepreciation: 48_000_000,
      depreciationStartJalaliYear: 1400,
      depreciationStartJalaliMonth: 1,
    })
    let sum = 0
    for (let m = 0; m < 60; m++) {
      const year = 1400 + Math.floor(m / 12)
      const month = (m % 12) + 1
      sum += monthlyDepreciation(asset, year, month).amount
    }
    expect(sum).toBe(72_000_000) // base − prior، نه base کامل
    const month36 = monthlyDepreciation(asset, 1403, 1) // ماه ۳۶ از شروع ۱۴۰۰/۰۱
    expect(month36.closingBookValue).toBe(0)
    const month37 = monthlyDepreciation(asset, 1403, 2)
    expect(month37.amount).toBe(0)
    expect(month37.closingBookValue).toBe(0)
  })

  it('🔴 همان محک با salvageValue > ۰ و ماندهٔ غیرمقسوم — ماه جذب مانده دقیقاً به salvage می‌رسد', () => {
    // cost=1,000,000, salvage=100,000, life=5y=60mo ⟹ base=900,000, flat=15,000.
    // prior=752,000 ⟹ ارزش دفتری آغازین=248,000؛ تا salvage مانده ۱۴۸,۰۰۰ — بر ۱۵,۰۰۰
    // بخش‌پذیر نیست: ۹ ماه کامل (۱۳۵,۰۰۰) + ماه دهم مانده (۱۳,۰۰۰)، بعدش صفر.
    const asset = makeAsset({
      cost: 1_000_000,
      salvageValue: 100_000,
      usefulLifeYears: 5,
      priorAccumulatedDepreciation: 752_000,
      depreciationStartJalaliYear: 1400,
      depreciationStartJalaliMonth: 1,
    })
    for (let m = 0; m < 9; m++) {
      expect(monthlyDepreciation(asset, 1400, m + 1).amount).toBe(15_000)
    }
    const month10 = monthlyDepreciation(asset, 1400, 10)
    expect(month10.amount).toBe(13_000) // مانده، نه ۱۵,۰۰۰ خام
    expect(month10.closingBookValue).toBe(100_000) // دقیقاً salvage
    const month11 = monthlyDepreciation(asset, 1400, 11)
    expect(month11.amount).toBe(0)
    expect(month11.closingBookValue).toBe(100_000)

    let sum = 0
    for (let m = 1; m <= 11; m++) sum += monthlyDepreciation(asset, 1400, m).amount
    expect(sum).toBe(148_000) // (cost − prior) − salvageValue
  })

  it('priorAccumulatedDepreciation ارزش دفتری آغازین را کم می‌کند ولی به هیچ ماهی اضافه نمی‌شود', () => {
    const withoutPrior = makeAsset({ priorAccumulatedDepreciation: 0 })
    const withPrior = makeAsset({ priorAccumulatedDepreciation: 300_000 })
    const r1 = monthlyDepreciation(withoutPrior, 1404, 2)
    const r2 = monthlyDepreciation(withPrior, 1404, 2)
    // مبلغ ماه (هزینه) مستقل از prior است — فقط فرمول base/life
    expect(r2.amount).toBe(r1.amount)
    // ولی ارزش دفتری ابتدا/انتها دقیقاً به اندازهٔ prior پایین‌تر است
    expect(r2.openingBookValue).toBe(r1.openingBookValue - 300_000)
    expect(r2.closingBookValue).toBe(r1.closingBookValue - 300_000)
  })
})

describe('monthlyDepreciation — DECLINING_BALANCE', () => {
  it('نرخ روی ارزش دفتریِ ابتدای سال جلالی اعمال می‌شود — دوازده ماهِ یک سال عدد یکسان می‌گیرند', () => {
    const asset = makeAsset({
      method: 'DECLINING_BALANCE',
      usefulLifeYears: null,
      annualRatePercent: 20, // ۲۰٪ سالانه ⟹ ماهانه ۱۰۰۰/۱۲۰۰ = 1/60
      cost: 1_200_000,
      salvageValue: 100_000,
      depreciationStartJalaliYear: 1404,
      depreciationStartJalaliMonth: 1,
    })
    const month1 = monthlyDepreciation(asset, 1404, 1) // bookValueAtStartOfYear = 1,200,000 → 1,200,000*20/1200=20,000
    const month6 = monthlyDepreciation(asset, 1404, 6) // هنوز همان سال ⟹ همان عدد، با وجود کاهش ارزش دفتری ماه‌های قبل
    expect(month1.amount).toBe(20_000)
    expect(month6.amount).toBe(20_000)
  })

  it('سال دوم روی ارزش دفتریِ ابتدای همان سال (نه ماه قبل) دوباره حساب می‌کند', () => {
    const asset = makeAsset({
      method: 'DECLINING_BALANCE',
      usefulLifeYears: null,
      annualRatePercent: 20,
      cost: 1_200_000,
      salvageValue: 0,
      depreciationStartJalaliYear: 1404,
      depreciationStartJalaliMonth: 1,
    })
    // ارزش دفتری ابتدای ۱۴۰۵ = 1,200,000 − ۱۲×20,000 = 960,000 ⟹ ماهانهٔ ۱۴۰۵ = 960,000×20/1200=16,000
    const firstMonthOfYear2 = monthlyDepreciation(asset, 1405, 1)
    expect(firstMonthOfYear2.openingBookValue).toBe(960_000)
    expect(firstMonthOfYear2.amount).toBe(16_000)
  })

  it('هرگز ارزش دفتری را زیر salvageValue نمی‌برد — ماه جذب مانده و بعدش صفر', () => {
    // نرخ خیلی بالا تا در همان سال اول به سقف برسد و تست سریع باشد
    const asset = makeAsset({
      method: 'DECLINING_BALANCE',
      usefulLifeYears: null,
      annualRatePercent: 1100, // ماهانهٔ تئوریک ≈ ۹۱.۷٪ ارزش دفتری
      cost: 1_000_000,
      salvageValue: 200_000,
      depreciationStartJalaliYear: 1404,
      depreciationStartJalaliMonth: 1,
    })
    const month1 = monthlyDepreciation(asset, 1404, 1) // باید دقیقا به ۲۰۰,۰۰۰ برسد و نه کم‌تر
    expect(month1.closingBookValue).toBe(200_000)
    expect(month1.amount).toBe(800_000)
    const month2 = monthlyDepreciation(asset, 1404, 2) // بعد از رسیدن به سقف، صفر برای همیشه
    expect(month2.amount).toBe(0)
    expect(month2.closingBookValue).toBe(200_000)
  })

  it('Σ استهلاک تا رسیدن به سقف دقیقاً برابر cost − salvageValue است', () => {
    const asset = makeAsset({
      method: 'DECLINING_BALANCE',
      usefulLifeYears: null,
      annualRatePercent: 300, // ۲۵٪ ماهانه از ارزش ابتدای سال
      cost: 1_000_000,
      salvageValue: 50_000,
      depreciationStartJalaliYear: 1400,
      depreciationStartJalaliMonth: 1,
    })
    let sum = 0
    for (let m = 0; m < 10 * 12; m++) {
      // ده سال کافی است تا حتما به سقف برسد
      const year = 1400 + Math.floor(m / 12)
      const month = (m % 12) + 1
      sum += monthlyDepreciation(asset, year, month).amount
    }
    expect(sum).toBe(950_000) // cost − salvageValue
  })
})

describe('سه قاعدهٔ قطع', () => {
  it('پیش از depreciationStart هیچ ردیفی نیست و ارزش دفتری دست‌نخورده می‌ماند', () => {
    const asset = makeAsset({ depreciationStartJalaliYear: 1404, depreciationStartJalaliMonth: 5, priorAccumulatedDepreciation: 100_000 })
    const result = monthlyDepreciation(asset, 1404, 4) // یک ماه قبل از شروع
    expect(result.amount).toBe(0)
    expect(result.openingBookValue).toBe(asset.cost - 100_000)
    expect(result.closingBookValue).toBe(asset.cost - 100_000)
  })

  it('بعد از ماه واگذاری هیچ ردیفی نیست؛ خودِ ماه واگذاری استهلاک کامل می‌گیرد', () => {
    const asset = makeAsset({
      cost: 1_200_000,
      usefulLifeYears: 5,
      depreciationStartJalaliYear: 1404,
      depreciationStartJalaliMonth: 1,
      disposedAtJalaliYear: 1404,
      disposedAtJalaliMonth: 6,
    })
    const disposalMonth = monthlyDepreciation(asset, 1404, 6)
    expect(disposalMonth.amount).toBe(20_000) // کامل، نه نصفه
    const afterDisposal = monthlyDepreciation(asset, 1404, 7)
    expect(afterDisposal.amount).toBe(0)
    expect(afterDisposal.closingBookValue).toBe(disposalMonth.closingBookValue) // ارزش دفتری دیگر تغییر نمی‌کند
  })
})

describe('bookValueAt — کمک‌تابع تجمعی', () => {
  it('با closingBookValue همان ماه از monthlyDepreciation یکی است', () => {
    const asset = makeAsset({ cost: 1_200_000, usefulLifeYears: 5 })
    const viaMonthly = monthlyDepreciation(asset, 1404, 4).closingBookValue
    const viaCumulative = bookValueAt(asset, 1404, 4)
    expect(viaCumulative).toBe(viaMonthly)
  })

  it('پیش از شروع، ارزش دفتری اولیه (cost − prior) را برمی‌گرداند', () => {
    const asset = makeAsset({ priorAccumulatedDepreciation: 50_000, depreciationStartJalaliYear: 1404, depreciationStartJalaliMonth: 3 })
    expect(bookValueAt(asset, 1404, 1)).toBe(asset.cost - 50_000)
  })
})

describe('گارد ورودی', () => {
  it('STRAIGHT_LINE بدون usefulLifeYears خطا می‌دهد', () => {
    const asset = makeAsset({ method: 'STRAIGHT_LINE', usefulLifeYears: null })
    expect(() => monthlyDepreciation(asset, 1404, 2)).toThrow()
  })

  it('DECLINING_BALANCE بدون annualRatePercent خطا می‌دهد', () => {
    const asset = makeAsset({ method: 'DECLINING_BALANCE', usefulLifeYears: null, annualRatePercent: null })
    expect(() => monthlyDepreciation(asset, 1404, 2)).toThrow()
  })
})
