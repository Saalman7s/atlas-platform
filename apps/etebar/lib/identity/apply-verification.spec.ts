import { describe, expect, it } from 'vitest'
import {
  registryFromCheck,
  registryFullName,
  registryNameChangeDescription,
  verifiedPersonnelData,
} from './apply-verification'
import { isIdentityCurrent, isMobileCurrent, type IdentitySnapshotPersonnel } from './status'

const registry = { firstName: 'سيدعلي', lastName: 'كريمي نژاد', fatherName: 'سيدحسن' }
const now = new Date('2026-09-15T08:00:00Z')

describe('verifiedPersonnelData', () => {
  it('نام نرمال‌شده روی رکورد و نسخهٔ خام در registry*', () => {
    const data = verifiedPersonnelData({ nationalCode: '0010000011', birthDate: '1370/1/5', mobile: '09120000000', registry, now })
    expect(data).toMatchObject({
      firstName: 'سیدعلی',
      lastName: 'کریمی نژاد',
      fatherName: 'سیدحسن',
      registryFirstName: 'سيدعلي',
      registryLastName: 'كريمي نژاد',
      registryFatherName: 'سيدحسن',
      identityVerifiedBirthDate: '1370/01/05',
      mobileVerifiedNumber: '09120000000',
    })
  })

  it('تاریخ تولد رکورد همان مقدار تأییدشده می‌شود تا snapshot بلافاصله «جاری» باشد', () => {
    const data = verifiedPersonnelData({ nationalCode: '0010000011', birthDate: '1370/1/5', mobile: '09120000000', registry: null, now })
    const record = {
      nationalCode: data.nationalCode,
      birthDate: data.birthDate,
      mobile: '09120000000',
      identityVerifiedAt: data.identityVerifiedAt,
      identityVerifiedNationalCode: data.identityVerifiedNationalCode,
      identityVerifiedBirthDate: data.identityVerifiedBirthDate,
      mobileVerifiedAt: data.mobileVerifiedAt,
      mobileVerifiedNumber: data.mobileVerifiedNumber,
      mobileVerifiedNationalCode: data.mobileVerifiedNationalCode,
      identityReviewStatus: 'NONE',
    } as IdentitySnapshotPersonnel
    expect(isIdentityCurrent(record)).toBe(true)
    expect(isMobileCurrent(record)).toBe(true)
  })

  it('بدون registry نام رکورد دست نمی‌خورد؛ بدون mobile snapshot موبایل هم نه', () => {
    const data = verifiedPersonnelData({ nationalCode: '0010000011', birthDate: new Date('1991-03-25T00:00:00Z'), mobile: null, registry: null, now })
    expect(data).not.toHaveProperty('firstName')
    expect(data).not.toHaveProperty('registryFirstName')
    expect(data).not.toHaveProperty('mobileVerifiedAt')
    expect(data.identityVerifiedBirthDate).toBe('1370/01/05')
  })

  it('نام پدر خالی ثبت احوال، نام پدر رکورد را پاک نمی‌کند', () => {
    const data = verifiedPersonnelData({ nationalCode: '0010000011', birthDate: '1370/01/05', mobile: null, registry: { ...registry, fatherName: null }, now })
    expect(data).not.toHaveProperty('fatherName')
    expect(data.registryFatherName).toBeNull()
  })
})

describe('registryNameChangeDescription', () => {
  it('فقط وقتی نام بعد از نرمال‌سازی واقعاً عوض شده متن می‌دهد', () => {
    expect(registryNameChangeDescription({ firstName: 'سیدعلی', lastName: 'کریمی نژاد', fatherName: 'سیدحسن' }, registry)).toBeNull()
    expect(registryNameChangeDescription({ firstName: 'علی', lastName: 'کریمی نژاد', fatherName: null }, registry)).toContain('«علی کریمی نژاد» ← «سیدعلی کریمی نژاد»')
  })
})

describe('registryFromCheck / registryFullName', () => {
  it('ردیف بدون نام → null؛ با نام → نام کامل نرمال', () => {
    expect(registryFromCheck({ registryFirstName: null, registryLastName: 'x' })).toBeNull()
    expect(registryFullName(registryFromCheck({ registryFirstName: 'سيدعلي', registryLastName: 'كريمي نژاد' }))).toBe('سیدعلی کریمی نژاد')
  })
})
