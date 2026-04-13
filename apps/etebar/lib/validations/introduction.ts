import { z } from 'zod'

export const introductionFormSchema = z.object({
  personnelId: z.string().min(1, 'پرسنل الزامی است'),
  supplierId: z.string().min(1, 'تأمین‌کننده الزامی است'),
  creditRequestId: z.string().min(1, 'درخواست اعتبار الزامی است'),
  contractId: z.string().optional().nullable(),
  introNumber: z.string().min(1, 'شماره معرفی‌نامه الزامی است'),
  monthlyLimit: z.number().min(1, 'سقف ماهانه باید بیشتر از صفر باشد'),
  expiryDate: z.string().min(1, 'تاریخ انقضا الزامی است'),
  note: z.string().optional().or(z.literal('')),
})

export const introductionStatusChangeSchema = z.object({
  status: z.enum(['ACTIVE', 'USED', 'EXPIRED', 'CANCELLED']),
  reason: z.string().optional().or(z.literal('')),
})

export type IntroductionFormValues = z.infer<typeof introductionFormSchema>
export type IntroductionStatusChangeValues = z.infer<typeof introductionStatusChangeSchema>
