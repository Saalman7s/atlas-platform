import { describe, expect, it } from 'vitest'
import { computeCategoryDiscount } from './compute-sponsor-split'
import {
  pickMatchingCampaign,
  resolveEffectiveDiscount,
  type CampaignForMatching,
} from './resolve-effective-discount'

const NOW = new Date('2026-09-09T10:00:00Z')

function campaign(overrides: Partial<CampaignForMatching> = {}): CampaignForMatching {
  return {
    id: 'camp-1',
    title: 'جشنوارهٔ افتتاحیه',
    percent: 20,
    roundStep: 5000,
    charmDelta: 1000,
    startsAt: new Date('2026-09-01T00:00:00Z'),
    endsAt: null,
    isActive: true,
    categoryIds: [],
    createdAt: new Date('2026-09-01T00:00:00Z'),
    ...overrides,
  }
}

describe('resolveEffectiveDiscount — بدون هیچ کمپینی (تست قفل‌کنندهٔ تعاونی)', () => {
  it('رفتار Category.discountPercent مو به مو مثل امروز — لوازم‌التحریر ۲۰٪', () => {
    const r = resolveEffectiveDiscount({
      productPrice: 100_000,
      productDiscountPercent: null,
      categoryId: 'cat-stationery',
      categoryDiscountPercent: 20,
      campaigns: [],
      now: NOW,
    })
    expect(r.source).toBe('CATEGORY')
    expect(r.effectivePercent).toBe(20)
    expect(computeCategoryDiscount(100_000, r.effectivePercent)).toBe(20_000)
  })

  it('بدون تخفیف دسته و بدون تخفیف محصول ⟹ NONE', () => {
    const r = resolveEffectiveDiscount({
      productPrice: 100_000,
      productDiscountPercent: null,
      categoryId: 'cat-x',
      categoryDiscountPercent: 0,
      campaigns: [],
      now: NOW,
    })
    expect(r.source).toBe('NONE')
    expect(r.effectivePercent).toBe(0)
    expect(r.label).toBeNull()
  })
})

describe('resolveEffectiveDiscount — اولویت: کمپین > تخفیف محصول > تخفیف دسته', () => {
  it('کمپین فعال ⟹ حتی اگر محصول/دسته هم تخفیف داشته باشند، کمپین برنده است', () => {
    const r = resolveEffectiveDiscount({
      productPrice: 810_000,
      productDiscountPercent: 10,
      categoryId: 'cat-food',
      categoryDiscountPercent: 20,
      campaigns: [campaign()],
      now: NOW,
    })
    expect(r.source).toBe('CAMPAIGN')
    expect(r.campaignTitle).toBe('جشنوارهٔ افتتاحیه')
    expect(computeCategoryDiscount(810_000, r.effectivePercent)).toBe(161_000) // 810000-649000
  })

  it('بدون کمپین ⟹ تخفیف محصول بر تخفیف دسته اولویت دارد', () => {
    const r = resolveEffectiveDiscount({
      productPrice: 1_000_000,
      productDiscountPercent: 10,
      categoryId: 'cat-food',
      categoryDiscountPercent: 20,
      campaigns: [],
      now: NOW,
    })
    expect(r.source).toBe('PRODUCT')
    expect(r.effectivePercent).toBe(10)
  })

  it('کمپین با qty>1 ⟹ تخفیف دقیقاً به نسبت تعداد ضرب می‌شود', () => {
    const r = resolveEffectiveDiscount({
      productPrice: 810_000,
      productDiscountPercent: null,
      categoryId: 'cat-food',
      categoryDiscountPercent: 0,
      campaigns: [campaign()],
      now: NOW,
    })
    const lineTotal = 810_000 * 3
    expect(computeCategoryDiscount(lineTotal, r.effectivePercent)).toBe(161_000 * 3)
  })
})

describe('resolveEffectiveDiscount — کمپین منقضی یا هنوز شروع‌نشده', () => {
  it('کمپین با endsAt در گذشته ⟹ اعمال نمی‌شود، به تخفیف دسته برمی‌گردد', () => {
    const r = resolveEffectiveDiscount({
      productPrice: 810_000,
      productDiscountPercent: null,
      categoryId: 'cat-food',
      categoryDiscountPercent: 5,
      campaigns: [campaign({ endsAt: new Date('2026-09-05T00:00:00Z') })],
      now: NOW,
    })
    expect(r.source).toBe('CATEGORY')
    expect(r.effectivePercent).toBe(5)
  })

  it('کمپینی که هنوز startsAt نرسیده ⟹ اعمال نمی‌شود', () => {
    const r = resolveEffectiveDiscount({
      productPrice: 810_000,
      productDiscountPercent: null,
      categoryId: 'cat-food',
      categoryDiscountPercent: 0,
      campaigns: [campaign({ startsAt: new Date('2026-12-01T00:00:00Z') })],
      now: NOW,
    })
    expect(r.source).toBe('NONE')
  })

  it('کمپین isActive=false ⟹ حتی در بازهٔ تاریخ هم اعمال نمی‌شود', () => {
    const r = resolveEffectiveDiscount({
      productPrice: 810_000,
      productDiscountPercent: null,
      categoryId: 'cat-food',
      categoryDiscountPercent: 0,
      campaigns: [campaign({ isActive: false })],
      now: NOW,
    })
    expect(r.source).toBe('NONE')
  })
})

describe('resolveEffectiveDiscount — دامنهٔ دسته', () => {
  it('کمپین محدود به یک دسته ⟹ فقط همان دسته تخفیف می‌گیرد', () => {
    const scoped = campaign({ categoryIds: ['cat-food'] })
    const inScope = resolveEffectiveDiscount({
      productPrice: 810_000,
      productDiscountPercent: null,
      categoryId: 'cat-food',
      categoryDiscountPercent: 0,
      campaigns: [scoped],
      now: NOW,
    })
    const outOfScope = resolveEffectiveDiscount({
      productPrice: 810_000,
      productDiscountPercent: null,
      categoryId: 'cat-clothing',
      categoryDiscountPercent: 0,
      campaigns: [scoped],
      now: NOW,
    })
    expect(inScope.source).toBe('CAMPAIGN')
    expect(outOfScope.source).toBe('NONE')
  })

  it('categoryIds خالی ⟹ همهٔ دسته‌ها را می‌گیرد', () => {
    const r = resolveEffectiveDiscount({
      productPrice: 810_000,
      productDiscountPercent: null,
      categoryId: 'any-category',
      categoryDiscountPercent: 0,
      campaigns: [campaign({ categoryIds: [] })],
      now: NOW,
    })
    expect(r.source).toBe('CAMPAIGN')
  })
})

describe('pickMatchingCampaign — چند کمپین هم‌زمان فعال (حالت نادر)', () => {
  it('کمپین محدود به دسته بر کمپین عمومی برتری دارد', () => {
    const general = campaign({ id: 'general', categoryIds: [] })
    const scoped = campaign({ id: 'scoped', categoryIds: ['cat-food'] })
    const picked = pickMatchingCampaign([general, scoped], 'cat-food', NOW)
    expect(picked?.id).toBe('scoped')
  })

  it('در تساوی سطح دامنه، تازه‌ترین (createdAt) برنده است', () => {
    const older = campaign({ id: 'older', createdAt: new Date('2026-09-01T00:00:00Z') })
    const newer = campaign({ id: 'newer', createdAt: new Date('2026-09-05T00:00:00Z') })
    const picked = pickMatchingCampaign([older, newer], 'cat-food', NOW)
    expect(picked?.id).toBe('newer')
  })
})
