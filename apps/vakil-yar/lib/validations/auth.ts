// Source: apps/etebar/lib/validations/personnel-auth.ts (زیرمجموعه‌ی لازم برای این اپ)
import { z } from 'zod'

const mobileField = z.string().regex(/^09\d{9}$/, 'شماره موبایل باید با ۰۹ شروع شود و ۱۱ رقم باشد')
const otpCodeField = z.string().regex(/^\d{6}$/, 'کد تایید باید ۶ رقم باشد')
const passwordField = z
  .string()
  .min(8, 'رمز عبور باید حداقل ۸ کاراکتر باشد')
  .regex(/[A-Z]/, 'رمز عبور باید شامل حداقل یک حرف بزرگ باشد')
  .regex(/[a-z]/, 'رمز عبور باید شامل حداقل یک حرف کوچک باشد')
  .regex(/[0-9]/, 'رمز عبور باید شامل حداقل یک عدد باشد')

export const identifyMobileSchema = z.object({ mobile: mobileField })

export const loginOtpSendSchema = z.object({ mobile: mobileField })

export const forgotPasswordSendOtpSchema = z.object({ mobile: mobileField })

export const forgotPasswordVerifyOtpSchema = z.object({
  mobile: mobileField,
  otpCode: otpCodeField,
})

export const forgotPasswordResetSchema = z.object({
  mobile: mobileField,
  resetToken: z.string().min(1, 'توکن تایید نامعتبر است'),
  password: passwordField,
})
