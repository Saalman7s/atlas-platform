import { describe, expect, it } from 'vitest'
import { classifyBatch } from './expiry'

describe('classifyBatch', () => {
  const now = new Date('2026-01-10T08:00:00.000Z') // ظهر تهران، ۲۰ دی ۱۴۰۴

  it('بدون انقضا ⟹ همیشه OK', () => {
    expect(classifyBatch({ expiresAt: null, now, warnDays: 30 })).toBe('OK')
  })

  it('درست در مرز warnDays ⟹ NEAR_EXPIRY', () => {
    const expiresAt = new Date('2026-02-09T08:00:00.000Z') // ۳۰ روز بعد
    expect(classifyBatch({ expiresAt, now, warnDays: 30 })).toBe('NEAR_EXPIRY')
  })

  it('یک روز بیشتر از warnDays ⟹ OK', () => {
    const expiresAt = new Date('2026-02-10T08:00:00.000Z') // ۳۱ روز بعد
    expect(classifyBatch({ expiresAt, now, warnDays: 30 })).toBe('OK')
  })

  it('خودِ روز انقضا هنوز منقضی نشده ⟹ NEAR_EXPIRY نه EXPIRED', () => {
    const expiresAt = new Date('2026-01-10T20:00:00.000Z') // همان روز تقویمی تهران
    expect(classifyBatch({ expiresAt, now, warnDays: 30 })).toBe('NEAR_EXPIRY')
  })

  it('یک روز بعد از انقضا ⟹ EXPIRED', () => {
    const expiresAt = new Date('2026-01-09T08:00:00.000Z')
    expect(classifyBatch({ expiresAt, now, warnDays: 30 })).toBe('EXPIRED')
  })
})
