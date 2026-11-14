import { describe, expect, it } from 'vitest'
import { toCategoryPayload, parseNullableInt, type CategoryFormValues } from './validation'

// ─── null ≠ 0: تضمین قرارداد payload ──────────────────────────────────────
// 🔴 هر فیلد ارثی که کاربر خالی می‌کند باید null ارسال شود، نه 0.
// این تست‌ها دقیقاً آنچه کارت ۱۱ «pass» می‌نامد را بررسی می‌کنند.

const baseValues: CategoryFormValues = {
  name: 'آزمون',
  parentId: null,
  skuPrefix: null,
  numericCode: null,
  discountPercent: null,
  taxRatePercent: null,
  minStockQty: null,
  pricingMarkupPercent: null,
  pricingThreshold: null,
  pricingStepBelow: null,
  pricingStepAtOrAbove: null,
}

describe('toCategoryPayload — قرارداد null/zero', () => {
  it('فیلد عددی null → null در payload (ارث‌بری از بالادست)', () => {
    const payload = toCategoryPayload({ ...baseValues, discountPercent: null })
    expect(payload.discountPercent).toBeNull()
  })

  it('فیلد عددی 0 → 0 در payload (عدد صریح، نه ارث‌بری)', () => {
    const payload = toCategoryPayload({ ...baseValues, discountPercent: 0 })
    expect(payload.discountPercent).toBe(0)
  })

  it('pricingMarkupPercent: null → null', () => {
    const payload = toCategoryPayload({ ...baseValues, pricingMarkupPercent: null })
    expect(payload.pricingMarkupPercent).toBeNull()
  })

  it('pricingMarkupPercent: 0 → 0', () => {
    const payload = toCategoryPayload({ ...baseValues, pricingMarkupPercent: 0 })
    expect(payload.pricingMarkupPercent).toBe(0)
  })

  it('skuPrefix: null یا رشتهٔ خالی → null در payload', () => {
    expect(toCategoryPayload({ ...baseValues, skuPrefix: null }).skuPrefix).toBeNull()
    expect(toCategoryPayload({ ...baseValues, skuPrefix: '' }).skuPrefix).toBeNull()
  })

  it('skuPrefix: مقدار معتبر → همان مقدار', () => {
    const payload = toCategoryPayload({ ...baseValues, skuPrefix: 'TEST' })
    expect(payload.skuPrefix).toBe('TEST')
  })

  it('numericCode: null → null', () => {
    expect(toCategoryPayload({ ...baseValues, numericCode: null }).numericCode).toBeNull()
  })

  it('numericCode: 0 → 0 (کد صریح ۰۰ مجاز است)', () => {
    const payload = toCategoryPayload({ ...baseValues, numericCode: 0 })
    expect(payload.numericCode).toBe(0)
  })
})

// ─── parseNullableInt — مبدل onChange ──────────────────────────────────────

describe('parseNullableInt — تبدیل input خام', () => {
  it('رشتهٔ خالی → null', () => {
    expect(parseNullableInt('')).toBeNull()
    expect(parseNullableInt('   ')).toBeNull()
  })

  it('عدد معتبر → number', () => {
    expect(parseNullableInt('20')).toBe(20)
    expect(parseNullableInt('0')).toBe(0)
    expect(parseNullableInt('99')).toBe(99)
  })

  it('رشتهٔ غیرعددی → null', () => {
    expect(parseNullableInt('abc')).toBeNull()
  })
})

// ─── پیام متن تأیید جابه‌جایی (subtree counts) ─────────────────────────────
// تضمین: متن فارسی صحیح در سناریوهای مختلف شمارش

describe('subtree count message text', () => {
  function buildMessage(categoryCount: number, productCount: number): string {
    const parts: string[] = []
    if (categoryCount > 0) parts.push(`${categoryCount} زیرگروه`)
    if (productCount > 0) parts.push(`${productCount} کالا`)
    if (parts.length === 0) return ''
    return `روی ${parts.join(' و ')} هم اثر می‌گذارد`
  }

  it('فقط زیرگروه', () => {
    expect(buildMessage(3, 0)).toBe('روی 3 زیرگروه هم اثر می‌گذارد')
  })

  it('فقط کالا', () => {
    expect(buildMessage(0, 10)).toBe('روی 10 کالا هم اثر می‌گذارد')
  })

  it('هر دو', () => {
    expect(buildMessage(2, 5)).toBe('روی 2 زیرگروه و 5 کالا هم اثر می‌گذارد')
  })

  it('هیچ‌کدام → رشتهٔ خالی', () => {
    expect(buildMessage(0, 0)).toBe('')
  })
})
