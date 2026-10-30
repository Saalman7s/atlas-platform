import { z } from 'zod'
import { validateNationalCode } from './auth'

const mobileField = z.string().regex(/^09\d{9}$/, 'شماره موبایل باید با ۰۹ شروع شود و ۱۱ رقم باشد')

const nationalCodeField = z
  .string()
  .regex(/^\d{10}$/, 'کد ملی باید ۱۰ رقم عددی باشد')
  .refine(validateNationalCode, 'کد ملی نامعتبر است')

/** جلالی `YYYY/MM/DD` با ارقام لاتین یا فارسی — `toJalaliBirthDate` نرمال‌سازی می‌کند */
const birthDateField = z.string().regex(/^[\d۰-۹]{4}\/[\d۰-۹]{1,2}\/[\d۰-۹]{1,2}$/, 'تاریخ تولد نامعتبر است')

const consentField = z.literal(true, { message: 'رضایت به استعلام هویتی الزامی است' })

/**
 * فرم ثبت‌نام یکپارچه (registration-v2، PACK.md تصمیم‌های ۱/۲): یک فرم برای همه — شاغل و
 * بازنشسته در فهرست. جستجوی پرسنل فقط با کد ملی در `Personnel` انجام می‌شود (نه کد پرسنلی،
 * نه نوع استخدام) — نام/نام‌خانوادگی از ثبت احوال می‌آید، پرسیده نمی‌شود.
 *
 * `nationalCode`/`birthDate`/`consent` برای احراز هویت زحل (IDENTITY_VERIFICATION.md §۷.۳) —
 * احراز همیشه `enforce` است (تصمیم ۵).
 */
export const personnelVerifySchema = z.object({
  nationalCode: nationalCodeField,
  birthDate: birthDateField,
  mobile: mobileField,
  consent: consentField,
})

export const personnelSendOtpSchema = z.object({
  personnelId: z.string().min(1),
  mobile: z.string().regex(/^09\d{9}$/, 'شماره موبایل نامعتبر است'),
  nationalCode: nationalCodeField,
  birthDate: birthDateField,
})

export const personnelRegisterSchema = z
  .object({
    personnelId: z.string().min(1),
    mobile: z.string().regex(/^09\d{9}$/, 'شماره موبایل نامعتبر است'),
    otpCode: z.string().regex(/^\d{6}$/, 'کد تایید باید ۶ رقم باشد'),
    password: z.string().min(6, 'رمز عبور باید حداقل ۶ کاراکتر باشد'),
    nationalCode: nationalCodeField,
    birthDate: birthDateField,
  })

export const identifyPhoneSchema = z.object({
  phone: mobileField,
})

export const forgotPasswordSendOtpSchema = z.object({
  phone: mobileField,
})

export const forgotPasswordVerifyOtpSchema = z.object({
  phone: mobileField,
  otpCode: z.string().regex(/^\d{6}$/, 'کد تایید باید ۶ رقم باشد'),
})

export const forgotPasswordResetSchema = z.object({
  phone: mobileField,
  resetToken: z.string().min(1, 'توکن تایید نامعتبر است'),
  password: z
    .string()
    .min(8, 'رمز عبور باید حداقل ۸ کاراکتر باشد')
    .regex(/[A-Z]/, 'رمز عبور باید شامل حداقل یک حرف بزرگ باشد')
    .regex(/[a-z]/, 'رمز عبور باید شامل حداقل یک حرف کوچک باشد')
    .regex(/[0-9]/, 'رمز عبور باید شامل حداقل یک عدد باشد'),
})

/** POST /api/personnel/me/identity/verify — IDENTITY_VERIFICATION.md §۷.۵ */
export const identitySelfVerifySchema = z.object({
  nationalCode: nationalCodeField,
  birthDate: birthDateField,
  mobile: mobileField,
  consent: consentField,
})

/** POST /api/personnel/me/mobile-change/start — §۷.۶ */
export const mobileChangeStartSchema = z.object({
  newMobile: mobileField,
  consent: consentField,
})

/** POST /api/personnel/me/mobile-change/confirm — §۷.۶ */
export const mobileChangeConfirmSchema = z.object({
  newMobile: mobileField,
  otpCode: z.string().regex(/^\d{6}$/, 'کد تایید باید ۶ رقم باشد'),
})

export type PersonnelVerifyInput = z.infer<typeof personnelVerifySchema>
export type PersonnelSendOtpInput = z.infer<typeof personnelSendOtpSchema>
export type PersonnelRegisterInput = z.infer<typeof personnelRegisterSchema>
