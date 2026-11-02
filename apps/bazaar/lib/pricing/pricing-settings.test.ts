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

/**
 * پیاده‌سازی **کلمه‌به‌کلمهٔ** پیش از فاز ۱۷ — مرجع مقایسه، عمداً کپی و بدون تغییر در
 * قاعده. ۰۴، ۱۴۰۵/۰۸/۱۰ (OQ-4): سه ثابت پولی ×۱۰ شدند تا در مقیاس ریال با
 * `DEFAULT_SELL_PRICING_SETTINGS` قابل‌مقایسه بمانند؛ `MARKUP` چون درصد است عوض نشد.
 */
function legacyComputeSellPrice(purchasePriceRial: number): number | null {
  const MARKUP = 1.6
  const LOW_PRICE_THRESHOLD = 1_000_000
  const STEP_BELOW_THRESHOLD = 50_000
  const STEP_AT_OR_ABOVE_THRESHOLD = 100_000

  if (!Number.isFinite(purchasePriceRial) || purchasePriceRial <= 0) return null
  const raw = purchasePriceRial * MARKUP
  const step =
    purchasePriceRial < LOW_PRICE_THRESHOLD ? STEP_BELOW_THRESHOLD : STEP_AT_OR_ABOVE_THRESHOLD
  const rounded = Math.floor(raw / step) * step
  return rounded <= 0 ? null : rounded
}

describe('سازگاری قهقرایی — پیش‌فرض‌ها باید رفتار امروز را مو به مو بازتولید کنند', () => {
  it('روی ۵۰٬۰۰۰ نقطه از ۱ تا ۵۰٬۰۰۰٬۰۰۰ ریال با پیاده‌سازی قبلی یکی است', () => {
    const mismatches: number[] = []
    for (let purchase = 1; purchase <= 50_000_000; purchase += 1_000) {
      if (computeSellPrice(purchase, null).sellPrice !== legacyComputeSellPrice(purchase)) {
        mismatches.push(purchase)
      }
    }
    expect(mismatches).toEqual([])
  })

  it('دقیقاً روی خودِ آستانه و یک ریال دو طرفش هم یکی است', () => {
    for (const purchase of [999_999, 1_000_000, 1_000_001]) {
      expect(computeSellPrice(purchase, null).sellPrice).toBe(legacyComputeSellPrice(purchase))
    }
  })

  it('اعداد فرد که هیچ‌وقت روی مضرب نمی‌افتند', () => {
    // عمداً دست‌نخورده (OQ-4): مقایسه با legacyComputeSellPrice برای هر ورودی برابر
    // است، چون هر دو طرف با یک قاعده و یک مجموعه ثابت کار می‌کنند — نسبت به مقیاس عدد
    // ورودی بی‌تفاوت است.
    for (const purchase of [1, 3, 7, 4_999, 33_333, 777_777, 1_000_001]) {
      expect(computeSellPrice(purchase, null).sellPrice).toBe(legacyComputeSellPrice(purchase))
    }
  })

  it('پارامتر سوم که صریحاً پیش‌فرض داده شود هم همان نتیجه را می‌دهد', () => {
    expect(computeSellPrice(788_000, null, DEFAULT_SELL_PRICING_SETTINGS).sellPrice).toBe(
      1_250_000,
    )
    expect(computeSellPrice(1_500_000, null, DEFAULT_SELL_PRICING_SETTINGS).sellPrice).toBe(
      2_400_000,
    )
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
    expect(s.threshold).toBe(1_000_000) // بقیه دست‌نخورده
  })

  it('دسته روی سازمان می‌نشیند — و فقط همان فیلدی که تعریف کرده', () => {
    const s = resolveSellPricingSettings(
      { ...NONE, pricingMarkupPercent: 220, pricingStepBelow: 2_000 },
      { ...NONE, pricingMarkupPercent: 300 },
    )
    expect(s.markupPercent).toBe(300) // override دسته
    expect(s.stepBelow).toBe(2_000) // از سازمان ارث رسید
    expect(s.stepAtOrAbove).toBe(100_000) // از پیش‌فرض کد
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
    // ۵۰۰٬۰۰۰ × ۲.۲ = ۱٬۱۰۰٬۰۰۰ ⟹ زیر آستانه ⟹ گرد ۵۰ هزار ⟹ ۱٬۱۰۰٬۰۰۰
    expect(computeSellPrice(500_000, null, s).sellPrice).toBe(1_100_000)
    // با پیش‌فرض همان ورودی ۸۰۰٬۰۰۰ می‌داد
    expect(computeSellPrice(500_000, null).sellPrice).toBe(800_000)
  })

  it('پلهٔ سفارشی با عدد ۱٬۰۰۰ — override دسته‌بندی، نه پیش‌فرض کد؛ ×۱۰ نشد', () => {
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
    // «دفتر ۵۰ طلقی سیمرغ» — فرمول ۱٬۲۵۰٬۰۰۰ می‌داد، عمداً ۱٬۲۸۰٬۰۰۰ ثبت شد (×۱۰، همان
    // قیمت واقعی که بعد از مهاجرت کارت ۰۲ در ستون ذخیره می‌ماند)
    const r = computeSellPrice(800_000, { id: 'x', price: 1_280_000 }, s)
    expect(r.sellPrice).toBe(1_280_000)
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
