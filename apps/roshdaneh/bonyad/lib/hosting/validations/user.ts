import { z } from 'zod'
import { MizbanRole as Role, HostingModule as Module } from '@prisma/bonyad-roshd-client'

const assignableRoles = [Role.ADMIN, Role.OPERATOR] as const
const assignableModules = [Module.RECEPTION, Module.GATE, Module.DEPOSIT] as const
const isEmailOrIranMobile = (value: string) => {
  if (value.includes('@')) return z.string().email().safeParse(value).success
  const digits = value.replace(/[۰-۹]/g, (digit) => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(digit)))
    .replace(/[٠-٩]/g, (digit) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(digit)))
    .replace(/[\s()-]/g, '').replace(/^\+98/, '0').replace(/^0098/, '0')
  return /^09\d{9}$/.test(digits)
}

export const createUserSchema = z.object({
  fullName: z.string().trim().min(2, 'نام باید حداقل ۲ کاراکتر باشد').max(150),
  username: z.string().trim().min(3, 'شمارهٔ موبایل یا ایمیل معتبر وارد کنید').max(254)
    .refine(isEmailOrIranMobile, 'شمارهٔ موبایل یا ایمیل معتبر وارد کنید'),
  password: z.string().optional(),
  role: z.enum(assignableRoles),
  modules: z.array(z.enum(assignableModules)),
}).refine((data) => data.role !== Role.OPERATOR || data.modules.length > 0, {
  message: 'برای اپراتور باید حداقل یک ماژول انتخاب شود',
  path: ['modules'],
})

export type CreateUserValues = z.infer<typeof createUserSchema>

export const updateUserSchema = z.object({
  role: z.enum(assignableRoles),
  modules: z.array(z.enum(assignableModules)),
}).refine((data) => data.role !== Role.OPERATOR || data.modules.length > 0, {
  message: 'برای اپراتور باید حداقل یک ماژول انتخاب شود',
  path: ['modules'],
})

export type UpdateUserValues = z.infer<typeof updateUserSchema>

export const updateUserStatusSchema = z.object({
  active: z.boolean(),
})

export type UpdateUserStatusValues = z.infer<typeof updateUserStatusSchema>

export const updateUserNameSchema = z.object({
  fullName: z.string().trim().min(2, 'نام باید حداقل ۲ کاراکتر باشد').max(150),
})

export type UpdateUserNameValues = z.infer<typeof updateUserNameSchema>

export const updateUserPasswordSchema = z.object({
  password: z.string().min(6, 'رمز عبور باید حداقل ۶ کاراکتر باشد'),
})

export type UpdateUserPasswordValues = z.infer<typeof updateUserPasswordSchema>
