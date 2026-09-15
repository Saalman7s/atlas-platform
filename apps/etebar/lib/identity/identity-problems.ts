/**
 * فهرست مشکلات احراز هویت/پروفایل یک پرسنل — پیام فارسی + «اقدام بعدی» برای پنل خودِ فرد،
 * برگهٔ «نیازمند اصلاح» پنل مدیر و برگهٔ ۲ خروجی اتاق تعاون (SHAREHOLDER_REGISTER.md §۵.۲/۶/۸).
 *
 * تابع خالص است — نتیجهٔ **آخرین** چک شاهکار/ثبت احوال را caller (که به دیتابیس دسترسی دارد)
 * پاس می‌دهد؛ بدون آن، تمایز «هرگز چک نشده» از «چک شد و رد شد» ممکن نیست، ولی تابع باز هم با
 * پیام عمومی‌تر کار می‌کند.
 */
import { isValidNationalCode } from '@atlas/kyc/utils'
import { isIdentityCurrent, isMobileCurrent, type IdentitySnapshotPersonnel } from './status'
import { isProfileComplete, type ProfileSubset } from '../utils/personnel-profile'

export type IdentityProblemCode =
  | 'NATIONAL_CODE_INVALID'
  | 'IDENTITY_NOT_VERIFIED'
  | 'IDENTITY_NOT_MATCHED'
  | 'MOBILE_NOT_OWNED'
  | 'PROFILE_FIELDS_MISSING'
  | 'NEEDS_REVIEW'

export interface IdentityProblem {
  code: IdentityProblemCode
  message: string
  /** اقدام بعدی پیشنهادی — برای نمایش کنار مشکل */
  action: string
}

export type LastCheckOutcome = 'MATCHED' | 'NOT_MATCHED' | 'INVALID_INPUT' | 'PROVIDER_ERROR' | 'SKIPPED_RATE_LIMIT' | null | undefined

export type IdentityProblemsPersonnel = IdentitySnapshotPersonnel &
  ProfileSubset & {
    /** نتیجهٔ آخرین ردیف `IdentityCheck` نوع NATIONAL_IDENTITY این پرسنل */
    lastIdentityOutcome?: LastCheckOutcome
    /** نتیجهٔ آخرین ردیف `IdentityCheck` نوع MOBILE_OWNERSHIP این پرسنل */
    lastMobileOutcome?: LastCheckOutcome
  }

const MESSAGES: Record<IdentityProblemCode, { message: string; action: string }> = {
  NEEDS_REVIEW: {
    message: 'نام ثبت‌شده با ثبت احوال یکسان نیست و نیازمند بررسی مدیر است.',
    action: 'بررسی و اصلاح نام یا رد دستی توسط مدیر',
  },
  NATIONAL_CODE_INVALID: {
    message: 'کد ملی ثبت‌شده نامعتبر یا خالی است.',
    action: 'ویرایش کد ملی صحیح',
  },
  IDENTITY_NOT_MATCHED: {
    message: 'کد ملی و تاریخ تولد با اطلاعات ثبت احوال مطابقت ندارد.',
    action: 'اصلاح تاریخ تولد یا استعلام مجدد',
  },
  IDENTITY_NOT_VERIFIED: {
    message: 'هویت این فرد هنوز با ثبت احوال تأیید نشده است.',
    action: 'استعلام هویت (خود فرد یا استعلام مجدد مدیر)',
  },
  MOBILE_NOT_OWNED: {
    message: 'شمارهٔ موبایل ثبت‌شده به نام خود فرد نیست (شاهکار رد شد).',
    action: 'ثبت شمارهٔ موبایل جدید به نام خود فرد',
  },
  PROFILE_FIELDS_MISSING: {
    message: 'اطلاعات فرم عضویت تعاونی کامل نیست.',
    action: 'تکمیل پروفایل',
  },
}

function problem(code: IdentityProblemCode): IdentityProblem {
  return { code, ...MESSAGES[code] }
}

/** ترتیب همان‌جایی است که یکی‌یکی رخ می‌دهد؛ همه‌ی مشکلات برگردانده می‌شوند، نه فقط اولی */
export function getIdentityProblems(p: IdentityProblemsPersonnel): IdentityProblem[] {
  const problems: IdentityProblem[] = []

  if (p.identityReviewStatus === 'NEEDS_REVIEW') problems.push(problem('NEEDS_REVIEW'))

  if (!p.nationalCode || !isValidNationalCode(p.nationalCode)) {
    problems.push(problem('NATIONAL_CODE_INVALID'))
  } else if (!isIdentityCurrent(p)) {
    problems.push(problem(p.lastIdentityOutcome === 'NOT_MATCHED' ? 'IDENTITY_NOT_MATCHED' : 'IDENTITY_NOT_VERIFIED'))
  }

  if (!isMobileCurrent(p) && p.lastMobileOutcome === 'NOT_MATCHED') problems.push(problem('MOBILE_NOT_OWNED'))

  if (!isProfileComplete(p)) problems.push(problem('PROFILE_FIELDS_MISSING'))

  return problems
}
