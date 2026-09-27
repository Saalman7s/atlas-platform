import { describe, expect, it } from 'vitest'

import { ACCOUNT_NATURE_LABELS, checkBalanceAgainstNature, natureDirection, natureSeverity } from './nature'

describe('natureSeverity — ت۱۶: منبع واحد شدت ماهیت', () => {
  it('NONE → بدون کنترل', () => {
    expect(natureSeverity('NONE')).toBe('NONE')
  })

  it('DEBIT → WARN', () => {
    expect(natureSeverity('DEBIT')).toBe('WARN')
  })

  it('CREDIT → WARN', () => {
    expect(natureSeverity('CREDIT')).toBe('WARN')
  })

  it('STRICT_DEBIT → BLOCK', () => {
    expect(natureSeverity('STRICT_DEBIT')).toBe('BLOCK')
  })

  it('STRICT_CREDIT → BLOCK', () => {
    expect(natureSeverity('STRICT_CREDIT')).toBe('BLOCK')
  })
})

describe('natureDirection', () => {
  it('NONE جهت ندارد', () => {
    expect(natureDirection('NONE')).toBeNull()
  })

  it('DEBIT و STRICT_DEBIT → DEBIT', () => {
    expect(natureDirection('DEBIT')).toBe('DEBIT')
    expect(natureDirection('STRICT_DEBIT')).toBe('DEBIT')
  })

  it('CREDIT و STRICT_CREDIT → CREDIT', () => {
    expect(natureDirection('CREDIT')).toBe('CREDIT')
    expect(natureDirection('STRICT_CREDIT')).toBe('CREDIT')
  })
})

describe('ACCOUNT_NATURE_LABELS', () => {
  it('پنج مقدار enum برچسب فارسی درست دارند', () => {
    expect(ACCOUNT_NATURE_LABELS.NONE).toBe('بدون کنترل')
    expect(ACCOUNT_NATURE_LABELS.DEBIT).toBe('بدهکار')
    expect(ACCOUNT_NATURE_LABELS.CREDIT).toBe('بستانکار')
    expect(ACCOUNT_NATURE_LABELS.STRICT_DEBIT).toBe('اکیداً بدهکار')
    expect(ACCOUNT_NATURE_LABELS.STRICT_CREDIT).toBe('اکیداً بستانکار')
  })
})

describe('checkBalanceAgainstNature', () => {
  it('مانده صفر همیشه ok است، حتی برای ماهیت اکید', () => {
    expect(checkBalanceAgainstNature({ nature: 'STRICT_DEBIT', balance: BigInt(0) })).toEqual({ ok: true })
    expect(checkBalanceAgainstNature({ nature: 'STRICT_CREDIT', balance: 0 })).toEqual({ ok: true })
  })

  it('NONE هیچ‌وقت رد نمی‌کند', () => {
    expect(checkBalanceAgainstNature({ nature: 'NONE', balance: -BigInt(500) })).toEqual({ ok: true })
    expect(checkBalanceAgainstNature({ nature: 'NONE', balance: BigInt(500) })).toEqual({ ok: true })
  })

  it('DEBIT با مانده‌ی بدهکار ok است', () => {
    expect(checkBalanceAgainstNature({ nature: 'DEBIT', balance: BigInt(100) })).toEqual({ ok: true })
  })

  it('DEBIT با مانده‌ی بستانکار WARN می‌دهد', () => {
    const result = checkBalanceAgainstNature({ nature: 'DEBIT', balance: -BigInt(100) })
    expect(result.ok).toBe(false)
    if (!result.ok) {
      expect(result.severity).toBe('WARN')
      expect(result.message).toContain('بستانکار')
    }
  })

  it('STRICT_DEBIT با مانده‌ی بستانکار BLOCK می‌دهد', () => {
    const result = checkBalanceAgainstNature({ nature: 'STRICT_DEBIT', balance: -BigInt(100) })
    expect(result.ok).toBe(false)
    if (!result.ok) {
      expect(result.severity).toBe('BLOCK')
    }
  })

  it('STRICT_CREDIT با مانده‌ی بدهکار BLOCK می‌دهد', () => {
    const result = checkBalanceAgainstNature({ nature: 'STRICT_CREDIT', balance: BigInt(100) })
    expect(result.ok).toBe(false)
    if (!result.ok) {
      expect(result.severity).toBe('BLOCK')
    }
  })

  it('CREDIT با مانده‌ی بستانکار ok است', () => {
    expect(checkBalanceAgainstNature({ nature: 'CREDIT', balance: -BigInt(100) })).toEqual({ ok: true })
  })
})
