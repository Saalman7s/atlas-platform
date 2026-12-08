import { z } from 'zod'

export const createKhademSchema = z.object({
  firstName: z.string().trim().min(2, 'نام باید حداقل ۲ کاراکتر باشد').max(50),
  lastName: z.string().trim().min(2, 'نام‌خانوادگی باید حداقل ۲ کاراکتر باشد').max(50),
  gender: z.enum(['MALE', 'FEMALE']),
  mobile: z
    .string()
    .trim()
    .optional()
    .or(z.literal(''))
    .refine((v) => !v || /^09\d{9}$/.test(v), 'شماره موبایل نامعتبر است (09xxxxxxxxx)'),
  khademDepartmentId: z.string().min(1, 'انتخاب بخش الزامی است'),
  isMinor: z.boolean(),
})

export type CreateKhademValues = z.infer<typeof createKhademSchema>

export const updateKhademSchema = createKhademSchema

export type UpdateKhademValues = z.infer<typeof updateKhademSchema>
