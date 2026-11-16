import { describe, expect, it } from 'vitest'
import { getIdentityProblems, type IdentityProblemsPersonnel } from './identity-problems'

const REQUIRED_PROFILE_FIELDS = {
  fatherName: 'پدر',
  birthDate: '1370/01/01',
  idBookletNumber: '123',
  idIssuePlace: 'مشهد',
  workPlace: 'منطقهٔ یک',
  mobile: '09120000000',
  address: 'آدرس',
  postalCode: '12345',
  emergencyPhone: '09121111111',
  nationalCode: '0010000011',
  idBookletImageUrl: '/x.jpg',
  nationalCardImageUrl: '/y.jpg',
}

function personnel(overrides: Partial<IdentityProblemsPersonnel> = {}): IdentityProblemsPersonnel {
  return {
    identityVerifiedAt: new Date(),
    identityVerifiedNationalCode: '0010000011',
    identityVerifiedBirthDate: '1370/01/01',
    mobileVerifiedAt: new Date(),
    mobileVerifiedNumber: '09120000000',
    mobileVerifiedNationalCode: '0010000011',
    identityReviewStatus: 'NONE',
    ...REQUIRED_PROFILE_FIELDS,
    ...overrides,
  }
}

describe('getIdentityProblems', () => {
  it('همه چیز درست → بدون مشکل', () => {
    expect(getIdentityProblems(personnel())).toEqual([])
  })

  it('کد ملی نامعتبر → NATIONAL_CODE_INVALID', () => {
    const problems = getIdentityProblems(personnel({ nationalCode: '123' }))
    expect(problems.map((p) => p.code)).toContain('NATIONAL_CODE_INVALID')
  })

  it('هویت تأییدنشده و آخرین چک NOT_MATCHED → IDENTITY_NOT_MATCHED', () => {
    const problems = getIdentityProblems(personnel({ identityVerifiedAt: null, lastIdentityOutcome: 'NOT_MATCHED' }))
    expect(problems.map((p) => p.code)).toContain('IDENTITY_NOT_MATCHED')
  })

  it('هویت هرگز چک نشده → IDENTITY_NOT_VERIFIED', () => {
    const problems = getIdentityProblems(personnel({ identityVerifiedAt: null, lastIdentityOutcome: undefined }))
    expect(problems.map((p) => p.code)).toContain('IDENTITY_NOT_VERIFIED')
  })

  it('sabtAhvalLocked=true → SABT_AHVAL_LOCKED به‌جای IDENTITY_NOT_MATCHED', () => {
    const problems = getIdentityProblems(
      personnel({ identityVerifiedAt: null, lastIdentityOutcome: 'NOT_MATCHED', sabtAhvalLocked: true }),
    )
    expect(problems.map((p) => p.code)).toEqual(['SABT_AHVAL_LOCKED'])
  })

  it('موبایل تأییدنشده و آخرین شاهکار NOT_MATCHED → MOBILE_NOT_OWNED', () => {
    const problems = getIdentityProblems(personnel({ mobileVerifiedAt: null, lastMobileOutcome: 'NOT_MATCHED' }))
    expect(problems.map((p) => p.code)).toContain('MOBILE_NOT_OWNED')
  })

  it('موبایل تأییدنشده ولی هرگز چک نشده → بدون MOBILE_NOT_OWNED (فقط رد واقعی مشکل حساب می‌شود)', () => {
    const problems = getIdentityProblems(personnel({ mobileVerifiedAt: null, lastMobileOutcome: undefined }))
    expect(problems.map((p) => p.code)).not.toContain('MOBILE_NOT_OWNED')
  })

  it('پروفایل ناقص → PROFILE_FIELDS_MISSING', () => {
    const problems = getIdentityProblems(personnel({ idIssuePlace: null }))
    expect(problems.map((p) => p.code)).toContain('PROFILE_FIELDS_MISSING')
  })

  it('identityReviewStatus=NEEDS_REVIEW → NEEDS_REVIEW حتی اگر snapshot هم‌خوان باشد', () => {
    const problems = getIdentityProblems(personnel({ identityReviewStatus: 'NEEDS_REVIEW' }))
    expect(problems.map((p) => p.code)).toEqual(['NEEDS_REVIEW'])
  })

  it('چند مشکل هم‌زمان → همه برگردانده می‌شوند', () => {
    const problems = getIdentityProblems(
      personnel({ nationalCode: null, mobileVerifiedAt: null, lastMobileOutcome: 'NOT_MATCHED', idIssuePlace: null }),
    )
    expect(problems.map((p) => p.code)).toEqual(
      expect.arrayContaining(['NATIONAL_CODE_INVALID', 'MOBILE_NOT_OWNED', 'PROFILE_FIELDS_MISSING']),
    )
  })
})
