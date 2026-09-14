import { z } from 'zod'
import { validateNationalCode } from './auth'

const mobileField = z.string().regex(/^09\d{9}$/, 'شماره موبایل باید با ۰۹ شروع شود و ۱۱ رقم باشد')

const nameField = z.string().min(1, 'نام و نام‌خانوادگی الزامی است').max(80)

const nationalCodeField = z
  .string()
  .regex(/^\d{10}$/, 'کد ملی باید ۱۰ رقم عددی باشد')
  .refine(validateNationalCode, 'کد ملی نامعتبر است')

/** جلالی `YYYY/MM/DD` با ارقام لاتین یا فارسی — `toJalaliBirthDate` نرمال‌سازی می‌کند */
const birthDateField = z.string().regex(/^[\d۰-۹]{4}\/[\d۰-۹]{1,2}\/[\d۰-۹]{1,2}$/, 'تاریخ تولد نامعتبر است')

const consentField = z.literal(true, { message: 'رضایت به استعلام هویتی الزامی است' })

/**
 * دو حالت احراز هویت پرسنل:
 * - CODE: پرسنل رسمی/قراردادی — همیشه کد پرسنلی دارند → کد پرسنلی + نام + موبایل
 * - NATIONAL: پرسنل ارکان ثالث — معمولاً کد پرسنلی داخلی ندارند → کد ملی + نام + موبایل
 *
 * نام و نام‌خانوادگی به‌جای mobile به‌عنوان تاییدیه‌ی هویت استفاده می‌شود، چون بسیاری از
 * رکوردهای Personnel موقع ایمپورت فقط کد پرسنلی/کد ملی داشته‌اند (بدون موبایل) — شماره‌
 * موبایل وارد‌شده در همین فرآیند به رکورد متصل می‌شود، نه اینکه از قبل باید برابر باشد.
 *
 * `nationalCode`/`birthDate`/`consent` برای احراز هویت زحل (IDENTITY_VERIFICATION.md §۷.۳) —
 * در حالت `CODE` هم کد ملی اجباری شد (قبلاً گرفته نمی‌شد).
 */
export const personnelVerifySchema = z.discriminatedUnion('mode', [
  z.object({
    mode: z.literal('CODE'),
    personnelCode: z.string().min(1, 'کد پرسنلی الزامی است').max(20),
    nationalCode: nationalCodeField,
    firstName: nameField,
    lastName: nameField,
    mobile: mobileField,
    birthDate: birthDateField,
    consent: consentField,
  }),
  z.object({
    mode: z.literal('NATIONAL'),
    nationalCode: nationalCodeField,
    firstName: nameField,
    lastName: nameField,
    mobile: mobileField,
    birthDate: birthDateField,
    consent: consentField,
  }),
])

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

/**
 * ثبت‌نام پرسنل بازنشسته — این افراد در لیست Personnel imported نیستند،
 * پس به‌جای تطبیق (verify)، خودشون اطلاعات پایه رو وارد می‌کنن. کد پرسنلی
 * اختیاریه (خیلی از بازنشسته‌ها ندارن)، رمز عبور هم اختیاریه (OTP همیشه
 * به‌عنوان روش ورود در دسترسه).
 */
export const retiredPersonnelCreateSchema = z.object({
  firstName: z.string().min(1, 'نام الزامی است').max(50),
  lastName: z.string().min(1, 'نام خانوادگی الزامی است').max(50),
  nationalCode: nationalCodeField,
  personnelCode: z.string().max(20).optional().or(z.literal('')),
  mobile: mobileField,
  birthDate: birthDateField,
  consent: consentField,
})

export const retiredPersonnelRegisterSchema = z.object({
  personnelId: z.string().min(1),
  mobile: mobileField,
  otpCode: z.string().regex(/^\d{6}$/, 'کد تایید باید ۶ رقم باشد'),
  password: z.string().min(6, 'رمز عبور باید حداقل ۶ کاراکتر باشد').optional().or(z.literal('')),
  birthDate: birthDateField,
})

export const loginOtpSendSchema = z.object({
  phone: z.string().regex(/^09\d{9}$/, 'شماره موبایل نامعتبر است'),
})

export const loginOtpVerifySchema = z.object({
  phone: z.string().regex(/^09\d{9}$/, 'شماره موبایل نامعتبر است'),
  otpCode: z.string().regex(/^\d{6}$/, 'کد تایید باید ۶ رقم باشد'),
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
