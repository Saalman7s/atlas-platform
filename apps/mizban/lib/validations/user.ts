import { z } from 'zod'
import { Role } from '@prisma/mizban-client'

const assignableRoles = [Role.ADMIN, Role.RECEPTION, Role.GATE, Role.DEPOSIT] as const

export const createUserSchema = z.object({
  fullName: z.string().trim().min(2, 'نام باید حداقل ۲ کاراکتر باشد').max(150),
  username: z.string().trim().min(3, 'نام کاربری باید حداقل ۳ کاراکتر باشد').max(50)
    .regex(/^[a-zA-Z0-9_.]+$/, 'نام کاربری فقط می‌تواند شامل حروف انگلیسی، عدد، نقطه و آندرلاین باشد'),
  password: z.string().min(6, 'رمز عبور باید حداقل ۶ کاراکتر باشد'),
  role: z.enum(assignableRoles),
})

export type CreateUserValues = z.infer<typeof createUserSchema>

export const updateUserStatusSchema = z.object({
  active: z.boolean(),
})

export type UpdateUserStatusValues = z.infer<typeof updateUserStatusSchema>
