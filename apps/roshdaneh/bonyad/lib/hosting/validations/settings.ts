import { z } from 'zod'
import { VenueType } from '@prisma/bonyad-roshd-client'

const hhmmSchema = z.string().regex(/^\d{2}:\d{2}$/, 'قالب زمان باید HH:mm باشد')

export const updateSettingsSchema = z.object({
  venueName: z.string().trim().min(2, 'نام مجموعه باید حداقل ۲ کاراکتر باشد').max(150),
  venueType: z.enum(VenueType),
  logoUrl: z.string().trim().url('آدرس لوگو نامعتبر است').optional().or(z.literal('')),
  defaultCardStart: z.number().int().min(1, 'شماره شروع کارت باید حداقل ۱ باشد'),
  defaultCardCount: z.number().int().min(1, 'تعداد کارت باید حداقل ۱ باشد'),
  defaultKhademCardStart: z.number().int().min(1, 'شماره شروع کارت خادم باید حداقل ۱ باشد'),
  defaultKhademCardCount: z.number().int().min(1, 'تعداد کارت خادم باید حداقل ۱ باشد'),
  // ظرفیت مکان به تفکیک جنسیت؛ خالی/null = بدون سقف
  maleCapacity: z.number().int().min(1, 'ظرفیت آقایان باید حداقل ۱ باشد').nullable().optional(),
  femaleCapacity: z.number().int().min(1, 'ظرفیت خانم‌ها باید حداقل ۱ باشد').nullable().optional(),
  requireMobile: z.boolean(),
  enableDeposits: z.boolean(),
  enableCharity: z.boolean(),
  enableCameraScan: z.boolean(),
  defaultBreakfastStart: hhmmSchema,
  defaultBreakfastEnd: hhmmSchema,
  defaultLunchStart: hhmmSchema,
  defaultLunchEnd: hhmmSchema,
  defaultDinnerStart: hhmmSchema,
  defaultDinnerEnd: hhmmSchema,
})

export type UpdateSettingsValues = z.infer<typeof updateSettingsSchema>
