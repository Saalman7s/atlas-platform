import { z } from 'zod'

export const creditFormSchema = z.object({
  personnelId: z.string().min(1, 'پرسنل الزامی است'),
  supplierId: z.string().min(1, 'تأمین‌کننده الزامی است'),
  currentDebt: z.number().min(0).default(0),
  remainingInst: z.number().int().min(0).default(0),
  monthlyLimit: z.number().min(1, 'سقف ماهانه الزامی است'),
  reviewNote: z.string().optional().or(z.literal('')),
})

export const creditStatusChangeSchema = z.object({
  status: z.enum(['FINANCIAL_REVIEW', 'APPROVED', 'REJECTED', 'CANCELLED']),
  reason: z.string().max(500).optional().or(z.literal('')),
})

export type CreditFormValues = z.infer<typeof creditFormSchema>
export type CreditStatusChangeValues = z.infer<typeof creditStatusChangeSchema>
