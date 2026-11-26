/**
 * purposeهای استاندارد seed‌شده در UI تنظیمات/ساخت کمپین پیامک (ETB-M28). ادمین هنگام ساخت
 * کمپین می‌تواند یک کلید دلخواه دیگر هم به‌عنوان purpose وارد کند (مثل مجوز مشابه در
 * `apps/mizban/lib/constants/sms.ts`) — این فهرست enum بسته‌ای در دیتابیس نیست، فقط گزینه‌های
 * seed‌شده است.
 */
export const STANDARD_SMS_PURPOSES = [
  'LOGIN_OTP',
  'REGISTRATION_APPROVED',
  'REGISTRATION_REJECTED',
  'SHARE_PAID',
  'SHARE_APPROVED',
  'SHAREHOLDER_REMINDER',
  'CAMPAIGN_GENERIC',
] as const

export type SmsPurpose = (typeof STANDARD_SMS_PURPOSES)[number]

export const smsPurposeLabels: Record<string, string> = {
  LOGIN_OTP: 'ورود با کد یکبارمصرف',
  REGISTRATION_APPROVED: 'تأیید ثبت‌نام خارج از فهرست',
  REGISTRATION_REJECTED: 'رد ثبت‌نام خارج از فهرست',
  SHARE_PAID: 'پرداخت خرید سهم (در انتظار تأیید)',
  SHARE_APPROVED: 'تأیید خرید سهم',
  SHAREHOLDER_REMINDER: 'یادآوری اصلاح اطلاعات سهامدار',
  CAMPAIGN_GENERIC: 'کمپین عمومی (پیامک انبوه)',
}

/**
 * متغیرهای هر purpose، دقیقاً به همان نام و ترتیبی که در `build*Params` موجود ساخته می‌شوند
 * (`apps/etebar/lib/registration/approval-sms.ts`، `apps/etebar/lib/shares/purchase-sms.ts`) —
 * تغییر این نام‌ها بدون تغییر همان فایل‌ها، پارامتر غلط به `sendVerify` می‌فرستد:
 *   REGISTRATION_APPROVED / REGISTRATION_REJECTED → NAME, TENANT
 *   SHARE_PAID                                    → NAME, AMOUNT, QUANTITY
 *   SHARE_APPROVED                                → NAME, QUANTITY, TOTAL, MEMBERSHIP
 * LOGIN_OTP از `sendOTP` (نه `sendVerify`) استفاده می‌کند؛ CODE همان پارامتری است که
 * `packages/core/sms/src/providers/sms-ir.ts` خودش برای Verify API می‌سازد.
 * SHAREHOLDER_REMINDER امروز بدون پارامتر ارسال می‌شود (`apps/etebar/lib/shares/remind-sms.ts`).
 * CAMPAIGN_GENERIC تنها purpose بدون سابقهٔ کد/env ثابتی است — NAME این‌جا برای شخصی‌سازی متن
 * آزاد کمپین پیشنهاد شده (کارت ۰۶/۰۷ آن را مصرف می‌کنند)، نه یک قرارداد از قبل موجود.
 */
export const smsPurposeVariables: Record<string, { name: string; description: string }[]> = {
  LOGIN_OTP: [{ name: 'CODE', description: 'کد یکبارمصرف' }],
  REGISTRATION_APPROVED: [
    { name: 'NAME', description: 'نام و نام‌خانوادگی متقاضی' },
    { name: 'TENANT', description: 'نام سازمان' },
  ],
  REGISTRATION_REJECTED: [
    { name: 'NAME', description: 'نام و نام‌خانوادگی متقاضی' },
    { name: 'TENANT', description: 'نام سازمان' },
  ],
  SHARE_PAID: [
    { name: 'NAME', description: 'نام و نام‌خانوادگی خریدار' },
    { name: 'AMOUNT', description: 'مبلغ پرداختی (ریال)' },
    { name: 'QUANTITY', description: 'تعداد سهم خریداری‌شده' },
  ],
  SHARE_APPROVED: [
    { name: 'NAME', description: 'نام و نام‌خانوادگی خریدار' },
    { name: 'QUANTITY', description: 'تعداد سهم این خرید' },
    { name: 'TOTAL', description: 'مجموع سهام پس از این خرید' },
    { name: 'MEMBERSHIP', description: 'شماره عضویت' },
  ],
  SHAREHOLDER_REMINDER: [],
  CAMPAIGN_GENERIC: [{ name: 'NAME', description: 'نام و نام‌خانوادگی گیرنده (شخصی‌سازی پیام)' }],
}

/**
 * نگاشت purpose → متغیر محیطی قدیمی قالب (ترتیب حل شناسهٔ قالب، DESIGN_SUMMARY.md §۳) — همان env
 * varهایی که امروز هر فایل ارسال‌کننده مستقیم می‌خواند، این‌جا یک‌جا جمع شده‌اند تا
 * `lib/sms/resolve.ts`'s `resolveTemplateId` بتواند روی آن‌ها fallback کند. CAMPAIGN_GENERIC
 * سابقهٔ env ندارد.
 */
export const SMS_PURPOSE_ENV_TEMPLATE_KEYS: Record<string, string | undefined> = {
  LOGIN_OTP: 'ETEBAR_SMS_TEMPLATE_ID',
  REGISTRATION_APPROVED: 'ETEBAR_SMS_REGISTRATION_APPROVED_TEMPLATE_ID',
  REGISTRATION_REJECTED: 'ETEBAR_SMS_REGISTRATION_REJECTED_TEMPLATE_ID',
  SHARE_PAID: 'ETEBAR_SMS_SHARE_PAID_TEMPLATE_ID',
  SHARE_APPROVED: 'ETEBAR_SMS_SHARE_APPROVED_TEMPLATE_ID',
  SHAREHOLDER_REMINDER: 'ETEBAR_SMS_SHAREHOLDER_REMINDER_TEMPLATE_ID',
  CAMPAIGN_GENERIC: undefined,
}
