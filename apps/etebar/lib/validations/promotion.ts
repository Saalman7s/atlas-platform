import { z } from 'zod'

export const createPromotionSchema = z.object({
  code: z.string().min(3, 'کد تبلیغ حداقل ۳ کاراکتر'),
  title: z.string().min(3, 'عنوان حداقل ۳ کاراکتر'),
  type: z.enum(['DIGITAL', 'PRINT', 'BROADCAST', 'SOCIAL_MEDIA', 'EVENT', 'REFERRAL', 'OTHER'], { error: 'نوع تبلیغ را انتخاب کنید' }),
  channel: z.enum(['INSTAGRAM', 'TELEGRAM', 'WEBSITE', 'SMS', 'EMAIL', 'BILLBOARD', 'TV', 'RADIO', 'NEWSPAPER', 'DIRECT', 'OTHER'], { error: 'کانال را انتخاب کنید' }),
  startDate: z.string().min(1, 'تاریخ شروع الزامی است'),
  endDate: z.string().min(1, 'تاریخ پایان الزامی است'),
  budget: z.number({ error: 'بودجه باید عدد باشد' }).min(1, 'بودجه الزامی است'),
  targetAudience: z.string().max(500).optional().or(z.literal('')),
  expectedROI: z.number().min(0).max(1000).optional(),
  description: z.string().max(1000).optional().or(z.literal('')),
}).refine(
  (data) => new Date(data.endDate) > new Date(data.startDate),
  { message: 'تاریخ پایان باید بعد از تاریخ شروع باشد', path: ['endDate'] }
)

export const updatePromotionSchema = z.object({
  title: z.string().min(3).optional(),
  endDate: z.string().optional(),
  budget: z.number().min(1).optional(),
  targetAudience: z.string().max(500).optional().or(z.literal('')),
  expectedROI: z.number().min(0).max(1000).optional(),
  actualROI: z.number().min(0).max(1000).optional(),
  description: z.string().max(1000).optional().or(z.literal('')),
  // DRAFT only:
  code: z.string().min(3).optional(),
  type: z.enum(['DIGITAL', 'PRINT', 'BROADCAST', 'SOCIAL_MEDIA', 'EVENT', 'REFERRAL', 'OTHER']).optional(),
  channel: z.enum(['INSTAGRAM', 'TELEGRAM', 'WEBSITE', 'SMS', 'EMAIL', 'BILLBOARD', 'TV', 'RADIO', 'NEWSPAPER', 'DIRECT', 'OTHER']).optional(),
  startDate: z.string().optional(),
})

export const changePromotionStatusSchema = z.object({
  status: z.enum(['ACTIVE', 'PAUSED', 'COMPLETED', 'CANCELLED']),
  reason: z.string().max(500).optional().or(z.literal('')),
})

export type CreatePromotionValues = z.infer<typeof createPromotionSchema>
export type UpdatePromotionValues = z.infer<typeof updatePromotionSchema>
export type ChangePromotionStatusValues = z.infer<typeof changePromotionStatusSchema>
