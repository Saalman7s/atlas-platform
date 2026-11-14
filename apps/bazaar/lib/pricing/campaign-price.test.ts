import { describe, expect, it } from 'vitest'
import { campaignCoversCategory, campaignMatchDepth, computeCampaignPrice, type CampaignRule } from './campaign-price'
import { pickMatchingCampaign, type CampaignForMatching } from './resolve-effective-discount'

// جدول راستی‌آزمایی‌شدهٔ جشنوارهٔ افتتاحیهٔ آوین — percent=20, roundStep=50000, charmDelta=10000.
// ۰۴، ۱۴۰۵/۰۸/۱۰ (OQ-4): `roundStep`/`charmDelta` ستون `Decimal(20,0)` ریال‌اند (کارت ۰۱)،
// پس مقادیر این جدول با داده‌های واقعی پس از مهاجرت کارت ۰۲ (×۱۰) هم‌خوان شدند.
const OPENING_FESTIVAL: CampaignRule = { percent: 20, roundStep: 50000, charmDelta: 10000 }

describe('computeCampaignPrice', () => {
  it.each([
    [8_100_000, 6_490_000],
    [2_150_000, 1_690_000],
    [990_000, 790_000],
    [390_000, 290_000],
    [250_000, 190_000],
  ])('پایهٔ %i ریال ⟹ قیمت جشنواره %i ریال', (base, expected) => {
    expect(computeCampaignPrice(base, OPENING_FESTIVAL)).toBe(expected)
  })

  it('roundStep=0 و charmDelta=0 ⟹ همان درصد سادهٔ بدون گرد کردن', () => {
    const rule: CampaignRule = { percent: 20, roundStep: 0, charmDelta: 0 }
    expect(computeCampaignPrice(8_100_000, rule)).toBe(6_480_000)
    expect(computeCampaignPrice(990_000, rule)).toBe(792_000)
  })

  it('roundStep>0 ولی charmDelta=0 ⟹ فقط گرد می‌شود، تعدیل جذاب اعمال نمی‌شود', () => {
    const rule: CampaignRule = { percent: 20, roundStep: 50000, charmDelta: 0 }
    expect(computeCampaignPrice(8_100_000, rule)).toBe(6_500_000)
  })

  it('قیمت نهایی هرگز منفی نمی‌شود — charmDelta بزرگ‌تر از قیمت گردشده', () => {
    const rule: CampaignRule = { percent: 20, roundStep: 50000, charmDelta: 10_000_000 }
    expect(computeCampaignPrice(250_000, rule)).toBe(0)
  })

  it('قیمت پایهٔ صفر یا منفی ⟹ صفر', () => {
    expect(computeCampaignPrice(0, OPENING_FESTIVAL)).toBe(0)
    expect(computeCampaignPrice(-1000, OPENING_FESTIVAL)).toBe(0)
  })

  it('همیشه عدد صحیح برمی‌گرداند', () => {
    const rule: CampaignRule = { percent: 33, roundStep: 0, charmDelta: 0 }
    expect(Number.isInteger(computeCampaignPrice(123_457, rule))).toBe(true)
  })
})

// درخت نمونه برای تست‌های زیر:
//   ریشه (/r/) → غذا (/r/food/) → لبنیات (/r/food/dairy/) → ماست (/r/food/dairy/yogurt/)
const PATH_ROOT = '/r/'
const PATH_FOOD = '/r/food/'
const PATH_DAIRY = '/r/food/dairy/'
const PATH_YOGURT = '/r/food/dairy/yogurt/'
const PATH_CLOTHING = '/r/clothing/'

describe('campaignCoversCategory — تطبیق زیرشاخه‌ای', () => {
  it('کمپین سراسری (categoryIds خالی) → همهٔ دسته‌ها پوشش دارند', () => {
    expect(campaignCoversCategory([], PATH_YOGURT)).toBe(true)
    expect(campaignCoversCategory([], PATH_ROOT)).toBe(true)
  })

  it('کمپین روی ریشه → کالای ۴ سطح پایین‌تر پوشش دارد', () => {
    expect(campaignCoversCategory(['r'], PATH_YOGURT)).toBe(true)
  })

  it('کمپین روی دسته‌ای خودش → پوشش دارد', () => {
    expect(campaignCoversCategory(['dairy'], PATH_DAIRY)).toBe(true)
  })

  it('کمپین روی دستهٔ والد → فرزند پوشش دارد', () => {
    expect(campaignCoversCategory(['food'], PATH_YOGURT)).toBe(true)
    expect(campaignCoversCategory(['dairy'], PATH_YOGURT)).toBe(true)
  })

  it('کمپین روی شاخهٔ دیگر (clothing) → ماست پوشش ندارد', () => {
    expect(campaignCoversCategory(['clothing'], PATH_YOGURT)).toBe(false)
  })

  it('کمپین روی فرزند → والد پوشش ندارد (subtree فقط به پایین)', () => {
    expect(campaignCoversCategory(['yogurt'], PATH_DAIRY)).toBe(false)
  })
})

describe('campaignMatchDepth — عمق تطابق (قاعدهٔ tie-break)', () => {
  // شاخهٔ ① — categoryIds خالی
  it('① کمپین سراسری (خالی) → عمق ‑۱ (کمترین تخصص)', () => {
    expect(campaignMatchDepth([], PATH_YOGURT)).toBe(-1)
  })

  // شاخهٔ ② — عمق بالاتر برنده است
  it('② کمپین روی ریشه → عمق ۰', () => {
    expect(campaignMatchDepth(['r'], PATH_YOGURT)).toBe(0)
  })

  it('② کمپین روی food (عمق ۱) → عمیق‌تر از ریشه', () => {
    expect(campaignMatchDepth(['food'], PATH_YOGURT)).toBe(1)
  })

  it('② کمپین روی dairy (عمق ۲) → عمیق‌تر از food', () => {
    expect(campaignMatchDepth(['dairy'], PATH_YOGURT)).toBe(2)
  })

  it('② کمپین روی yogurt (عمق ۳، خودِ کالا) → عمیق‌ترین', () => {
    expect(campaignMatchDepth(['yogurt'], PATH_YOGURT)).toBe(3)
  })
})

describe('pickMatchingCampaign — سه‌شاخهٔ tie-break با path', () => {
  const NOW = new Date('2026-09-09T10:00:00Z')

  function camp(overrides: Partial<CampaignForMatching>): CampaignForMatching {
    return {
      id: 'camp',
      title: 'آزمایش',
      percent: 10,
      roundStep: 0,
      charmDelta: 0,
      startsAt: new Date('2026-01-01'),
      endsAt: null,
      isActive: true,
      categoryIds: [],
      createdAt: new Date('2026-09-01'),
      ...overrides,
    }
  }

  it('② کمپین عمیق‌تر (dairy) بر کمپین سطحی‌تر (food) برنده است', () => {
    const shallow = camp({ id: 'food-camp', categoryIds: ['food'] })
    const deep = camp({ id: 'dairy-camp', categoryIds: ['dairy'] })
    const picked = pickMatchingCampaign([shallow, deep], PATH_YOGURT, NOW)
    expect(picked?.id).toBe('dairy-camp')
  })

  it('① کمپین با دستهٔ مشخص (شاخهٔ ②) بر کمپین سراسری (شاخهٔ ①) برنده است', () => {
    const general = camp({ id: 'general', categoryIds: [] })
    const scoped = camp({ id: 'scoped', categoryIds: ['food'] })
    const picked = pickMatchingCampaign([general, scoped], PATH_YOGURT, NOW)
    expect(picked?.id).toBe('scoped')
  })

  it('③ تساوی عمق → تازه‌ترین (createdAt) برنده است', () => {
    const older = camp({ id: 'older', categoryIds: ['food'], createdAt: new Date('2026-09-01') })
    const newer = camp({ id: 'newer', categoryIds: ['food'], createdAt: new Date('2026-09-05') })
    const picked = pickMatchingCampaign([older, newer], PATH_YOGURT, NOW)
    expect(picked?.id).toBe('newer')
  })

  it('کمپین روی شاخهٔ دیگر (clothing) با path یوگورت → هیچ‌کدام', () => {
    const c = camp({ id: 'clothing-camp', categoryIds: ['clothing'] })
    expect(pickMatchingCampaign([c], PATH_YOGURT, NOW)).toBeNull()
  })
})
