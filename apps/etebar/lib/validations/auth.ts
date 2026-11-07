import { z } from "zod"
import { isValidNationalCode as validateNationalCode } from '@atlas/kyc/utils'

export { validateNationalCode }

export const loginSchema = z.object({
  identifier: z.string().min(1, "ایمیل یا شماره موبایل الزامی است"),
  password: z.string().min(1, "رمز عبور الزامی است"),
})

export type LoginInput = z.infer<typeof loginSchema>
