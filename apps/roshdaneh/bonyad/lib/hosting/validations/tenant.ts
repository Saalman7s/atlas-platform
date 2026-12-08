import { z } from 'zod'
import { VenueType } from '@prisma/bonyad-roshd-client'

const isEmailOrIranMobile = (value: string) => {
  if (value.includes('@')) return z.string().email().safeParse(value).success
  const digits = value.replace(/[۰-۹]/g, (digit) => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(digit)))
    .replace(/[٠-٩]/g, (digit) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(digit)))
    .replace(/[\s()-]/g, '').replace(/^\+98/, '0').replace(/^0098/, '0')
  return /^09\d{9}$/.test(digits)
}

export const createTenantSchema = z.object({
  name: z.string().trim().min(2, 'نام مجموعه باید حداقل ۲ کاراکتر باشد').max(150),
  venueType: z.enum(VenueType),
  city: z.string().trim().max(100).optional().or(z.literal('')),
  adminFullName: z.string().trim().min(2, 'نام باید حداقل ۲ کاراکتر باشد').max(150),
  adminUsername: z.string().trim().min(3, 'شمارهٔ موبایل یا ایمیل معتبر وارد کنید').max(254)
    .refine(isEmailOrIranMobile, 'شمارهٔ موبایل یا ایمیل معتبر وارد کنید'),
  adminPassword: z.string().min(8, 'رمز عبور باید حداقل ۸ کاراکتر باشد'),
})

export type CreateTenantValues = z.infer<typeof createTenantSchema>

export const updateTenantStatusSchema = z.object({
  active: z.boolean(),
})

export type UpdateTenantStatusValues = z.infer<typeof updateTenantStatusSchema>
