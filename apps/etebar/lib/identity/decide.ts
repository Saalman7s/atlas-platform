/**
 * تصمیم‌گیری نتیجهٔ احراز هویت (سند IDENTITY_VERIFICATION.md §۷.۲) — تابع خالص.
 *
 * ورودی، نتیجهٔ از پیش‌اجراشدهٔ هر دو استعلام (یا `undefined` اگر لازم نبوده — «قبلاً تأیید شده»
 * یا context آن چک را نمی‌خواهد). ترتیب اولویت خطا مطابق شاهکار→ثبت‌احوال→فوت→تطابق نام است؛
 * فراخوانی provider و توقف بعد از اولین شکست مسئولیت orchestrator (`verify-personnel.ts`) است،
 * نه این تابع.
 */
import { personNameMatches } from '@atlas/kyc/utils'
import type { KycErrorCode, MobileOwnershipResult, NationalIdentityResult, RegistryPerson } from '@atlas/kyc'

export type IdentityOutcome =
  | { code: 'VERIFIED'; registryPerson?: RegistryPerson }
  | { code: 'MOBILE_NOT_OWNED' }
  | { code: 'IDENTITY_NOT_MATCHED' }
  | { code: 'IDENTITY_DECEASED' }
  | { code: 'NAME_MISMATCH'; registryPerson: RegistryPerson }
  | { code: 'INVALID_INPUT'; field: 'nationalCode' | 'mobile' | 'birthDate' | null; message: string }
  | { code: 'RATE_LIMITED' }
  | { code: 'SERVICE_UNAVAILABLE'; kycErrorCode: KycErrorCode; message: string }

export interface DecideIdentityInput {
  /** نتیجهٔ شاهکار — `undefined` یعنی چک لازم نبود (context آن را نمی‌خواهد یا «قبلاً تأیید شده») */
  mobileResult?: MobileOwnershipResult
  /** نتیجهٔ ثبت احوال — `undefined` یعنی چک لازم نبود */
  identityResult?: NationalIdentityResult
  /** نام رکورد فعلی برای تطبیق با نام ثبت احوال؛ `undefined` یعنی تطبیق نام لازم نیست (مثلاً ثبت‌نام بازنشسته با نام خودِ ورودی که همان چیزی است که استعلام شد) */
  recordFirstName?: string
  recordLastName?: string
}

export function decideIdentity(input: DecideIdentityInput): IdentityOutcome {
  if (input.mobileResult) {
    const r = input.mobileResult
    if (r.outcome === 'NOT_MATCHED') return { code: 'MOBILE_NOT_OWNED' }
    if (r.outcome === 'INVALID_INPUT') return { code: 'INVALID_INPUT', field: r.field, message: r.message }
    if (r.outcome === 'PROVIDER_ERROR') return { code: 'SERVICE_UNAVAILABLE', kycErrorCode: r.code, message: r.message }
    // MATCHED → ادامه به ثبت احوال
  }

  if (input.identityResult) {
    const r = input.identityResult
    if (r.outcome === 'NOT_MATCHED') return { code: 'IDENTITY_NOT_MATCHED' }
    if (r.outcome === 'INVALID_INPUT') return { code: 'INVALID_INPUT', field: r.field, message: r.message }
    if (r.outcome === 'PROVIDER_ERROR') return { code: 'SERVICE_UNAVAILABLE', kycErrorCode: r.code, message: r.message }

    if (r.person.isAlive === false) return { code: 'IDENTITY_DECEASED' }

    if (input.recordFirstName != null && input.recordLastName != null) {
      const matches = personNameMatches(
        `${input.recordFirstName} ${input.recordLastName}`,
        `${r.person.firstName} ${r.person.lastName}`,
      )
      if (!matches) return { code: 'NAME_MISMATCH', registryPerson: r.person }
    }

    return { code: 'VERIFIED', registryPerson: r.person }
  }

  return { code: 'VERIFIED' }
}
