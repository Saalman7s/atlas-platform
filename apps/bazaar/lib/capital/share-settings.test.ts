import { describe, expect, it } from 'vitest'
import { validateProfitShares } from './share-settings'

describe('validateProfitShares', () => {
  it('جمع ۱۰۰٪ — معتبر، null برمی‌گرداند', () => {
    expect(validateProfitShares([{ managementSharePercent: 30 }, { managementSharePercent: 30 }], 40)).toBeNull()
  })

  it('جمع کمتر از ۱۰۰٪ — پیام خطای فارسی با هر دو عدد', () => {
    const error = validateProfitShares([{ managementSharePercent: 30 }], 40)
    expect(error).not.toBeNull()
    expect(error).toContain('۳۰')
    expect(error).toContain('۴۰')
    expect(error).toContain('۷۰')
  })

  it('جمع بیشتر از ۱۰۰٪ — خطا', () => {
    expect(validateProfitShares([{ managementSharePercent: 70 }], 40)).not.toBeNull()
  })

  it('هیچ شریک فعالی نیست — فقط capitalSharePercent سنجیده می‌شود', () => {
    expect(validateProfitShares([], 100)).toBeNull()
    expect(validateProfitShares([], 40)).not.toBeNull()
  })
})
