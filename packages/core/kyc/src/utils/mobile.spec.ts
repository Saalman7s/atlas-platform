import { describe, expect, it } from 'vitest'
import { isValidIranMobile, normalizeIranMobile } from './mobile'

describe('normalizeIranMobile', () => {
  it('+98 را به 0 تبدیل می‌کند', () => {
    expect(normalizeIranMobile('+989121234567')).toBe('09121234567')
  })

  it('0098 را به 0 تبدیل می‌کند', () => {
    expect(normalizeIranMobile('00989121234567')).toBe('09121234567')
  })

  it('98 بدون صفر ابتدایی را به 0 تبدیل می‌کند', () => {
    expect(normalizeIranMobile('989121234567')).toBe('09121234567')
  })

  it('9 بدون صفر ابتدایی را به 09 تبدیل می‌کند', () => {
    expect(normalizeIranMobile('9121234567')).toBe('09121234567')
  })

  it('ارقام فارسی/عربی را به لاتین تبدیل می‌کند', () => {
    expect(normalizeIranMobile('۰۹۱۲۱۲۳۴۵۶۷')).toBe('09121234567')
    expect(normalizeIranMobile('٠٩١٢١٢٣٤٥٦٧')).toBe('09121234567')
  })

  it('فاصله و خط تیرهٔ داخل شماره را حذف می‌کند', () => {
    expect(normalizeIranMobile('0912 123-4567')).toBe('09121234567')
  })
})

describe('isValidIranMobile', () => {
  it('شماره ۱۱ رقمی 09 را قبول می‌کند', () => {
    expect(isValidIranMobile('09121234567')).toBe(true)
  })

  it('شماره با پیشوند غیر ۰۹ را رد می‌کند', () => {
    expect(isValidIranMobile('08121234567')).toBe(false)
  })

  it('طول نادرست را رد می‌کند', () => {
    expect(isValidIranMobile('0912123456')).toBe(false)
  })
})
