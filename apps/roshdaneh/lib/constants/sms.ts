/** purposeهای استاندارد seed در UI — ادمین می‌تواند ردیف جدید با کلید دلخواه اضافه کند. */
export const STANDARD_SMS_PURPOSES = [
  'LOGIN_OTP',
  'REGISTER_LINK',
  'SURVEY_LINK',
  'REGISTRATION_CONFIRMED',
  'ADMISSION_CONFIRMED',
  'GROUP_EXIT_CONFIRMED',
] as const

export const smsPurposeLabels: Record<string, string> = {
  LOGIN_OTP: 'ورود با کد یکبارمصرف',
  REGISTER_LINK: 'لینک ثبت‌نام',
  SURVEY_LINK: 'لینک نظرسنجی',
  REGISTRATION_CONFIRMED: 'تأیید ثبت‌نام گروه',
  ADMISSION_CONFIRMED: 'تأیید پذیرش گروه',
  GROUP_EXIT_CONFIRMED: 'تأیید خروج کامل گروه',
}

/**
 * متغیرهای هر purpose، دقیقاً به همان ترتیبی که در sendTemplateSms ارسال می‌شوند — در sms.ir
 * با همین نام‌ها در قالب Verify تعریف می‌شوند (پارامترهای named)؛ در ملی‌پیامک به همین ترتیب
 * (positional) در پترن BaseServiceNumber قرار می‌گیرند.
 */
export const smsPurposeVariables: Record<string, { name: string; description: string }[]> = {
  LOGIN_OTP: [
    { name: 'CODE', description: 'کد یکبارمصرف' },
    { name: 'VENUE_NAME', description: 'نام مجموعه (venueName تنظیمات)' },
  ],
  REGISTER_LINK: [
    { name: 'VENUE_NAME', description: 'نام مجموعه (venueName تنظیمات)' },
    { name: 'EVENT_NAME', description: 'نام دوره' },
    { name: 'LINK', description: 'لینک کوتاه فرم ثبت‌نام' },
  ],
  SURVEY_LINK: [
    { name: 'VENUE_NAME', description: 'نام مجموعه (venueName تنظیمات)' },
    { name: 'EVENT_NAME', description: 'نام دوره' },
    { name: 'LINK', description: 'لینک کوتاه فرم نظرسنجی' },
  ],
  REGISTRATION_CONFIRMED: [
    { name: 'NAME', description: 'نام و نام‌خانوادگی سرپرست گروه' },
    { name: 'GROUP_CODE', description: 'کد عددی گروه' },
    { name: 'EVENT_NAME', description: 'نام دوره' },
    { name: 'VENUE_NAME', description: 'نام مجموعه (venueName تنظیمات)' },
  ],
  ADMISSION_CONFIRMED: [
    { name: 'NAME', description: 'نام و نام‌خانوادگی سرپرست گروه' },
    { name: 'GROUP_CODE', description: 'کد عددی گروه' },
    { name: 'EVENT_NAME', description: 'نام دوره' },
    { name: 'VENUE_NAME', description: 'نام مجموعه (venueName تنظیمات)' },
  ],
  GROUP_EXIT_CONFIRMED: [
    { name: 'NAME', description: 'نام و نام‌خانوادگی سرپرست گروه' },
    { name: 'GROUP_CODE', description: 'کد عددی گروه' },
    { name: 'EVENT_NAME', description: 'نام دوره' },
    { name: 'VENUE_NAME', description: 'نام مجموعه (venueName تنظیمات)' },
  ],
}
