import { describe, expect, it } from 'vitest'
import { decideIdentity } from './decide'
import type { KycMeta, MobileOwnershipResult, NationalIdentityResult, RegistryPerson } from '@atlas/kyc'

const meta: KycMeta = { provider: 'mock', durationMs: 10 }

function matched(): MobileOwnershipResult {
  return { outcome: 'MATCHED', meta }
}
function notMatched(): MobileOwnershipResult {
  return { outcome: 'NOT_MATCHED', meta }
}
function identityMatched(person: Partial<RegistryPerson> = {}): NationalIdentityResult {
  return {
    outcome: 'MATCHED',
    meta,
    person: { nationalCode: '0010000018', firstName: 'علی', lastName: 'محمدی', fatherName: null, isAlive: true, ...person },
  }
}

describe('decideIdentity', () => {
  it('«قبلاً تأیید شده» — هیچ نتیجه‌ای پاس داده نشده → VERIFIED (صفر فراخوانی)', () => {
    expect(decideIdentity({})).toEqual({ code: 'VERIFIED' })
  })

  it('شاهکار و ثبت احوال هر دو موفق و نام یکی → VERIFIED با registryPerson', () => {
    const result = decideIdentity({
      mobileResult: matched(),
      identityResult: identityMatched(),
      recordFirstName: 'علی',
      recordLastName: 'محمدی',
    })
    expect(result.code).toBe('VERIFIED')
    if (result.code === 'VERIFIED') expect(result.registryPerson?.firstName).toBe('علی')
  })

  it('شاهکار رد شد → MOBILE_NOT_OWNED (ثبت احوال دیده نمی‌شود حتی اگر پاس داده شود)', () => {
    const result = decideIdentity({ mobileResult: notMatched(), identityResult: identityMatched() })
    expect(result).toEqual({ code: 'MOBILE_NOT_OWNED' })
  })

  it('ثبت احوال رد شد → IDENTITY_NOT_MATCHED', () => {
    const result = decideIdentity({ mobileResult: matched(), identityResult: { outcome: 'NOT_MATCHED', meta } })
    expect(result).toEqual({ code: 'IDENTITY_NOT_MATCHED' })
  })

  it('فوت‌شده → IDENTITY_DECEASED', () => {
    const result = decideIdentity({ mobileResult: matched(), identityResult: identityMatched({ isAlive: false }) })
    expect(result).toEqual({ code: 'IDENTITY_DECEASED' })
  })

  it('نام رکورد با ثبت احوال یکی نیست → NAME_MISMATCH با registryPerson', () => {
    const result = decideIdentity({
      mobileResult: matched(),
      identityResult: identityMatched(),
      recordFirstName: 'آزمون',
      recordLastName: 'آزمایشی‌زاده',
    })
    expect(result.code).toBe('NAME_MISMATCH')
    if (result.code === 'NAME_MISMATCH') expect(result.registryPerson.firstName).toBe('علی')
  })

  it('بدون نام رکورد برای تطبیق (بازنشسته) → تطبیق نام رد نمی‌شود', () => {
    const result = decideIdentity({ mobileResult: matched(), identityResult: identityMatched() })
    expect(result.code).toBe('VERIFIED')
  })

  it('ورودی نامعتبر شاهکار → INVALID_INPUT با field', () => {
    const result = decideIdentity({ mobileResult: { outcome: 'INVALID_INPUT', field: 'mobile', message: 'نامعتبر', meta } })
    expect(result).toEqual({ code: 'INVALID_INPUT', field: 'mobile', message: 'نامعتبر' })
  })

  it('خطای provider ثبت احوال → SERVICE_UNAVAILABLE با kycErrorCode', () => {
    const result = decideIdentity({
      mobileResult: matched(),
      identityResult: { outcome: 'PROVIDER_ERROR', code: 'SERVICE_UNAVAILABLE', message: 'در دسترس نیست', meta },
    })
    expect(result).toEqual({ code: 'SERVICE_UNAVAILABLE', kycErrorCode: 'SERVICE_UNAVAILABLE', message: 'در دسترس نیست' })
  })

  it('INSUFFICIENT_CREDIT از provider شاهکار → SERVICE_UNAVAILABLE (نه INVALID_INPUT)', () => {
    // شارژ نبودن کیف‌پول زحل نباید به کاربر نشان داده شود؛ باید مثل هر PROVIDER_ERROR به مدیران اطلاع داده شود
    const result = decideIdentity({
      mobileResult: {
        outcome: 'PROVIDER_ERROR',
        code: 'INSUFFICIENT_CREDIT',
        message: 'کیف پول اعتبار کافی جهت انجام فرایند درخواست را ندارد لطفا حساب خود را شارژ کنید',
        meta,
      },
    })
    expect(result).toEqual({
      code: 'SERVICE_UNAVAILABLE',
      kycErrorCode: 'INSUFFICIENT_CREDIT',
      message: 'کیف پول اعتبار کافی جهت انجام فرایند درخواست را ندارد لطفا حساب خود را شارژ کنید',
    })
  })
})
