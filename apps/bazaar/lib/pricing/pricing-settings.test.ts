import { describe, expect, it } from 'vitest'
import { computeSellPrice, roundSellPrice } from './compute-sell-price'
import {
  DEFAULT_SELL_PRICING_SETTINGS,
  resolveCostBasis,
  resolveSellPricingSettings,
} from './pricing-settings'

// فاز ۱۷ گام ۳ بخش ج.
//
// 🔴 مهم‌ترین تست این فایل «جاروی سازگاری قهقرایی» پایین است. تست موجود
// `compute-sell-price.test.ts` پنج نمونهٔ واقعی را می‌سنجد و عمداً **دست‌نخورده** ماند؛
// این‌جا همان قاعده روی یک بازهٔ وسیع در برابر پیاده‌سازی دقیقِ دیروز گذاشته می‌شود، تا
// اگر روزی کسی «فقط یک refactor کوچک» روی ضریب بزند، تعاونی و لوازم‌التحریر نمونه بی‌صدا
// قیمتشان عوض نشود.

/** پیاده‌سازی **کلمه‌به‌کلمهٔ** پیش از فاز ۱۷ — مرجع مقایسه، عمداً کپی و بدون تغییر */
function legacyComputeSellPrice(purchasePriceToman: number): number | null {
  const MARKUP = 1.6
  const LOW_PRICE_THRESHOLD = 100_000
  const STEP_BELOW_THRESHOLD = 5_000
  const STEP_AT_OR_ABOVE_THRESHOLD = 10_000

  if (!Number.isFinite(purchasePriceToman) || purchasePriceToman <= 0) return null
  const raw = purchasePriceToman * MARKUP
  const step =
    purchasePriceToman < LOW_PRICE_THRESHOLD ? STEP_BELOW_THRESHOLD : STEP_AT_OR_ABOVE_THRESHOLD
  const rounded = Math.floor(raw / step) * step
  return rounded <= 0 ? null : rounded
}

describe('سازگاری قهقرایی — پیش‌فرض‌ها باید رفتار امروز را مو به مو بازتولید کنند', () => {
  it('روی ۵۰٬۰۰۰ نقطه از ۱ تا ۵٬۰۰۰٬۰۰۰ تومان با پیاده‌سازی قبلی یکی است', () => {
    const mismatches: number[] = []
    for (let purchase = 1; purchase <= 5_000_000; purchase += 100) {
      if (computeSellPrice(purchase, null).sellPrice !== legacyComputeSellPrice(purchase)) {
        mismatches.push(purchase)
      }
    }
    expect(mismatches).toEqual([])
  })

  it('دقیقاً روی خودِ آستانه و یک تومان دو طرفش هم یکی است', () => {
    for (const purchase of [99_999, 100_000, 100_001]) {
      expect(computeSellPrice(purchase, null).sellPrice).toBe(legacyComputeSellPrice(purchase))
    }
  })

  it('اعداد فرد که هیچ‌وقت روی مضرب نمی‌افتند', () => {
    for (const purchase of [1, 3, 7, 4_999, 33_333, 777_777, 1_000_001]) {
      expect(computeSellPrice(purchase, null).sellPrice).toBe(legacyComputeSellPrice(purchase))
    }
  })

  it('پارامتر سوم که صریحاً پیش‌فرض داده شود هم همان نتیجه را می‌دهد', () => {
    expect(computeSellPrice(78_800, null, DEFAULT_SELL_PRICING_SETTINGS).sellPrice).toBe(125_000)
    expect(computeSellPrice(150_000, null, DEFAULT_SELL_PRICING_SETTINGS).sellPrice).toBe(240_000)
  })
})

describe('resolveSellPricingSettings — ادغام سه لایه', () => {
  const NONE = {
    pricingMarkupPercent: null,
    pricingThreshold: null,
    pricingStepBelow: null,
    pricingStepAtOrAbove: null,
  }

  it('بدون سازمان و بدون دسته ⟹ پیش‌فرض کد', () => {
    expect(resolveSellPricingSettings(null, null)).toEqual(DEFAULT_SELL_PRICING_SETTINGS)
    expect(resolveSellPricingSettings(NONE, NONE)).toEqual(DEFAULT_SELL_PRICING_SETTINGS)
  })

  it('سازمان روی پیش‌فرض کد می‌نشیند', () => {
    const s = resolveSellPricingSettings({ ...NONE, pricingMarkupPercent: 220 }, null)
    expect(s.markupPercent).toBe(220)
    expect(s.threshold).toBe(100_000) // بقیه دست‌نخورده
  })

  it('دسته روی سازمان می‌نشیند — و فقط همان فیلدی که تعریف کرده', () => {
    const s = resolveSellPricingSettings(
      { ...NONE, pricingMarkupPercent: 220, pricingStepBelow: 2_000 },
      { ...NONE, pricingMarkupPercent: 300 },
    )
    expect(s.markupPercent).toBe(300) // override دسته
    expect(s.stepBelow).toBe(2_000) // از سازمان ارث رسید
    expect(s.stepAtOrAbove).toBe(10_000) // از پیش‌فرض کد
  })

  it('🔴 صفرِ صریح با «تعریف‌نشده» یکی گرفته نمی‌شود', () => {
    // اگر ادغام با `||` نوشته شده بود، این ۰ بی‌صدا به ۲۲۰ سازمان برمی‌گشت
    const s = resolveSellPricingSettings(
      { ...NONE, pricingMarkupPercent: 220 },
      { ...NONE, pricingMarkupPercent: 0 },
    )
    expect(s.markupPercent).toBe(0)
  })
})

describe('ضریب سفارشی سازمان', () => {
  it('ضریب ۲.۲ عدد جدید می‌دهد', () => {
    const s = resolveSellPricingSettings({
      pricingMarkupPercent: 220,
      pricingThreshold: null,
      pricingStepBelow: null,
      pricingStepAtOrAbove: null,
    })
    // ۵۰٬۰۰۰ × ۲.۲ = ۱۱۰٬۰۰۰ ⟹ زیر آستانه ⟹ گرد ۵ هزار ⟹ ۱۱۰٬۰۰۰
    expect(computeSellPrice(50_000, null, s).sellPrice).toBe(110_000)
    // با پیش‌فرض همان ورودی ۸۰٬۰۰۰ می‌داد
    expect(computeSellPrice(50_000, null).sellPrice).toBe(80_000)
  })

  it('پلهٔ سفارشی ۱٬۰۰۰ تومانی', () => {
    const s = resolveSellPricingSettings({
      pricingMarkupPercent: null,
      pricingThreshold: null,
      pricingStepBelow: 1_000,
      pricingStepAtOrAbove: null,
    })
    expect(computeSellPrice(34_800, null, s).sellPrice).toBe(55_000) // ۵۵٬۶۸۰ ⟹ گرد ۱ هزار
    expect(computeSellPrice(34_900, null, s).sellPrice).toBe(55_000) // ۵۵٬۸۴۰
    expect(computeSellPrice(35_000, null, s).sellPrice).toBe(56_000) // ۵۶٬۰۰۰
  })

  it('🔴 قیمت دستی با هیچ ضریبی بازنویسی نمی‌شود', () => {
    const s = resolveSellPricingSettings({
      pricingMarkupPercent: 500,
      pricingThreshold: null,
      pricingStepBelow: null,
      pricingStepAtOrAbove: null,
    })
    // «دفتر ۵۰ طلقی سیمرغ» — فرمول ۱۲۵٬۰۰۰ می‌داد، عمداً ۱۲۸٬۰۰۰ ثبت شد
    const r = computeSellPrice(80_000, { id: 'x', price: 128_000 }, s)
    expect(r.sellPrice).toBe(128_000)
    expect(r.source).toBe('existing')
  })

  it('پلهٔ صفر صفحه را نمی‌شکند — یعنی «گرد نکن»', () => {
    const s = { markupPercent: 160, threshold: 100_000, stepBelow: 0, stepAtOrAbove: 0 }
    expect(roundSellPrice(55_680, 34_800, s)).toBe(55_680)
    expect(computeSellPrice(34_800, null, s).sellPrice).toBe(55_680)
  })
})

describe('resolveCostBasis — مبنای بهای تمام‌شده', () => {
  it('currentUnitCost بر purchasePrice اولویت دارد', () => {
    expect(resolveCostBasis({ currentUnitCost: 12_000, purchasePrice: 10_000 })).toBe(12_000)
  })

  it('کالای قدیمیِ بدون currentUnitCost به purchasePrice برمی‌گردد', () => {
    expect(resolveCostBasis({ currentUnitCost: null, purchasePrice: 10_000 })).toBe(10_000)
  })

  it('هیچ‌کدام ⟹ null ⟹ نیاز به ورود دستی', () => {
    expect(resolveCostBasis({ currentUnitCost: null, purchasePrice: null })).toBeNull()
    expect(resolveCostBasis(null)).toBeNull()
    expect(computeSellPrice(resolveCostBasis(null) ?? 0, null).needsReview).toBe(true)
  })

  it('🔴 صفر یک بهای معتبر است و به purchasePrice نمی‌افتد', () => {
    // ?? عمدی است نه ||: کالای اهدایی/رایگان بهای صفر دارد، نه «بهای نامعلوم»
    expect(resolveCostBasis({ currentUnitCost: 0, purchasePrice: 10_000 })).toBe(0)
  })
})
