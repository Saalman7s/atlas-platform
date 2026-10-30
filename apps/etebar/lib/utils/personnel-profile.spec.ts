import { describe, expect, it } from 'vitest'
import { computeProfileHash } from '@/lib/personnel/profile-confirmation'
import { IRAN_GEO, IRAN_PROVINCES, citiesOfProvince, withCurrent } from '@/lib/constants/iran-geo'
import { getMissingProfileFields, isProfileComplete } from './personnel-profile'

const LEGACY_COMPLETE = {
  fatherName: 'علی', birthDate: '1990-01-01', idBookletNumber: '12', idIssuePlace: 'مشهد', workPlace: 'منطقه یک',
  mobile: '09120000000', address: 'مشهد، خیابان الف', postalCode: '1234567890', emergencyPhone: '09121111111',
  nationalCode: '0012345679', idBookletImageUrl: '/a', nationalCardImageUrl: '/b',
}

describe('province/city are not required for completeness (dashboard-polish E)', () => {
  it('legacy member with address but no province/city stays complete', () => {
    expect(isProfileComplete({ ...LEGACY_COMPLETE, province: null, city: null } as never)).toBe(true)
  })
  it('profile hash ignores province/city so old confirmations stay valid', () => {
    const base = { firstName: 'الف', lastName: 'ب', ...LEGACY_COMPLETE }
    expect(computeProfileHash({ ...base, province: 'خراسان رضوی', city: 'مشهد' } as never)).toBe(computeProfileHash(base))
  })
  it('missing-field label for workPlace is the new wording', () => {
    expect(getMissingProfileFields({ ...LEGACY_COMPLETE, workPlace: '' })).toEqual(['محل خدمت در شرکت گاز'])
  })
})

describe('iran-geo', () => {
  it('has 31 provinces, each with cities', () => {
    expect(IRAN_PROVINCES).toHaveLength(31)
    for (const p of Object.keys(IRAN_GEO)) expect(citiesOfProvince(p).length).toBeGreaterThan(3)
  })
  it('Khorasan Razavi is complete for its county seats and has no duplicates', () => {
    const cities = citiesOfProvince('خراسان رضوی')
    for (const c of ['مشهد', 'نیشابور', 'سبزوار', 'تربت حیدریه', 'قوچان', 'کاشمر', 'تربت جام', 'گناباد', 'چناران', 'درگز', 'سرخس', 'فریمان', 'تایباد', 'بردسکن', 'خواف', 'رشتخوار', 'کلات', 'بجستان', 'جغتای', 'جوین', 'خلیل‌آباد', 'داورزن', 'زاوه', 'فیروزه', 'مه‌ولات', 'باخرز', 'بینالود', 'کوهسرخ', 'لطف‌آباد', 'صالح‌آباد', 'ملک‌آباد']) {
      expect(cities).toContain(c)
    }
    expect(new Set(cities).size).toBe(cities.length)
  })
  it('withCurrent keeps a legacy free-text value selectable', () => {
    expect(withCurrent(['الف'], 'قدیمی')).toEqual(['قدیمی', 'الف'])
    expect(withCurrent(['الف'], 'الف')).toEqual(['الف'])
  })
})
