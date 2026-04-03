import { z } from 'zod'

export const changePasswordSchema = z.object({
  currentPassword: z.string().min(1, 'رمز عبور فعلی الزامی است'),
  newPassword: z.string()
    .min(8, 'رمز عبور جدید باید حداقل ۸ کاراکتر باشد')
    .regex(/[A-Z]/, 'رمز عبور باید شامل حرف بزرگ باشد')
    .regex(/[a-z]/, 'رمز عبور باید شامل حرف کوچک باشد')
    .regex(/[0-9]/, 'رمز عبور باید شامل عدد باشد'),
  confirmPassword: z.string().min(1, 'تکرار رمز عبور الزامی است'),
}).refine((data) => data.newPassword === data.confirmPassword, {
  message: 'رمز عبور جدید و تکرار آن یکسان نیستند',
  path: ['confirmPassword'],
})

export type ChangePasswordValues = z.infer<typeof changePasswordSchema>
