import { describe, expect, it } from 'vitest'

import { computeEntryTotals, validateEntryBalance } from './balance'

describe('computeEntryTotals', () => {
  it('جمع بدهکار و بستانکار را درست محاسبه می‌کند', () => {
    const totals = computeEntryTotals([
      { debit: BigInt(100), credit: BigInt(0) },
      { debit: BigInt(0), credit: BigInt(60) },
      { debit: BigInt(0), credit: BigInt(40) },
    ])
    expect(totals).toEqual({ totalDebit: BigInt(100), totalCredit: BigInt(100) })
  })

  it('برای فهرست خالی صفر برمی‌گرداند', () => {
    expect(computeEntryTotals([])).toEqual({ totalDebit: BigInt(0), totalCredit: BigInt(0) })
  })
})

describe('validateEntryBalance', () => {
  it('سند متوازن با دو ردیف قبول می‌شود', () => {
    expect(
      validateEntryBalance([
        { debit: BigInt(100), credit: BigInt(0) },
        { debit: BigInt(0), credit: BigInt(100) },
      ]),
    ).toEqual({ ok: true })
  })

  it('سند متوازن با چند ردیف قبول می‌شود', () => {
    expect(
      validateEntryBalance([
        { debit: BigInt(120000), credit: BigInt(0) },
        { debit: BigInt(0), credit: BigInt(100000) },
        { debit: BigInt(0), credit: BigInt(20000) },
      ]),
    ).toEqual({ ok: true })
  })

  it('رد می‌شود: تک‌ردیفی', () => {
    const result = validateEntryBalance([{ debit: BigInt(100), credit: BigInt(0) }])
    expect(result.ok).toBe(false)
  })

  it('رد می‌شود: فهرست خالی', () => {
    const result = validateEntryBalance([])
    expect(result.ok).toBe(false)
  })

  it('رد می‌شود: ردیفی که هر دو طرف صفر است', () => {
    const result = validateEntryBalance([
      { debit: BigInt(0), credit: BigInt(0) },
      { debit: BigInt(100), credit: BigInt(0) },
      { debit: BigInt(0), credit: BigInt(100) },
    ])
    expect(result.ok).toBe(false)
  })

  it('رد می‌شود: ردیفی که هر دو طرف ناصفر است (debit=BigInt(100), credit=BigInt(100))', () => {
    const result = validateEntryBalance([
      { debit: BigInt(100), credit: BigInt(100) },
      { debit: BigInt(0), credit: BigInt(100) },
    ])
    expect(result.ok).toBe(false)
  })

  it('رد می‌شود: بدهکار و بستانکار برابر نیستند', () => {
    const result = validateEntryBalance([
      { debit: BigInt(120000), credit: BigInt(0) },
      { debit: BigInt(0), credit: BigInt(100000) },
    ])
    expect(result.ok).toBe(false)
    if (!result.ok) {
      expect(result.message).toContain('۱۲۰٬۰۰۰')
      expect(result.message).toContain('۱۰۰٬۰۰۰')
    }
  })

  it('رد می‌شود: سند صفر-صفر (متوازن ولی بی‌معنا)', () => {
    const result = validateEntryBalance([
      { debit: BigInt(0), credit: BigInt(0) },
      { debit: BigInt(0), credit: BigInt(0) },
    ])
    // این کیس هم قاعدهٔ «هر دو طرف صفر» را می‌شکند و هم قاعدهٔ «جمع ناصفر» را —
    // کافی است رد شود، مهم نیست با کدام پیام.
    expect(result.ok).toBe(false)
  })
})
