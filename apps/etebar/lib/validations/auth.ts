import { z } from "zod"
import { isValidNationalCode as validateNationalCode } from '@atlas/kyc/utils'

export { validateNationalCode }

export const loginSchema = z.object({
  identifier: z.string().min(1, "ایمیل یا شماره موبایل الزامی است"),
  password: z.string().min(1, "رمز عبور الزامی است"),
})

export const registerSchema = z
  .object({
    name: z.string().min(2, "نام باید حداقل ۲ کاراکتر باشد"),
    email: z.string().email("ایمیل معتبر نیست"),
    mobile: z
      .string()
      .regex(/^09\d{9}$/, "شماره موبایل باید با ۰۹ شروع شود و ۱۱ رقم باشد")
      .min(1, "شماره موبایل الزامی است"),
    nationalCode: z
      .string()
      .regex(/^\d{10}$/, 'کد ملی باید ۱۰ رقم عددی باشد')
      .refine(validateNationalCode, 'کد ملی نامعتبر است'),
    personnelCode: z.string().max(20, 'کد پرسنلی حداکثر ۲۰ کاراکتر').optional().or(z.literal('')),
    employmentType: z.enum(['PERMANENT', 'CONTRACT', 'THIRD_PARTY']),
    password: z
      .string()
      .min(8, "رمز عبور باید حداقل ۸ کاراکتر باشد")
      .regex(/[A-Z]/, "رمز عبور باید شامل حداقل یک حرف بزرگ باشد")
      .regex(/[a-z]/, "رمز عبور باید شامل حداقل یک حرف کوچک باشد")
      .regex(/[0-9]/, "رمز عبور باید شامل حداقل یک عدد باشد"),
    confirmPassword: z.string(),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "رمز عبور و تکرار آن یکسان نیستند",
    path: ["confirmPassword"],
  })
  .refine(
    (data) => {
      // برای رسمی و قراردادی، کد پرسنلی الزامی است
      if (data.employmentType === 'PERMANENT' || data.employmentType === 'CONTRACT') {
        return data.personnelCode && data.personnelCode !== ''
      }
      return true
    },
    {
      message: 'کد پرسنلی برای کارکنان رسمی و قراردادی الزامی است',
      path: ['personnelCode'],
    }
  )

export type LoginInput = z.infer<typeof loginSchema>
export type RegisterInput = z.infer<typeof registerSchema>
