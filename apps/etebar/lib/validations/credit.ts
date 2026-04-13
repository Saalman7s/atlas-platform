import { z } from 'zod'

// فرم کامل — برای SUPER_ADMIN / ADMIN / OPERATOR / ORGANIZATION_ADMIN
export const creditFormSchema = z.object({
  personnelId: z.string().min(1, 'پرسنل الزامی است'),
  currentDebt: z.number().min(0),
  remainingInst: z.number().int().min(0),
  monthlyLimit: z.number().min(1, 'سقف ماهانه الزامی است'),
  reviewNote: z.string().optional().or(z.literal('')),
})

// فرم درخواست — برای کاربر عادی (PERSONNEL): فقط پرسنل + یادداشت
export const creditRequestSchema = z.object({
  personnelId: z.string().min(1, 'پرسنل الزامی است'),
  reviewNote: z.string().optional().or(z.literal('')),
})

export const creditStatusChangeSchema = z.object({
  status: z.enum(['FINANCIAL_REVIEW', 'APPROVED', 'REJECTED', 'CANCELLED']),
  reason: z.string().max(500).optional().or(z.literal('')),
})

export type CreditFormValues = z.infer<typeof creditFormSchema>
export type CreditRequestValues = z.infer<typeof creditRequestSchema>
export type CreditStatusChangeValues = z.infer<typeof creditStatusChangeSchema>
