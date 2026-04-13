import { z } from 'zod'

// فرم کامل — برای SUPER_ADMIN / ADMIN / OPERATOR
export const introductionRequestFormSchema = z.object({
  personnelId: z.string().min(1, 'پرسنل الزامی است'),
  supplierId: z.string().min(1, 'فروشگاه الزامی است'),
  creditRequestId: z.string().min(1, 'اعتبار تأییدشده الزامی است'),
  requestNote: z.string().max(500).optional().or(z.literal('')),
})

// فرم پرسنل — personnelId از session تعیین می‌شود
export const introductionRequestPersonnelSchema = z.object({
  supplierId: z.string().min(1, 'فروشگاه الزامی است'),
  creditRequestId: z.string().min(1, 'اعتبار تأییدشده الزامی است'),
  requestNote: z.string().max(500).optional().or(z.literal('')),
})

// بررسی درخواست توسط ادمین
export const introductionRequestReviewSchema = z.object({
  status: z.enum(['APPROVED', 'REJECTED', 'CANCELLED']),
  reviewNote: z.string().max(500).optional().or(z.literal('')),
})

export type IntroductionRequestFormValues = z.infer<typeof introductionRequestFormSchema>
export type IntroductionRequestPersonnelValues = z.infer<typeof introductionRequestPersonnelSchema>
export type IntroductionRequestReviewValues = z.infer<typeof introductionRequestReviewSchema>
