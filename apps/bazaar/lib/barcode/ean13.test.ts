import { describe, expect, it } from 'vitest'
import { buildLocalBarcode, computeEan13CheckDigit, isValidEan13 } from './ean13'

describe('computeEan13CheckDigit', () => {
  it('نمونهٔ استاندارد شناخته‌شدهٔ EAN-13 (Stabilo, 4006381333931)', () => {
    expect(computeEan13CheckDigit('400638133393')).toBe(1)
  })

  it('برای ورودی همه‌صفر رقم کنترلی صفر است', () => {
    expect(computeEan13CheckDigit('000000000000')).toBe(0)
  })

  it('ورودی غیر ۱۲رقمی خطا می‌دهد', () => {
    expect(() => computeEan13CheckDigit('123')).toThrow()
    expect(() => computeEan13CheckDigit('12345678901a')).toThrow()
  })
})

describe('isValidEan13', () => {
  it('بارکد معتبر شناخته‌شده را تأیید می‌کند', () => {
    expect(isValidEan13('4006381333931')).toBe(true)
  })

  it('رقم کنترلی غلط را رد می‌کند', () => {
    expect(isValidEan13('4006381333930')).toBe(false)
  })

  it('طول نامعتبر را رد می‌کند', () => {
    expect(isValidEan13('123')).toBe(false)
    expect(isValidEan13('40063813339311')).toBe(false)
  })
})

describe('buildLocalBarcode', () => {
  it('همیشه با پیشوند ۲ (GS1 مصرف داخلی) شروع می‌شود و ۱۳ رقم است', () => {
    const barcode = buildLocalBarcode(1, 42)
    expect(barcode).toHaveLength(13)
    expect(barcode[0]).toBe('2')
  })

  it('کد دسته و شمارنده را با صفر پیشرو در جای درست می‌گذارد', () => {
    const barcode = buildLocalBarcode(1, 42)
    expect(barcode.slice(1, 3)).toBe('01')
    expect(barcode.slice(3, 12)).toBe('000000042')
  })

  it('خروجی همیشه یک EAN-13 معتبر است (رقم کنترلی درست)', () => {
    for (const [cc, seq] of [[1, 1], [2, 42], [99, 999_999_999], [4, 0]] as const) {
      const barcode = buildLocalBarcode(cc, seq)
      expect(isValidEan13(barcode)).toBe(true)
    }
  })

  it('عبور از سقف شمارنده یا کد دسته را رد می‌کند', () => {
    expect(() => buildLocalBarcode(100, 1)).toThrow()
    expect(() => buildLocalBarcode(1, 1_000_000_000)).toThrow()
  })

  // کارت ۲۷-۰۷ (Q20=الف): فرمت بارکد محلی ثابت می‌ماند — فقط منبع CC از نزدیک‌ترین
  // نیای کددار می‌آید، نه خودِ فرمول. این تست با مقادیر هاردکد قفل می‌کند که تغییر
  // «از کجا CC می‌آید» خروجی buildLocalBarcode را برای همان ورودی تغییر نداده است.
  it('برای یک جفت (CC, seq) ثابت، خروجی دقیقاً همان است — فرمت منجمد (Q20)', () => {
    expect(buildLocalBarcode(12, 7)).toBe('2120000000072')
    expect(buildLocalBarcode(0, 1)).toBe('2000000000015')
  })
})
