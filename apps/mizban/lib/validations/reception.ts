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

export const addMemberSchema = z.object({
  groupId: z.string().min(1),
  firstName: z.string().trim().min(2, 'نام باید حداقل ۲ کاراکتر باشد').max(50),
  lastName: z.string().trim().min(2, 'نام‌خانوادگی باید حداقل ۲ کاراکتر باشد').max(50),
  gender: z.enum(['MALE', 'FEMALE']),
  ageGroup: z.enum(['UNDER_10', 'OVER_10']),
  relationToSupervisor: z.string().trim().max(50).optional().or(z.literal('')),
  mobile: z
    .string()
    .trim()
    .optional()
    .or(z.literal(''))
    .refine((v) => !v || /^09\d{9}$/.test(v), 'شماره موبایل نامعتبر است (09xxxxxxxxx)'),
  nationalCode: z
    .string()
    .trim()
    .optional()
    .or(z.literal(''))
    .refine((v) => !v || (/^\d{10}$/.test(v) && isValidNationalCode(v)), 'کد ملی نامعتبر است'),
})

export type AddMemberValues = z.infer<typeof addMemberSchema>

export const addMemberFormSchema = addMemberSchema.omit({ groupId: true })

export type AddMemberFormValues = z.infer<typeof addMemberFormSchema>

/**
 * فرم ثبت‌نام آنلاین (عمومی): سرپرست + آرایه‌ی اعضای گروه، بدون بخش خودرو (MVP).
 */
export const registerGroupSchema = createGroupSchema.extend({
  members: z.array(addMemberFormSchema),
  ref: z.string().optional(),
})

export type RegisterGroupValues = z.infer<typeof registerGroupSchema>

export const registerLookupSchema = z.object({
  nationalCode: nationalCodeSchema,
  ref: z.string().optional(),
})

export type RegisterLookupValues = z.infer<typeof registerLookupSchema>

/**
 * ویرایش یک میهمان (سرپرست یا عضو). فیلدهای الزامی سرپرست (کد ملی/موبایل) این‌جا اختیاری‌اند
 * چون همین اسکیما برای اعضا هم استفاده می‌شود؛ الزام واقعی سرپرست در سرویس/API کنترل می‌شود.
 */
export const updatePersonSchema = z.object({
  firstName: z.string().trim().min(2, 'نام باید حداقل ۲ کاراکتر باشد').max(50),
  lastName: z.string().trim().min(2, 'نام‌خانوادگی باید حداقل ۲ کاراکتر باشد').max(50),
  gender: z.enum(['MALE', 'FEMALE']),
  ageGroup: z.enum(['UNDER_10', 'OVER_10']),
  relationToSupervisor: z.string().trim().max(50).optional().or(z.literal('')),
  nationalCode: z
    .string()
    .trim()
    .optional()
    .or(z.literal(''))
    .refine((v) => !v || (/^\d{10}$/.test(v) && isValidNationalCode(v)), 'کد ملی نامعتبر است'),
  mobile: z
    .string()
    .trim()
    .optional()
    .or(z.literal(''))
    .refine((v) => !v || /^09\d{9}$/.test(v), 'شماره موبایل نامعتبر است (09xxxxxxxxx)'),
  province: z.string().trim().max(100).optional().or(z.literal('')),
  city: z.string().trim().max(100).optional().or(z.literal('')),
  address: z.string().trim().max(300).optional().or(z.literal('')),
  idDocType: z.enum(['NATIONAL_CARD', 'BIRTH_CERT', 'DRIVER_LICENSE', 'VEHICLE_CARD', 'OTHER']),
})

export type UpdatePersonValues = z.infer<typeof updatePersonSchema>
