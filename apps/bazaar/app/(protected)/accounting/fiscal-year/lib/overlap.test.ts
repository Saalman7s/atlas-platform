import { describe, expect, it } from 'vitest'

import { findOverlappingRange, rangesOverlap } from './overlap'

describe('rangesOverlap', () => {
  it('بازه‌های کاملاً جدا از هم همپوشانی ندارند', () => {
    expect(
      rangesOverlap(
        { startDate: '2025-01-01', endDate: '2025-06-30' },
        { startDate: '2025-07-01', endDate: '2025-12-29' },
      ),
    ).toBe(false)
  })

  it('بازه‌ای که کاملاً داخل بازهٔ دیگر است همپوشانی دارد', () => {
    expect(
      rangesOverlap(
        { startDate: '2026-01-01', endDate: '2026-12-31' },
        { startDate: '2026-06-01', endDate: '2026-06-30' },
      ),
    ).toBe(true)
  })

  it('همپوشانی جزئی (شروع دومی وسط اولی) تشخیص داده می‌شود', () => {
    expect(
      rangesOverlap(
        { startDate: '2026-01-01', endDate: '2026-06-30' },
        { startDate: '2026-06-15', endDate: '2026-12-31' },
      ),
    ).toBe(true)
  })

  it('تماس دقیق در نقطهٔ مرزی همپوشانی حساب می‌شود — یک روز مال دو دوره نمی‌شود', () => {
    expect(
      rangesOverlap(
        { startDate: '2026-01-01', endDate: '2026-06-30' },
        { startDate: '2026-06-30', endDate: '2026-12-31' },
      ),
    ).toBe(true)
  })

  it('روزِ بعد از پایان دورهٔ اول همپوشانی نیست', () => {
    expect(
      rangesOverlap(
        { startDate: '2026-01-01', endDate: '2026-06-30' },
        { startDate: '2026-07-01', endDate: '2026-12-31' },
      ),
    ).toBe(false)
  })

  it('با شیء Date هم درست کار می‌کند، نه فقط رشته', () => {
    expect(
      rangesOverlap(
        { startDate: new Date('2026-01-01'), endDate: new Date('2026-06-30') },
        { startDate: new Date('2026-03-01'), endDate: new Date('2026-04-01') },
      ),
    ).toBe(true)
  })
})

describe('findOverlappingRange', () => {
  const existing = [
    { id: 'a', title: 'دورهٔ ۱۴۰۴', startDate: '2025-03-21', endDate: '2026-03-20' },
    { id: 'b', title: 'دورهٔ ۱۴۰۵', startDate: '2026-03-21', endDate: '2027-03-20' },
  ]

  it('اولین ردیف همپوشان را برمی‌گرداند', () => {
    const hit = findOverlappingRange({ startDate: '2026-06-01', endDate: '2026-06-30' }, existing)
    expect(hit?.id).toBe('b')
  })

  it('اگر همپوشانی نبود undefined برمی‌گرداند', () => {
    const hit = findOverlappingRange({ startDate: '2027-04-01', endDate: '2028-03-20' }, existing)
    expect(hit).toBeUndefined()
  })

  it('فهرست خالی هرگز همپوشان نیست', () => {
    expect(findOverlappingRange({ startDate: '2026-01-01', endDate: '2026-12-31' }, [])).toBeUndefined()
  })
})
