import { NextResponse } from 'next/server'

const errors = {
  GUARDIAN_LINK_NOT_FOUND: [404, 'پیوند یا حساب فعال در این مجموعه پیدا نشد.'],
  GUARDIAN_LINK_CONFLICT: [409, 'پیوند دیگری وجود دارد یا وضعیت پیوند تغییر کرده است.'],
  GUARDIAN_L2_REQUIRED: [422, 'حساب سرپرست باید احراز هویت سطح دو را تکمیل کند.'],
  GUARDIAN_INVALID_WINDOW: [422, 'تاریخ انقضای پیوند باید در آینده باشد.'],
  ATTENDANCE_LIST_NOT_FOUND: [404, 'فهرست، جلسه یا عضو در دسترس نیست.'],
  ATTENDANCE_LIST_ARCHIVED: [409, 'این فهرست یا جلسه بایگانی شده است.'],
  ATTENDANCE_LIST_EMPTY: [422, 'فهرست در حال حاضر عضو فعال ندارد.'],
  ATTENDANCE_LIST_CONFLICT: [409, 'فهرست یا جلسه تغییر کرده است. صفحه را تازه‌سازی کنید.'],
  ATTENDANCE_LIST_LAST_MANAGER: [409, 'ابتدا مدیر فعال دیگری بدون تاریخ انقضا تعیین کنید.'],
  ATTENDANCE_LIST_INVALID_STATUS: [422, 'یکی از وضعیت‌های حضور در این فهرست فعال نیست.'],
  SCOPE_NOT_FOUND: [404, 'دامنه یا تخصیص در این مجموعه پیدا نشد.'],
  ASSIGNMENT_OVERLAP: [409, 'برای این نقش یا جایگاه، تخصیص هم‌پوشان وجود دارد.'],
  INVALID_SCOPE_WINDOW: [422, 'دامنه، مجوز یا بازهٔ زمانی تخصیص معتبر نیست.'],
  FORBIDDEN: [403, 'برای این عملیات مجوز ندارید.'],
  L2_REQUIRED: [403, 'این عملیات به احراز هویت سطح دو برای شما نیاز دارد.'],
  TARGET_L2_REQUIRED: [422, 'قبل از تخصیص نقش ممتاز، احراز هویت سطح دو کاربر را تکمیل کنید.'],
  REAUTH_REQUIRED: [428, 'برای ادامه، رمز عبور فعلی خود را وارد کنید.'],
  REAUTH_INVALID: [401, 'رمز عبور فعلی صحیح نیست.'],
  REAUTH_LIMIT: [429, 'تعداد تلاش‌ها بیش از حد مجاز است. چند دقیقهٔ دیگر دوباره تلاش کنید.'],
  SELF_ACTION: [403, 'بررسی یا تغییر این دسترسی برای حساب خودتان مجاز نیست.'],
  LAST_ELIGIBLE_ADMIN: [409, 'ابتدا مدیر فعال دیگری با احراز هویت سطح دو تعیین کنید.'],
  GOVERNANCE_CONFLICT: [409, 'دسترسی یا وضعیت هم‌زمان تغییر کرد. صفحه را تازه‌سازی کنید.'],
} as const

export class GovernanceError extends Error {
  constructor(readonly code: keyof typeof errors) { super(code) }
}

export function governanceResponse(error: unknown) {
  if (error instanceof GovernanceError) {
    const [status, message] = errors[error.code]
    return NextResponse.json({ code: error.code, error: message }, { status, headers: { 'Cache-Control': 'private, no-store' } })
  }
  if (error && typeof error === 'object' && ('code' in error && error.code === 'P2034' || 'cause' in error
    && error.cause && typeof error.cause === 'object' && 'kind' in error.cause && error.cause.kind === 'TransactionWriteConflict')) {
    return governanceResponse(new GovernanceError('GOVERNANCE_CONFLICT'))
  }
  return null
}
