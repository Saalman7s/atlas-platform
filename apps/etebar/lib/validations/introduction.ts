import { z } from 'zod'

export const introductionFormSchema = z.object({
  personnelId: z.string().min(1, 'پرسنل الزامی است'),
  supplierId: z.string().min(1, 'تأمین‌کننده الزامی است'),
  purchaseRequestId: z.string().optional().nullable(),
  contractId: z.string().optional().nullable(),
  introNumber: z.string().optional(), // خودکار تولید می‌شود
  monthlyLimit: z.number().optional(), // خودکار از اعتبار باقیمانده
  expiryDate: z.string().optional(), // خودکار +14 روز
  note: z.string().optional().or(z.literal('')),
})

export const introductionStatusChangeSchema = z.object({
  status: z.enum(['ACTIVE', 'USED', 'EXPIRED', 'CANCELLED']),
  reason: z.string().optional().or(z.literal('')),
})

export type IntroductionFormValues = z.infer<typeof introductionFormSchema>
export type IntroductionStatusChangeValues = z.infer<typeof introductionStatusChangeSchema>
