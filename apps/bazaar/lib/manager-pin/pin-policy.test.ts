// فاز ۲۷ کارت ۳۰ — pin-policy.ts خالص است، بدون db؛ تست‌ها فقط isValidPinFormat و
// rejectWeakPin را می‌سنجند (acceptance کارت ۳۰).
import { describe, expect, it } from 'vitest'
import { PIN_LOCK_MINUTES, PIN_MAX_FAILURES, isValidPinFormat, rejectWeakPin } from './pin-policy'

describe('isValidPinFormat', () => {
  it('۴ رقم لاتین را می‌پذیرد', () => {
    expect(isValidPinFormat('4728')).toEqual({ ok: true, pin: '4728', length: 4 })
  })

  it('۶ رقم لاتین را می‌پذیرد', () => {
    expect(isValidPinFormat('801355')).toEqual({ ok: true, pin: '801355', length: 6 })
  })

  it('ارقام فارسی را پس از نرمال‌سازی می‌پذیرد', () => {
    const result = isValidPinFormat('۴۷۲۸')
    expect(result.ok).toBe(true)
    if (result.ok) {
      expect(result.pin).toBe('4728')
      expect(result.length).toBe(4)
    }
  })

  it('طول ۵ رقمی (نه ۴، نه ۶) را رد می‌کند', () => {
    expect(isValidPinFormat('۱۲۳۴۵').ok).toBe(false)
  })

  it('رشتهٔ غیرعددی را رد می‌کند', () => {
    expect(isValidPinFormat('12ab').ok).toBe(false)
  })
})

describe('rejectWeakPin', () => {
  it('رقم تکراری (۰۰۰۰) را رد می‌کند', () => {
    const result = rejectWeakPin('0000')
    expect(result.ok).toBe(false)
  })

  it('صعودی پیوسته (۱۲۳۴) را رد می‌کند', () => {
    const result = rejectWeakPin('1234')
    expect(result.ok).toBe(false)
  })

  it('نزولی پیوسته ۶ رقمی (۶۵۴۳۲۱) را رد می‌کند', () => {
    const result = rejectWeakPin('654321')
    expect(result.ok).toBe(false)
  })

  it('۴۷۲۸ را قبول می‌کند', () => {
    expect(rejectWeakPin('4728')).toEqual({ ok: true })
  })

  it('۸۰۱۳۵۵ را قبول می‌کند', () => {
    expect(rejectWeakPin('801355')).toEqual({ ok: true })
  })
})

describe('ثابت‌های قفل — Q41-ب', () => {
  it('PIN_MAX_FAILURES برابر ۵ است', () => {
    expect(PIN_MAX_FAILURES).toBe(5)
  })

  it('PIN_LOCK_MINUTES برابر ۱۵ است', () => {
    expect(PIN_LOCK_MINUTES).toBe(15)
  })
})
