import { describe, expect, it } from 'vitest'
import { computeProfileHash, isProfileConfirmed } from './profile-confirmation'

const BASE = {
  firstName: 'علی',
  lastName: 'رضایی',
  fatherName: 'پدر',
  birthDate: new Date('1991-03-21T00:00:00.000Z'),
  idBookletNumber: '123',
  idIssuePlace: 'مشهد',
  workPlace: 'منطقهٔ یک',
  mobile: '09120000000',
  address: 'آدرس',
  postalCode: '12345',
  emergencyPhone: '09121111111',
  nationalCode: '0010000018',
  idBookletImageUrl: '/x.jpg',
  nationalCardImageUrl: '/y.jpg',
}

function confirmed(overrides: Record<string, unknown> = {}) {
  return { ...BASE, profileConfirmedAt: new Date(), profileConfirmedHash: computeProfileHash(BASE), ...overrides }
}

describe('computeProfileHash', () => {
  it('مستقل از ترتیب کلیدها', () => {
    const reversed = Object.fromEntries(Object.entries(BASE).reverse())
    expect(computeProfileHash(reversed)).toBe(computeProfileHash(BASE))
  })

  it('birthDate به‌شکل Date و رشتهٔ هم‌روز یکسان است', () => {
    expect(computeProfileHash({ ...BASE, birthDate: '1991-03-21' })).toBe(computeProfileHash(BASE))
    expect(computeProfileHash({ ...BASE, birthDate: '1370/1/1' })).toBe(computeProfileHash(BASE))
  })

  it('رشتهٔ خالی و null یکسان‌اند', () => {
    expect(computeProfileHash({ ...BASE, idIssuePlace: '' })).toBe(computeProfileHash({ ...BASE, idIssuePlace: null }))
  })

  it('ستون‌های تأیید در اثر انگشت نیستند', () => {
    expect(computeProfileHash({ ...BASE, profileConfirmedAt: new Date(), profileConfirmedHash: 'x' })).toBe(computeProfileHash(BASE))
  })
})

describe('isProfileConfirmed', () => {
  it('تأییدشده و بی‌تغییر → true', () => {
    expect(isProfileConfirmed(confirmed())).toBe(true)
  })

  it('تغییر هر فیلد → false', () => {
    const changes: Record<string, unknown> = {
      firstName: 'رضا',
      lastName: 'کریمی',
      fatherName: 'x',
      birthDate: new Date('1992-03-21T00:00:00.000Z'),
      idBookletNumber: '9',
      idIssuePlace: 'تهران',
      workPlace: 'x',
      mobile: '09129999999',
      address: 'x',
      postalCode: '99999',
      emergencyPhone: '09120000001',
      nationalCode: '0010000026',
      idBookletImageUrl: '/z.jpg',
      nationalCardImageUrl: '/w.jpg',
    }
    for (const [key, value] of Object.entries(changes)) {
      expect(isProfileConfirmed(confirmed({ [key]: value })), key).toBe(false)
    }
  })

  it('profileConfirmedAt null → false', () => {
    expect(isProfileConfirmed(confirmed({ profileConfirmedAt: null }))).toBe(false)
  })

  it('هرگز تأییدنشده (hash null) → false', () => {
    expect(isProfileConfirmed({ ...BASE, profileConfirmedAt: null, profileConfirmedHash: null })).toBe(false)
    expect(isProfileConfirmed(BASE)).toBe(false)
  })
})
