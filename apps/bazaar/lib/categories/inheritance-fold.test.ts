import { describe, expect, it } from 'vitest'
import {
  DEFAULT_SELL_PRICING_SETTINGS,
  resolveInheritedDiscountPercent,
  resolveInheritedIsProducible,
  resolveInheritedIsTaxExempt,
  resolveInheritedMinStockQty,
  resolveInheritedTaxRatePercent,
  resolveSellPricingSettings,
} from '../pricing/pricing-settings'
import { isLeafCategory } from './leaf'

// فاز ۲۷ کارت ۰۶ — «حداقل» سناریوهای خواسته‌شدهٔ کارت، روی زنجیرهٔ چهارسطحی
// self → parent → grandparent → great-grandparent (نزدیک‌ترین-اول، دقیقاً همان
// ترتیبی که `loadAncestorChain` می‌دهد).

describe('resolveSellPricingSettings — زنجیرهٔ چهارسطحی', () => {
  it('مقدار روی پدربزرگ ⟹ همان مقدار، با این‌که خود و پدر خالی‌اند', () => {
    const self = { pricingMarkupPercent: null, pricingThreshold: null, pricingStepBelow: null, pricingStepAtOrAbove: null }
    const parent = { ...self }
    const grandparent = { ...self, pricingMarkupPercent: 220 }
    const greatGrandparent = { ...self, pricingMarkupPercent: 999 } // نباید دیده شود؛ پدربزرگ نزدیک‌تر است

    const result = resolveSellPricingSettings(null, self, parent, grandparent, greatGrandparent)
    expect(result.markupPercent).toBe(220)
  })

  it('نیای نزدیک‌تر صفر، نیای دورتر ۲۰ ⟹ صفر برنده است (تلهٔ null در برابر ۰)', () => {
    const nearWithZero = { pricingMarkupPercent: 0, pricingThreshold: null, pricingStepBelow: null, pricingStepAtOrAbove: null }
    const farWithTwenty = { pricingMarkupPercent: 20, pricingThreshold: null, pricingStepBelow: null, pricingStepAtOrAbove: null }

    const result = resolveSellPricingSettings(null, nearWithZero, farWithTwenty)
    expect(result.markupPercent).toBe(0)
  })

  it('همهٔ لایه‌های زنجیره null ⟹ مقدار سازمان، و اگر آن هم نباشد پیش‌فرض کد', () => {
    const allNull = { pricingMarkupPercent: null, pricingThreshold: null, pricingStepBelow: null, pricingStepAtOrAbove: null }

    const withOrganization = resolveSellPricingSettings({ pricingMarkupPercent: 300 }, allNull, allNull, allNull, allNull)
    expect(withOrganization.markupPercent).toBe(300)

    const withoutOrganization = resolveSellPricingSettings(null, allNull, allNull, allNull, allNull)
    expect(withoutOrganization.markupPercent).toBe(DEFAULT_SELL_PRICING_SETTINGS.markupPercent)
  })

  it('صدازنیِ قدیمی تک‌دسته‌ای (بدون rest) دقیقاً همان رفتار قبلی را می‌دهد', () => {
    const organization = { pricingMarkupPercent: 150, pricingThreshold: null, pricingStepBelow: null, pricingStepAtOrAbove: null }
    const category = { pricingMarkupPercent: null, pricingThreshold: 2_000_000, pricingStepBelow: null, pricingStepAtOrAbove: null }
    const result = resolveSellPricingSettings(organization, category)
    expect(result.markupPercent).toBe(150) // از سازمان، چون دسته null دارد
    expect(result.threshold).toBe(2_000_000) // از دسته
  })
})

describe('resolveInheritedDiscountPercent / Tax / MinStockQty — همان قاعده روی ستون‌های دیگر', () => {
  it('۴ سطح، مقدار روی پدربزرگ', () => {
    const chain = [{ discountPercent: null }, { discountPercent: null }, { discountPercent: 15 }, { discountPercent: 40 }]
    expect(resolveInheritedDiscountPercent(...chain)).toBe(15)
  })

  it('نزدیک‌تر صفر، دورتر ۲۰ ⟹ صفر', () => {
    expect(resolveInheritedDiscountPercent({ discountPercent: 0 }, { discountPercent: 20 })).toBe(0)
  })

  it('همه null ⟹ پیش‌فرض صفر (بدون لایهٔ سازمان برای این ستون)', () => {
    expect(resolveInheritedDiscountPercent({ discountPercent: null }, { discountPercent: null })).toBe(0)
  })

  it('نرخ مالیات: نزدیک‌تر صفر بر دورتر ۹ برتری دارد', () => {
    expect(resolveInheritedTaxRatePercent({ taxRatePercent: 0 }, { taxRatePercent: 9 })).toBe(0)
  })

  it('معافیت مالیاتی: همه null ⟹ false', () => {
    expect(resolveInheritedIsTaxExempt({ isTaxExempt: null }, { isTaxExempt: null })).toBe(false)
  })

  it('حداقل موجودی: همه null ⟹ null (نه صفر) — «بدون آستانه» با «آستانهٔ صفر» یکی نیست', () => {
    expect(resolveInheritedMinStockQty({ minStockQty: null }, { minStockQty: null })).toBeNull()
  })

  it('حداقل موجودی: نزدیک‌تر صفر صریح بر دورتر ۵۰ برتری دارد', () => {
    expect(resolveInheritedMinStockQty({ minStockQty: 0 }, { minStockQty: 50 })).toBe(0)
  })

  it('isProducible — ستون همیشه مقداردار است؛ resolver فقط نزدیک‌ترین را می‌خواند', () => {
    expect(resolveInheritedIsProducible({ isProducible: false }, { isProducible: true })).toBe(false)
    expect(resolveInheritedIsProducible()).toBe(true) // زنجیرهٔ خالی ⟹ پیش‌فرض schema
  })
})

describe('wouldCreateCycle — پوشش داده‌شده در path.test.ts؛ اینجا فقط isLeafCategory', () => {
  it('گرهٔ بدون نسل در فهرست ⟹ برگ', () => {
    expect(isLeafCategory('/a/b/', ['/a/', '/a/b/', '/a/c/'])).toBe(true)
  })

  it('گرهٔ با یک نسل در فهرست ⟹ نه برگ', () => {
    expect(isLeafCategory('/a/', ['/a/', '/a/b/'])).toBe(false)
  })
})
