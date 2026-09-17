/** پیام فارسی و HTTP status هر `IdentityOutcome` (سند IDENTITY_VERIFICATION.md جدول §۷.۲) */
import type { IdentityOutcome } from './decide'
import { DEFAULT_TENANT_NAME } from '../organization/tenant-name-constants'

export interface IdentityOutcomeMessage {
  message: string
  httpStatus: number
}

export function identityOutcomeMessage(
  outcome: IdentityOutcome,
  tenantName: string = DEFAULT_TENANT_NAME,
): IdentityOutcomeMessage {
  switch (outcome.code) {
    case 'VERIFIED':
      return { message: '', httpStatus: 200 }
    case 'MOBILE_NOT_OWNED':
      return {
        message: 'این شماره موبایل به نام کد ملی واردشده ثبت نشده است. لطفاً سیم‌کارتی که به نام خودتان است وارد کنید.',
        httpStatus: 422,
      }
    case 'IDENTITY_NOT_MATCHED':
      return { message: 'کد ملی و تاریخ تولد با اطلاعات ثبت احوال مطابقت ندارد.', httpStatus: 422 }
    case 'IDENTITY_DECEASED':
      return { message: 'امکان احراز هویت برای این کد ملی وجود ندارد.', httpStatus: 422 }
    case 'NAME_MISMATCH':
      return {
        message: `نام ثبت‌شده در سامانه با ثبت احوال یکسان نیست؛ درخواست شما برای ${tenantName} ارسال شد.`,
        httpStatus: 409,
      }
    case 'INVALID_INPUT':
      return { message: outcome.message, httpStatus: 422 }
    case 'RATE_LIMITED':
      return { message: 'تعداد تلاش‌ها بیش از حد مجاز است؛ فردا دوباره تلاش کنید.', httpStatus: 429 }
    case 'SERVICE_UNAVAILABLE':
      return { message: 'سامانهٔ استعلام موقتاً در دسترس نیست؛ چند دقیقه بعد دوباره تلاش کنید.', httpStatus: 503 }
  }
}
