import { z } from 'zod'
import { VenueType } from '@prisma/mizban-client'

export const createTenantSchema = z.object({
  name: z.string().trim().min(2, 'نام مجموعه باید حداقل ۲ کاراکتر باشد').max(150),
  venueType: z.enum(VenueType),
  city: z.string().trim().max(100).optional().or(z.literal('')),
  adminFullName: z.string().trim().min(2, 'نام باید حداقل ۲ کاراکتر باشد').max(150),
  adminUsername: z.string().trim().min(3, 'نام کاربری باید حداقل ۳ کاراکتر باشد').max(50)
    .regex(/^[a-zA-Z0-9_.]+$/, 'نام کاربری فقط می‌تواند شامل حروف انگلیسی، عدد، نقطه و آندرلاین باشد'),
  adminPassword: z.string().min(6, 'رمز عبور باید حداقل ۶ کاراکتر باشد'),
})

export type CreateTenantValues = z.infer<typeof createTenantSchema>

export const updateTenantStatusSchema = z.object({
  active: z.boolean(),
})

export type UpdateTenantStatusValues = z.infer<typeof updateTenantStatusSchema>
