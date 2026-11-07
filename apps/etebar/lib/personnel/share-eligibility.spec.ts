import { beforeEach, describe, expect, it, vi } from 'vitest'

const getIdentityModeSharePurchase = vi.fn()
const getRosterEnforceSharePurchase = vi.fn()
vi.mock('@/lib/identity/settings', () => ({ getIdentityModeSharePurchase, getRosterEnforceSharePurchase }))

const { getShareEligibility } = await import('./share-eligibility')
const { computeProfileHash } = await import('./profile-confirmation')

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
  nationalCode: '0010000018',
  idBookletImageUrl: '/x.jpg',
  nationalCardImageUrl: '/y.jpg',
}

function personnel(overrides: Record<string, unknown> = {}) {
  const base = {
    rosterStatus: 'LISTED' as const,
    attendanceStatus: 'PRESENT' as const,
    selfRegisteredOffRoster: false,
    registrationApprovalStatus: 'NONE' as const,
    identityVerifiedAt: new Date(),
    identityVerifiedNationalCode: '0010000018',
    identityVerifiedBirthDate: '1370/01/01',
    mobileVerifiedAt: new Date(),
    mobileVerifiedNumber: '09120000000',
    mobileVerifiedNationalCode: '0010000018',
    identityReviewStatus: 'NONE' as const,
    ...REQUIRED_PROFILE_FIELDS,
    firstName: 'علی',
    lastName: 'رضایی',
  }
  // پیش‌فرض: تأییدشده؛ override با `profileConfirmedAt: null` یا تغییر فیلد، تأیید را می‌پراند
  return { ...base, profileConfirmedAt: new Date(), profileConfirmedHash: computeProfileHash(base), ...overrides }
}

describe('getShareEligibility — ترتیب دلایل', () => {
  beforeEach(() => {
    getIdentityModeSharePurchase.mockReset().mockResolvedValue('off')
    getRosterEnforceSharePurchase.mockReset().mockResolvedValue(false)
  })

  it('همه چیز درست و همه تنظیمات خاموش → مجاز', async () => {
    expect(await getShareEligibility(personnel())).toEqual({ ok: true })
  })

  it('roster_enforce=false → NOT_LISTED هم مجاز است', async () => {
    expect(await getShareEligibility(personnel({ rosterStatus: 'NOT_LISTED' }))).toEqual({ ok: true })
  })

  it('roster_enforce=true و NOT_LISTED → NOT_IN_LATEST_ROSTER', async () => {
    getRosterEnforceSharePurchase.mockResolvedValue(true)
    expect(await getShareEligibility(personnel({ rosterStatus: 'REMOVED' }))).toEqual({ ok: false, reason: 'NOT_IN_LATEST_ROSTER' })
  })

  it('roster_enforce=true و ABSENT → ABSENT', async () => {
    getRosterEnforceSharePurchase.mockResolvedValue(true)
    expect(await getShareEligibility(personnel({ attendanceStatus: 'ABSENT' }))).toEqual({ ok: false, reason: 'ABSENT' })
  })

  it('roster_enforce=true و ON_MISSION → مجاز (فقط ABSENT رد می‌شود)', async () => {
    getRosterEnforceSharePurchase.mockResolvedValue(true)
    expect(await getShareEligibility(personnel({ attendanceStatus: 'ON_MISSION' }))).toEqual({ ok: true })
  })

  it('پروفایل ناقص → PROFILE_INCOMPLETE', async () => {
    expect(await getShareEligibility(personnel({ idIssuePlace: null }))).toEqual({ ok: false, reason: 'PROFILE_INCOMPLETE' })
  })

  it('identity_mode=off دیگر احراز را دور نمی‌زند: تأییدنشده → IDENTITY_UNVERIFIED', async () => {
    expect(await getShareEligibility(personnel({ identityVerifiedAt: null }))).toEqual({ ok: false, reason: 'IDENTITY_UNVERIFIED' })
  })

  it('identity_mode=off و NEEDS_REVIEW → IDENTITY_NEEDS_REVIEW', async () => {
    expect(await getShareEligibility(personnel({ identityReviewStatus: 'NEEDS_REVIEW' }))).toEqual({ ok: false, reason: 'IDENTITY_NEEDS_REVIEW' })
  })

  it.each(['off', 'shadow', 'enforce'])('identity_mode=%s: موبایل تأییدنشده → IDENTITY_UNVERIFIED', async (mode) => {
    getIdentityModeSharePurchase.mockResolvedValue(mode)
    expect(await getShareEligibility(personnel({ mobileVerifiedAt: null }))).toEqual({ ok: false, reason: 'IDENTITY_UNVERIFIED' })
  })

  it.each(['off', 'shadow', 'enforce'])('identity_mode=%s: احرازشده و تأییدشده → مجاز', async (mode) => {
    getIdentityModeSharePurchase.mockResolvedValue(mode)
    expect(await getShareEligibility(personnel())).toEqual({ ok: true })
  })

  it('احرازشده ولی تأیید پروفایل نشده → PROFILE_NOT_CONFIRMED', async () => {
    expect(await getShareEligibility(personnel({ profileConfirmedAt: null }))).toEqual({ ok: false, reason: 'PROFILE_NOT_CONFIRMED' })
  })

  it('تغییر فیلد پس از تأیید → PROFILE_NOT_CONFIRMED (hash باطل)', async () => {
    expect(await getShareEligibility(personnel({ address: 'آدرس جدید' }))).toEqual({ ok: false, reason: 'PROFILE_NOT_CONFIRMED' })
  })

  it('ترتیب: PROFILE_INCOMPLETE < IDENTITY_* < PROFILE_NOT_CONFIRMED', async () => {
    const unconfirmed = { profileConfirmedAt: null }
    expect(await getShareEligibility(personnel({ ...unconfirmed, idIssuePlace: null, identityVerifiedAt: null }))).toEqual({ ok: false, reason: 'PROFILE_INCOMPLETE' })
    expect(await getShareEligibility(personnel({ ...unconfirmed, identityVerifiedAt: null }))).toEqual({ ok: false, reason: 'IDENTITY_UNVERIFIED' })
    expect(await getShareEligibility(personnel({ ...unconfirmed, identityReviewStatus: 'NEEDS_REVIEW', identityVerifiedAt: null }))).toEqual({ ok: false, reason: 'IDENTITY_NEEDS_REVIEW' })
  })

  it('roster_enforce=true: NOT_IN_LATEST_ROSTER مقدم بر همه', async () => {
    getRosterEnforceSharePurchase.mockResolvedValue(true)
    expect(await getShareEligibility(personnel({ rosterStatus: 'NOT_LISTED', idIssuePlace: null, profileConfirmedAt: null }))).toEqual({ ok: false, reason: 'NOT_IN_LATEST_ROSTER' })
  })

  describe('عضو تأییدشده‌ی خارج از فهرست (selfRegisteredOffRoster=true, registrationApprovalStatus=APPROVED)', () => {
    beforeEach(() => getRosterEnforceSharePurchase.mockResolvedValue(true))

    it('تأییدشده و NOT_LISTED → از گیت رُستر معاف است (مجاز)', async () => {
      expect(
        await getShareEligibility(personnel({ rosterStatus: 'NOT_LISTED', selfRegisteredOffRoster: true, registrationApprovalStatus: 'APPROVED' })),
      ).toEqual({ ok: true })
    })

    it('تأییدشده و REMOVED → از گیت رُستر معاف است (مجاز)', async () => {
      expect(
        await getShareEligibility(personnel({ rosterStatus: 'REMOVED', selfRegisteredOffRoster: true, registrationApprovalStatus: 'APPROVED' })),
      ).toEqual({ ok: true })
    })

    it('selfRegisteredOffRoster=true ولی PENDING → هنوز بلاک است', async () => {
      expect(
        await getShareEligibility(personnel({ rosterStatus: 'NOT_LISTED', selfRegisteredOffRoster: true, registrationApprovalStatus: 'PENDING' })),
      ).toEqual({ ok: false, reason: 'NOT_IN_LATEST_ROSTER' })
    })

    it('selfRegisteredOffRoster=true ولی REJECTED → هنوز بلاک است', async () => {
      expect(
        await getShareEligibility(personnel({ rosterStatus: 'NOT_LISTED', selfRegisteredOffRoster: true, registrationApprovalStatus: 'REJECTED' })),
      ).toEqual({ ok: false, reason: 'NOT_IN_LATEST_ROSTER' })
    })

    it('selfRegisteredOffRoster=false و APPROVED → هنوز بلاک است (فقط ثبت‌نام خودکار معاف می‌شود)', async () => {
      expect(
        await getShareEligibility(personnel({ rosterStatus: 'NOT_LISTED', selfRegisteredOffRoster: false, registrationApprovalStatus: 'APPROVED' })),
      ).toEqual({ ok: false, reason: 'NOT_IN_LATEST_ROSTER' })
    })

    it('تأییدشده و ABSENT → مجاز (غیبت فقط اعضای فهرست را بلاک می‌کند؛ خارج از فهرست تأییدشده شامل غیبت نمی‌شود)', async () => {
      expect(
        await getShareEligibility(personnel({ rosterStatus: 'NOT_LISTED', attendanceStatus: 'ABSENT', selfRegisteredOffRoster: true, registrationApprovalStatus: 'APPROVED' })),
      ).toEqual({ ok: true })
    })
  })
})
