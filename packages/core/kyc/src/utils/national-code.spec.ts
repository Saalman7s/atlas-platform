import { describe, expect, it } from 'vitest'
import { isValidNationalCode, normalizeNationalCode } from './national-code'

describe('isValidNationalCode', () => {
  it('کد ملی معتبر با checksum درست را قبول می‌کند', () => {
    expect(isValidNationalCode('0499370899')).toBe(true)
    expect(isValidNationalCode('8601060749')).toBe(true)
  })

  it('checksum نادرست را رد می‌کند', () => {
    expect(isValidNationalCode('0499370898')).toBe(false)
  })

  it('ده رقم یکسان را رد می‌کند (حتی وقتی checksum عبور می‌کند)', () => {
    expect(isValidNationalCode('0000000000')).toBe(false)
    expect(isValidNationalCode('1111111111')).toBe(false)
  })

  it('طول نادرست را رد می‌کند', () => {
    expect(isValidNationalCode('123')).toBe(false)
    expect(isValidNationalCode('12345678901')).toBe(false)
  })

  it('ارقام فارسی/عربی را قبل از اعتبارسنجی به لاتین تبدیل می‌کند', () => {
    expect(isValidNationalCode('۰۴۹۹۳۷۰۸۹۹')).toBe(true)
    expect(isValidNationalCode('٠٤٩٩٣٧٠٨٩٩')).toBe(true)
  })

  it('کد ۸ و ۹ رقمی را با صفر از چپ padding می‌کند', () => {
    expect(normalizeNationalCode('499370899')).toBe('0499370899')
    expect(normalizeNationalCode('49937089')).toBe('0049937089')
  })
})
