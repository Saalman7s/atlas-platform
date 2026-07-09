import { z } from 'zod'
import { VenueType } from '@prisma/mizban-client'

export const updateSettingsSchema = z.object({
  venueName: z.string().trim().min(2, 'نام مجموعه باید حداقل ۲ کاراکتر باشد').max(150),
  venueType: z.enum(VenueType),
  logoUrl: z.string().trim().url('آدرس لوگو نامعتبر است').optional().or(z.literal('')),
  defaultCardStart: z.number().int().min(1, 'شماره شروع کارت باید حداقل ۱ باشد'),
  defaultCardCount: z.number().int().min(1, 'تعداد کارت باید حداقل ۱ باشد'),
  requireMobile: z.boolean(),
  enableDeposits: z.boolean(),
  enableCharity: z.boolean(),
  enableCameraScan: z.boolean(),
})

export type UpdateSettingsValues = z.infer<typeof updateSettingsSchema>
