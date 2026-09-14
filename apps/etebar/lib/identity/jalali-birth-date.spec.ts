import { describe, expect, it } from 'vitest'
import { jalaliBirthDateToGregorian } from './jalali-birth-date'
import { toJalaliBirthDate } from '@atlas/kyc/utils'

describe('jalaliBirthDateToGregorian', () => {
  it('۱۳۷۰/۰۱/۰۱ → معادل میلادی درست (نه پارس اشتباه new Date با سال ۱۳۷۰)', () => {
    const result = jalaliBirthDateToGregorian('1370/01/01')
    expect(result.getUTCFullYear()).toBe(1991)
  })

  it('رفت‌وبرگشت: toJalaliBirthDate(jalaliBirthDateToGregorian(x)) === x', () => {
    for (const jalali of ['1370/01/01', '1365/05/05', '1400/12/10']) {
      const gregorian = jalaliBirthDateToGregorian(jalali)
      expect(toJalaliBirthDate(gregorian)).toBe(jalali)
    }
  })
})
