import { describe, expect, it } from 'vitest'
import { computeCampaignPrice, type CampaignRule } from './campaign-price'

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
