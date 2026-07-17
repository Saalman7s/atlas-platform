/** purposeهای استاندارد seed در UI — ادمین می‌تواند ردیف جدید با کلید دلخواه اضافه کند. */
export const STANDARD_SMS_PURPOSES = ['LOGIN_OTP', 'REGISTER_LINK', 'SURVEY_LINK'] as const

export const smsPurposeLabels: Record<string, string> = {
  LOGIN_OTP: 'ورود با کد یکبارمصرف',
  REGISTER_LINK: 'لینک ثبت‌نام',
  SURVEY_LINK: 'لینک نظرسنجی',
}
