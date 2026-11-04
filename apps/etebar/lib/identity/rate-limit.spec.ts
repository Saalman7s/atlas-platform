import { describe, expect, it } from 'vitest'
import { isRowBillable, PROVIDER_SIDE_FAULT_CODES } from './rate-limit'

describe('isRowBillable — منطق شمارش rate-limit', () => {
  it('SKIPPED_RATE_LIMIT همیشه نشمرده می‌شود', () => {
    expect(isRowBillable('SKIPPED_RATE_LIMIT', null)).toBe(false)
    expect(isRowBillable('SKIPPED_RATE_LIMIT', 'TIMEOUT')).toBe(false)
  })

  it('PROVIDER_ERROR با کد خطای سمت ما نشمرده می‌شود', () => {
    for (const code of PROVIDER_SIDE_FAULT_CODES) {
      expect(isRowBillable('PROVIDER_ERROR', code)).toBe(false)
    }
  })

  it('PROVIDER_ERROR با کد خطای سمت کاربر (TIMEOUT/NETWORK/BAD_RESPONSE) شمرده می‌شود', () => {
    expect(isRowBillable('PROVIDER_ERROR', 'TIMEOUT')).toBe(true)
    expect(isRowBillable('PROVIDER_ERROR', 'NETWORK')).toBe(true)
    expect(isRowBillable('PROVIDER_ERROR', 'BAD_RESPONSE')).toBe(true)
    expect(isRowBillable('PROVIDER_ERROR', 'BAD_REQUEST')).toBe(true)
    expect(isRowBillable('PROVIDER_ERROR', 'SERVICE_UNAVAILABLE')).toBe(true)
    expect(isRowBillable('PROVIDER_ERROR', 'PROVIDER_INTERNAL')).toBe(true)
  })

  it('PROVIDER_ERROR با errorCode=null شمرده می‌شود (ردیف بدون کد مشخص)', () => {
    // این حالت در تولید پیش نمی‌آید (KycFailure کد را ملزم می‌کند)
    // ولی اگر پیش بیاید، باید شمرده شود (محافظ ضدسوءاستفاده)
    expect(isRowBillable('PROVIDER_ERROR', null)).toBe(true)
  })

  it('outcome های موفق (MATCHED/NOT_MATCHED/INVALID_INPUT) با errorCode=null شمرده می‌شوند', () => {
    expect(isRowBillable('MATCHED', null)).toBe(true)
    expect(isRowBillable('NOT_MATCHED', null)).toBe(true)
    expect(isRowBillable('INVALID_INPUT', null)).toBe(true)
  })
})
