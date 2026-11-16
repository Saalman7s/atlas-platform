import { describe, expect, it } from 'vitest'
import { getIdentityStatus, isFatherNameLocked, isIdentityCurrent, isMobileCurrent, isNationalCodeLocked, type IdentitySnapshotPersonnel } from './status'

function base(overrides: Partial<IdentitySnapshotPersonnel> = {}): IdentitySnapshotPersonnel {
  return {
    nationalCode: '0010000018',
    birthDate: '1370/01/05',
    mobile: '09120000000',
    identityVerifiedAt: new Date('2026-01-01'),
    identityVerifiedNationalCode: '0010000018',
    identityVerifiedBirthDate: '1370/01/05',
    mobileVerifiedAt: new Date('2026-01-01'),
    mobileVerifiedNumber: '09120000000',
    mobileVerifiedNationalCode: '0010000018',
    identityReviewStatus: 'NONE',
    ...overrides,
  }
}

describe('isIdentityCurrent', () => {
  it('snapshot برابر با رکورد → true', () => {
    expect(isIdentityCurrent(base())).toBe(true)
  })

  it('هرگز تأیید نشده → false', () => {
    expect(isIdentityCurrent(base({ identityVerifiedAt: null }))).toBe(false)
  })

  it('کد ملی رکورد عوض شده → false', () => {
    expect(isIdentityCurrent(base({ nationalCode: '0010000026' }))).toBe(false)
  })

  it('تاریخ تولد رکورد عوض شده → false', () => {
    expect(isIdentityCurrent(base({ birthDate: '1370/02/05' }))).toBe(false)
  })

  it('رکورد بدون کد ملی/تاریخ تولد → false', () => {
    expect(isIdentityCurrent(base({ nationalCode: null }))).toBe(false)
    expect(isIdentityCurrent(base({ birthDate: null }))).toBe(false)
  })
})

describe('isMobileCurrent', () => {
  it('snapshot برابر → true', () => {
    expect(isMobileCurrent(base())).toBe(true)
  })

  it('موبایل رکورد عوض شده → false', () => {
    expect(isMobileCurrent(base({ mobile: '09121111111' }))).toBe(false)
  })

  it('کد ملی رکورد عوض شده (حتی موبایل همان) → false', () => {
    expect(isMobileCurrent(base({ nationalCode: '0010000026' }))).toBe(false)
  })

  it('هرگز تأیید نشده → false', () => {
    expect(isMobileCurrent(base({ mobileVerifiedAt: null }))).toBe(false)
  })
})

describe('getIdentityStatus', () => {
  it('هر دو snapshot برقرار → VERIFIED', () => {
    expect(getIdentityStatus(base())).toBe('VERIFIED')
  })

  it('یکی از دو snapshot باطل → UNVERIFIED', () => {
    expect(getIdentityStatus(base({ mobile: '09121111111' }))).toBe('UNVERIFIED')
    expect(getIdentityStatus(base({ nationalCode: '0010000026' }))).toBe('UNVERIFIED')
  })

  it('NEEDS_REVIEW مقدم است حتی اگر snapshot هم‌خوان باشد', () => {
    expect(getIdentityStatus(base({ identityReviewStatus: 'NEEDS_REVIEW' }))).toBe('NEEDS_REVIEW')
  })
})

describe('isFatherNameLocked', () => {
  it('احراز جاری + نام پدر ثبت‌شده → قفل', () => {
    expect(isFatherNameLocked({ ...base(), fatherName: 'علی' })).toBe(true)
  })

  it('احراز جاری ولی ثبت احوال نام پدر نداد → باز، تا پروفایل قابل تکمیل بماند', () => {
    expect(isFatherNameLocked({ ...base(), fatherName: null })).toBe(false)
    expect(isFatherNameLocked({ ...base(), fatherName: '  ' })).toBe(false)
  })

  it('بی احراز → باز', () => {
    expect(isFatherNameLocked({ ...base({ identityVerifiedAt: null }), fatherName: 'علی' })).toBe(false)
  })
})

describe('isNationalCodeLocked — کد ملی بین شاهکار و ثبت احوال مشترک است (ETB-M24)', () => {
  it('هر دو تأییدشده → قفل', () => {
    expect(isNationalCodeLocked(base())).toBe(true)
  })

  it('فقط ثبت احوال تأییدشده (شاهکار رد خورده روی موبایل دیگر) → باز هم قفل، چون کد ملی خودش تأیید شده', () => {
    expect(isNationalCodeLocked(base({ mobileVerifiedAt: null }))).toBe(true)
  })

  it('فقط شاهکار تأییدشده (ثبت احوال هنوز نیامده/رد شده) → باز هم قفل', () => {
    expect(isNationalCodeLocked(base({ identityVerifiedAt: null }))).toBe(true)
  })

  it('هیچ‌کدام تأییدنشده → باز', () => {
    expect(isNationalCodeLocked(base({ identityVerifiedAt: null, mobileVerifiedAt: null }))).toBe(false)
  })
})
