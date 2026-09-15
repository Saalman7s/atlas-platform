import { beforeEach, describe, expect, it, vi } from 'vitest'

const getIdentityModeSharePurchase = vi.fn()
const getRosterEnforceSharePurchase = vi.fn()
vi.mock('@/lib/identity/settings', () => ({ getIdentityModeSharePurchase, getRosterEnforceSharePurchase }))

const { getShareEligibility } = await import('./share-eligibility')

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
  return {
    rosterStatus: 'LISTED' as const,
    attendanceStatus: 'PRESENT' as const,
    identityVerifiedAt: new Date(),
    identityVerifiedNationalCode: '0010000018',
    identityVerifiedBirthDate: '1370/01/01',
    mobileVerifiedAt: new Date(),
    mobileVerifiedNumber: '09120000000',
    mobileVerifiedNationalCode: '0010000018',
    identityReviewStatus: 'NONE' as const,
    ...REQUIRED_PROFILE_FIELDS,
    ...overrides,
  }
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

  it('identity_mode=off → NEEDS_REVIEW و عدم احراز نادیده گرفته می‌شود', async () => {
    expect(await getShareEligibility(personnel({ identityReviewStatus: 'NEEDS_REVIEW', identityVerifiedAt: null }))).toEqual({ ok: true })
  })

  it('identity_mode=shadow و NEEDS_REVIEW → مسدود (بدون توجه به mode)', async () => {
    getIdentityModeSharePurchase.mockResolvedValue('shadow')
    expect(await getShareEligibility(personnel({ identityReviewStatus: 'NEEDS_REVIEW' }))).toEqual({ ok: false, reason: 'IDENTITY_NEEDS_REVIEW' })
  })

  it('identity_mode=shadow و تأییدنشده → مسدود نمی‌شود (shadow جلوی کاربر را نمی‌گیرد)', async () => {
    getIdentityModeSharePurchase.mockResolvedValue('shadow')
    expect(await getShareEligibility(personnel({ identityVerifiedAt: null }))).toEqual({ ok: true })
  })

  it('identity_mode=enforce و تأییدنشده → IDENTITY_UNVERIFIED', async () => {
    getIdentityModeSharePurchase.mockResolvedValue('enforce')
    expect(await getShareEligibility(personnel({ identityVerifiedAt: null }))).toEqual({ ok: false, reason: 'IDENTITY_UNVERIFIED' })
  })

  it('identity_mode=enforce و تأییدشده → مجاز', async () => {
    getIdentityModeSharePurchase.mockResolvedValue('enforce')
    expect(await getShareEligibility(personnel())).toEqual({ ok: true })
  })
})
