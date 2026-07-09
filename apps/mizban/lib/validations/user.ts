import { z } from 'zod'
import { Role, Module } from '@prisma/mizban-client'

const assignableRoles = [Role.ADMIN, Role.OPERATOR] as const
const assignableModules = [Module.RECEPTION, Module.GATE, Module.DEPOSIT] as const

export const createUserSchema = z.object({
  fullName: z.string().trim().min(2, 'نام باید حداقل ۲ کاراکتر باشد').max(150),
  username: z.string().trim().min(3, 'نام کاربری باید حداقل ۳ کاراکتر باشد').max(50)
    .regex(/^[a-zA-Z0-9_.]+$/, 'نام کاربری فقط می‌تواند شامل حروف انگلیسی، عدد، نقطه و آندرلاین باشد'),
  password: z.string().min(6, 'رمز عبور باید حداقل ۶ کاراکتر باشد'),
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
