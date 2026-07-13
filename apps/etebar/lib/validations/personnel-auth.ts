import { z } from 'zod'
import { validateNationalCode } from './auth'

const mobileField = z.string().regex(/^09\d{9}$/, 'شماره موبایل باید با ۰۹ شروع شود و ۱۱ رقم باشد')

/**
 * دو حالت احراز هویت پرسنل:
 * - CODE: پرسنل رسمی/قراردادی — همیشه کد پرسنلی دارند → کد پرسنلی + موبایل
 * - NATIONAL: پرسنل ارکان ثالث — معمولاً کد پرسنلی داخلی ندارند → کد ملی + موبایل
 */
export const personnelVerifySchema = z.discriminatedUnion('mode', [
  z.object({
    mode: z.literal('CODE'),
    personnelCode: z.string().min(1, 'کد پرسنلی الزامی است').max(20),
    mobile: mobileField,
  }),
  z.object({
    mode: z.literal('NATIONAL'),
    nationalCode: z.string().regex(/^\d{10}$/, 'کد ملی باید ۱۰ رقم عددی باشد').refine(validateNationalCode, 'کد ملی نامعتبر است'),
    mobile: mobileField,
  }),
])

export const personnelSendOtpSchema = z.object({
  personnelId: z.string().min(1),
  mobile: z.string().regex(/^09\d{9}$/, 'شماره موبایل نامعتبر است'),
})

export const personnelRegisterSchema = z
  .object({
    personnelId: z.string().min(1),
    mobile: z.string().regex(/^09\d{9}$/, 'شماره موبایل نامعتبر است'),
    otpCode: z.string().regex(/^\d{6}$/, 'کد تایید باید ۶ رقم باشد'),
    password: z.string().min(6, 'رمز عبور باید حداقل ۶ کاراکتر باشد'),
  })

export const identifyPhoneSchema = z.object({
  phone: mobileField,
})

export const loginOtpSendSchema = z.object({
  phone: z.string().regex(/^09\d{9}$/, 'شماره موبایل نامعتبر است'),
})

export const loginOtpVerifySchema = z.object({
  phone: z.string().regex(/^09\d{9}$/, 'شماره موبایل نامعتبر است'),
  otpCode: z.string().regex(/^\d{6}$/, 'کد تایید باید ۶ رقم باشد'),
})

export type PersonnelVerifyInput = z.infer<typeof personnelVerifySchema>
export type PersonnelSendOtpInput = z.infer<typeof personnelSendOtpSchema>
export type PersonnelRegisterInput = z.infer<typeof personnelRegisterSchema>
