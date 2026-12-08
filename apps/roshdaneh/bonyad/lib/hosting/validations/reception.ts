import { z } from 'zod'
import { isValidNationalCode } from '@/bonyad/lib/hosting/national-code'
import { addVehicleSchema } from '@/bonyad/lib/hosting/validations/vehicle'
import { mealSlotOrder } from '@/bonyad/lib/hosting/constants/meal'

export const nationalCodeSchema = z
  .string()
  .regex(/^\d{10}$/, 'کد ملی باید ۱۰ رقم عددی باشد')
  .refine(isValidNationalCode, 'کد ملی نامعتبر است')

export const lookupSchema = z.object({
  nationalCode: nationalCodeSchema,
})

export type LookupValues = z.infer<typeof lookupSchema>

export const mealSlotSchema = z.enum(['BEFORE_BREAKFAST', 'AFTER_BREAKFAST', 'AFTER_LUNCH', 'AFTER_DINNER'], {
  error: 'انتخاب موقعیت الزامی است',
})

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
  entryDate: z.string().optional(),
  entrySlot: mealSlotSchema.optional(),
  exitDate: z.string().optional(),
  exitSlot: mealSlotSchema.optional(),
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
 * برای فرم ثبت‌نام آنلاین (عمومی)، برخلاف افزودن عضو دستی در پذیرش، کد ملی عضو الزامی است.
 */
export const registerMemberSchema = addMemberFormSchema.extend({
  nationalCode: nationalCodeSchema,
})

export type RegisterMemberValues = z.infer<typeof registerMemberSchema>

const photoDataUrlSchema = z
  .string({ error: 'عکس سرپرست الزامی است' })
  .regex(/^data:image\/jpe?g;base64,/, 'فرمت عکس نامعتبر است')

/** بازه‌ی خروج نباید زودتر از بازه‌ی ورود باشد (روز یکسان: با ترتیب اسلات‌های داخل روز مقایسه می‌شود). */
function validateEntryExitOrder(
  data: { entryDate: string; entrySlot: string; exitDate: string; exitSlot: string },
  ctx: z.RefinementCtx
) {
  const entry = new Date(data.entryDate).getTime()
  const exit = new Date(data.exitDate).getTime()
  const valid = exit > entry || (exit === entry && mealSlotOrder[data.exitSlot] >= mealSlotOrder[data.entrySlot])
  if (!valid) {
    ctx.addIssue({ code: 'custom', message: 'بازه‌ی خروج نمی‌تواند قبل از بازه‌ی ورود باشد', path: ['exitDate'] })
  }
}

/**
 * فرم ثبت‌نام آنلاین (عمومی): سرپرست + آرایه‌ی اعضای گروه + آرایه‌ی خودروها + بازه‌ی ورود/خروج.
 * سرپرست نمی‌تواند زیر ۱۰ سال باشد؛ کد ملی اعضا، عکس سرپرست، و بازه‌ی ورود/خروج الزامی است.
 */
const registerGroupBaseSchema = createGroupSchema.extend({
  ageGroup: z.literal('OVER_10'),
  photoDataUrl: photoDataUrlSchema,
  entryDate: z.string().min(1, 'تاریخ ورود الزامی است'),
  entrySlot: mealSlotSchema,
  exitDate: z.string().min(1, 'تاریخ خروج الزامی است'),
  exitSlot: mealSlotSchema,
  members: z.array(registerMemberSchema),
  vehicles: z.array(addVehicleSchema).default([]),
  ref: z.string().optional(),
})

export const registerGroupSchema = registerGroupBaseSchema.superRefine(validateEntryExitOrder)

export type RegisterGroupValues = z.infer<typeof registerGroupBaseSchema>

/**
 * برای ویرایش یک ثبت‌نام قبلی (هنوز پذیرش‌نشده): عکس اختیاری است، فقط در صورت ارسال جایگزین می‌شود.
 */
export const registerGroupUpdateSchema = registerGroupBaseSchema
  .extend({ photoDataUrl: photoDataUrlSchema.optional() })
  .superRefine(validateEntryExitOrder)

export type RegisterGroupUpdateValues = z.infer<typeof registerGroupUpdateSchema>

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

/**
 * بازه‌ی ورود/خروجِ اعلامی گروه — قابل‌ویرایش از صفحه‌ی مدیریتِ گروه (مستقل از پذیرش/خروج واقعی
 * که در گیت/پذیرش ثبت می‌شود؛ این فقط برای برنامه‌ریزی وعده‌های غذایی و آمار حضور اعلامی است).
 * هر ۴ فیلد با هم یا خالی یا پر می‌شوند.
 */
export const groupScheduleBaseSchema = z.object({
  entryDate: z.string().min(1, 'تاریخ ورود الزامی است'),
  entrySlot: mealSlotSchema,
  exitDate: z.string().min(1, 'تاریخ خروج الزامی است'),
  exitSlot: mealSlotSchema,
})

export const groupScheduleSchema = groupScheduleBaseSchema.superRefine(validateEntryExitOrder)

export type GroupScheduleValues = z.infer<typeof groupScheduleBaseSchema>
