import { describe, expect, it } from 'vitest'
import { isSabtAhvalLocked, SABT_AHVAL_LOCK_THRESHOLD, SABT_AHVAL_LOCK_MESSAGE } from './sabt-ahval-lock'

describe('isSabtAhvalLocked — آستانهٔ قفل تلاش‌های ثبت احوال', () => {
  it('زیر آستانه قفل نیست', () => {
    expect(isSabtAhvalLocked(0)).toBe(false)
    expect(isSabtAhvalLocked(SABT_AHVAL_LOCK_THRESHOLD - 1)).toBe(false)
  })

  it('رسیدن به آستانه قفل می‌کند', () => {
    expect(isSabtAhvalLocked(SABT_AHVAL_LOCK_THRESHOLD)).toBe(true)
  })

  it('عبور از آستانه همچنان قفل است', () => {
    expect(isSabtAhvalLocked(SABT_AHVAL_LOCK_THRESHOLD + 5)).toBe(true)
  })
})

describe('SABT_AHVAL_LOCK_MESSAGE', () => {
  it('هر دو کانال پشتیبانی را دارد — ایتا و شماره پیامک', () => {
    expect(SABT_AHVAL_LOCK_MESSAGE).toContain('eitaa.com')
    expect(SABT_AHVAL_LOCK_MESSAGE).toContain('۰۹۳۹۷۸۵۵۲۳۴')
  })
})
