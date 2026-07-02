import { z } from 'zod'
import { isValidNationalCode } from '@/lib/national-code'

export const nationalCodeSchema = z
  .string()
  .regex(/^\d{10}$/, 'کد ملی باید ۱۰ رقم عددی باشد')
  .refine(isValidNationalCode, 'کد ملی نامعتبر است')

export const lookupSchema = z.object({
  nationalCode: nationalCodeSchema,
})

export type LookupValues = z.infer<typeof lookupSchema>

export const createGroupSchema = z.object({
  nationalCode: nationalCodeSchema,
  firstName: z.string().trim().min(2, 'نام باید حداقل ۲ کاراکتر باشد').max(50),
  lastName: z.string().trim().min(2, 'نام‌خانوادگی باید حداقل ۲ کاراکتر باشد').max(50),
  gender: z.enum(['MALE', 'FEMALE']),
  ageGroup: z.enum(['UNDER_10', 'OVER_10']),
  mobile: z.string().regex(/^09\d{9}$/, 'شماره موبایل نامعتبر است (09xxxxxxxxx)'),
  province: z.string().trim().max(100).optional().or(z.literal('')),
  city: z.string().trim().max(100).optional().or(z.literal('')),
  address: z.string().trim().max(300).optional().or(z.literal('')),
  idDocType: z.enum(['NATIONAL_CARD', 'BIRTH_CERT', 'DRIVER_LICENSE', 'VEHICLE_CARD', 'OTHER']),
})

export type CreateGroupValues = z.infer<typeof createGroupSchema>
