import { describe, expect, it } from 'vitest'
import { computeCampaignPrice, type CampaignRule } from './campaign-price'

// جدول راستی‌آزمایی‌شدهٔ جشنوارهٔ افتتاحیهٔ آوین — percent=20, roundStep=5000, charmDelta=1000
const OPENING_FESTIVAL: CampaignRule = { percent: 20, roundStep: 5000, charmDelta: 1000 }

describe('computeCampaignPrice', () => {
  it.each([
    [810_000, 649_000],
    [215_000, 169_000],
    [99_000, 79_000],
    [39_000, 29_000],
    [25_000, 19_000],
  ])('پایهٔ %i تومان ⟹ قیمت جشنواره %i تومان', (base, expected) => {
    expect(computeCampaignPrice(base, OPENING_FESTIVAL)).toBe(expected)
  })

  it('roundStep=0 و charmDelta=0 ⟹ همان درصد سادهٔ بدون گرد کردن', () => {
    const rule: CampaignRule = { percent: 20, roundStep: 0, charmDelta: 0 }
    expect(computeCampaignPrice(810_000, rule)).toBe(648_000)
    expect(computeCampaignPrice(99_000, rule)).toBe(79_200)
  })

  it('roundStep>0 ولی charmDelta=0 ⟹ فقط گرد می‌شود، تعدیل جذاب اعمال نمی‌شود', () => {
    const rule: CampaignRule = { percent: 20, roundStep: 5000, charmDelta: 0 }
    expect(computeCampaignPrice(810_000, rule)).toBe(650_000)
  })

  it('قیمت نهایی هرگز منفی نمی‌شود — charmDelta بزرگ‌تر از قیمت گردشده', () => {
    const rule: CampaignRule = { percent: 20, roundStep: 5000, charmDelta: 1_000_000 }
    expect(computeCampaignPrice(25_000, rule)).toBe(0)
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
