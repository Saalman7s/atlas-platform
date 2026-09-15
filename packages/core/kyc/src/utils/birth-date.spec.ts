import { describe, expect, it } from 'vitest'
import { isValidJalaliDate, toJalaliBirthDate } from './birth-date'

describe('toJalaliBirthDate', () => {
  it('Date میلادی را به جلالی با ارقام لاتین تبدیل می‌کند', () => {
    expect(toJalaliBirthDate(new Date('1991-03-21T00:00:00Z'))).toBe('1370/01/01')
  })

  it('نیمه‌شب UTC و نیمه‌شب تهران هر دو به همان روز جلالی می‌رسند', () => {
    const midnightUtc = new Date('1991-03-21T00:00:00Z')
    const midnightTehran = new Date('1991-03-21T00:00:00+03:30')
    expect(toJalaliBirthDate(midnightUtc)).toBe(toJalaliBirthDate(midnightTehran))
  })

  it('رشتهٔ جلالی را فقط از نظر ارقام نرمال می‌کند، بدون تغییر ساختار', () => {
    expect(toJalaliBirthDate('۱۳۷۰/۰۱/۰۱')).toBe('1370/01/01')
    expect(toJalaliBirthDate('1370/01/01')).toBe('1370/01/01')
  })

  it('ماه و روز تک‌رقمی را صفردار می‌کند تا با خروجی Date یکی شود', () => {
    expect(toJalaliBirthDate('1370/1/5')).toBe('1370/01/05')
    expect(toJalaliBirthDate('۱۳۷۰/۱/۵')).toBe('1370/01/05')
    expect(toJalaliBirthDate('1370/1/5')).toBe(toJalaliBirthDate(new Date('1991-03-25T00:00:00Z')))
  })
})

describe('isValidJalaliDate', () => {
  it('۲۹ اسفند سال کبیسه را قبول می‌کند', () => {
    expect(isValidJalaliDate('1403/12/30')).toBe(true)
  })

  it('۳۰ اسفند سال غیرکبیسه را رد می‌کند', () => {
    expect(isValidJalaliDate('1404/12/30')).toBe(false)
  })

  it('ماه و روز نامعتبر را رد می‌کند', () => {
    expect(isValidJalaliDate('1400/13/01')).toBe(false)
    expect(isValidJalaliDate('1400/07/31')).toBe(false)
  })

  it('فرمت نادرست را رد می‌کند', () => {
    expect(isValidJalaliDate('1400-01-01')).toBe(false)
    expect(isValidJalaliDate('not-a-date')).toBe(false)
  })

  it('ارقام فارسی را قبل از اعتبارسنجی به لاتین تبدیل می‌کند', () => {
    expect(isValidJalaliDate('۱۴۰۳/۱۲/۳۰')).toBe(true)
  })
})
