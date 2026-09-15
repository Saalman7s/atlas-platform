import { describe, expect, it } from 'vitest'
import { buildAwaitingApprovalRows, buildCooperativeExport, type CooperativeExportEntry } from './cooperative-export'
import { jalaliBirthDateToGregorian } from '../identity/jalali-birth-date'

function entry(overrides: Partial<CooperativeExportEntry['personnel']> = {}, shareOverrides: Partial<CooperativeExportEntry['share']> = {}): CooperativeExportEntry {
  return {
    personnel: {
      id: 'p1',
      firstName: 'علی',
      lastName: 'محمدی',
      fatherName: 'حسن',
      idIssuePlace: 'مشهد',
      idBookletNumber: '1001',
      workPlace: 'منطقهٔ یک',
      registryFirstName: 'علی',
      registryLastName: 'محمدی',
      registryFatherName: 'حسن',
      nationalCode: '0010000011',
      birthDate: jalaliBirthDateToGregorian('1370/01/01'),
      mobile: '09120000001',
      identityVerifiedAt: new Date('2026-01-01'),
      identityVerifiedNationalCode: '0010000011',
      identityVerifiedBirthDate: '1370/01/01',
      mobileVerifiedAt: new Date('2026-01-01'),
      mobileVerifiedNumber: '09120000001',
      mobileVerifiedNationalCode: '0010000011',
      identityReviewStatus: 'NONE',
      ...overrides,
    },
    share: { personnelId: 'p1', membershipNumber: 5, initialQuantity: 10, quantity: 20, workPlace: 'منطقهٔ یک', ...shareOverrides },
  }
}

describe('buildCooperativeExport', () => {
  it('سهامدار تأییدشده با نام ثبت احوال → برگهٔ ۱، شمارهٔ عضویت پنج‌رقمی و مسلسل مشتق', () => {
    const result = buildCooperativeExport([entry()])
    expect(result.verified).toHaveLength(1)
    expect(result.needsCorrection).toHaveLength(0)
    expect(result.verified[0].membershipNumber).toBe('00005')
    expect(result.verified[0].serialNumber).toBe('ت-گ-الف-5')
    expect(result.verified[0].nationalCode).toBe('0010000011')
    expect(typeof result.verified[0].nationalCode).toBe('string')
  })

  it('مرتب‌سازی بر اساس شمارهٔ عضویت', () => {
    const result = buildCooperativeExport([
      entry({ id: 'p2' }, { personnelId: 'p2', membershipNumber: 2 }),
      entry({ id: 'p1' }, { personnelId: 'p1', membershipNumber: 1 }),
    ])
    expect(result.verified.map((r) => r.membershipNumber)).toEqual(['00001', '00002'])
  })

  it('VERIFIED ولی بدون نام ثبت احوال → برگهٔ ۲ با علت استعلام مجدد', () => {
    const result = buildCooperativeExport([entry({ registryFirstName: null, registryLastName: null })])
    expect(result.verified).toHaveLength(0)
    expect(result.needsCorrection).toHaveLength(1)
    expect(result.needsCorrection[0].reason).toContain('استعلام مجدد')
  })

  it('هویت تأییدنشده → برگهٔ ۲ با علت از getIdentityProblems', () => {
    const result = buildCooperativeExport([entry({ identityVerifiedAt: null, mobileVerifiedAt: null })])
    expect(result.needsCorrection).toHaveLength(1)
    expect(result.needsCorrection[0].reason.length).toBeGreaterThan(0)
  })

  it('ستون کد ملی از identityVerifiedNationalCode (کانونیک) می‌آید، نه رشتهٔ خام فیلد nationalCode', () => {
    // کد ملی خام بدون صفر اول، ولی هم‌ارز با شمارهٔ نرمال‌شده‌ای که در چک قبلی تأیید شده
    const result = buildCooperativeExport([entry({ nationalCode: '10000011', identityVerifiedNationalCode: '0010000011' })])
    expect(result.verified).toHaveLength(1)
    expect(result.verified[0].nationalCode).toBe('0010000011')
  })
})

describe('buildAwaitingApprovalRows', () => {
  it('ردیف‌های در انتظار تأیید بدون شمارهٔ عضویت', () => {
    const rows = buildAwaitingApprovalRows([
      {
        personnel: { firstName: 'مریم', lastName: 'نمونه', nationalCode: '0010000018', mobile: '09120000002' },
        purchase: { quantity: 20, totalAmount: 20_500_000, createdAt: new Date('2026-02-01') },
      },
    ])
    expect(rows).toHaveLength(1)
    expect(rows[0]).toMatchObject({ row: 1, firstName: 'مریم', quantity: 20, amountRial: 20_500_000 })
  })
})
