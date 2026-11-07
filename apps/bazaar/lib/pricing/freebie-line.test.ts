import { describe, expect, it } from 'vitest'
import { canSubmitFreebieLines, requestHasFreebieLine, resolveFreebieLine } from './freebie-line'

// فاز ۱۹ پ۳ کارت ۱۷.
describe('resolveFreebieLine — قلم اشانتیونِ مشتری', () => {
  it('isFreebie=true چهار فیلد قیمتی را صفر می‌کند و planEligible را نادرست، ولی purchaseUnitCost غیرصفر دست‌نخورده می‌ماند', () => {
    const resolved = resolveFreebieLine(true, {
      unitPrice: 50_000,
      lineTotal: 150_000,
      discountAmount: 10_000,
      discountLabel: 'تخفیف دسته',
      planEligible: true,
      purchaseUnitCost: 32_000,
    })

    expect(resolved.unitPrice).toBe(0)
    expect(resolved.lineTotal).toBe(0)
    expect(resolved.discountAmount).toBe(0)
    expect(resolved.discountLabel).toBeNull()
    expect(resolved.planEligible).toBe(false)
    expect(resolved.isFreebie).toBe(true)
    // ق۱۰ — بهای تمام‌شده هرگز زیر پا نمی‌رود، حتی وقتی قیمت فروش صفر است
    expect(resolved.purchaseUnitCost).toBe(32_000)
  })

  it('isFreebie=false قلم را دست‌نخورده عبور می‌دهد', () => {
    const computed = {
      unitPrice: 50_000,
      lineTotal: 150_000,
      discountAmount: 10_000,
      discountLabel: 'تخفیف دسته',
      planEligible: true,
      purchaseUnitCost: 32_000,
    }
    expect(resolveFreebieLine(false, computed)).toEqual({ ...computed, isFreebie: false })
  })

  it('جمع قلم‌ها: یک قلم اشانتیون زیر یک فاکتور چندقلمی روی subtotal/total اثر نمی‌گذارد', () => {
    const normalLine = resolveFreebieLine(false, {
      unitPrice: 20_000,
      lineTotal: 40_000,
      discountAmount: 0,
      discountLabel: null,
      planEligible: false,
      purchaseUnitCost: 12_000,
    })
    const freebieLine = resolveFreebieLine(true, {
      unitPrice: 20_000,
      lineTotal: 20_000,
      discountAmount: 0,
      discountLabel: null,
      planEligible: false,
      purchaseUnitCost: 12_000,
    })
    const subtotal = [normalLine, freebieLine].reduce((sum, item) => sum + item.lineTotal, 0)
    expect(subtotal).toBe(40_000) // فقط قلم عادی؛ اشانتیون صفر اضافه می‌کند، نه کم یا زیاد
  })
})

describe('requestHasFreebieLine', () => {
  it('حداقل یک قلم اشانتیون در سبد را تشخیص می‌دهد', () => {
    expect(requestHasFreebieLine([{ isFreebie: false }, { isFreebie: true }])).toBe(true)
    expect(requestHasFreebieLine([{ isFreebie: false }])).toBe(false)
    expect(requestHasFreebieLine([{}])).toBe(false)
  })
})

describe('canSubmitFreebieLines — گیت نقش', () => {
  it('درخواست غیرمدیر با قلم اشانتیون رد می‌شود', () => {
    expect(canSubmitFreebieLines([{ isFreebie: true }], false)).toBe(false)
  })

  it('درخواست مدیر با قلم اشانتیون پذیرفته می‌شود', () => {
    expect(canSubmitFreebieLines([{ isFreebie: true }], true)).toBe(true)
  })

  it('درخواست بدون قلم اشانتیون برای غیرمدیر هم مجاز است', () => {
    expect(canSubmitFreebieLines([{ isFreebie: false }], false)).toBe(true)
  })
})
