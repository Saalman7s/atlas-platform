import { z } from 'zod'

// فرم کامل ثبت درخواست خرید اعتباری — بدون وابستگی به creditRequest
export const purchaseRequestFormSchema = z.object({
  personnelId: z.string().min(1, 'پرسنل الزامی است'),
  supplierId: z.string().min(1, 'فروشگاه الزامی است'),
  requestDate: z.string().min(1, 'تاریخ درخواست الزامی است'),
  requestNote: z.string().max(500).optional().or(z.literal('')),
})

// فرم پرسنل — personnelId از session
export const purchaseRequestPersonnelSchema = z.object({
  supplierId: z.string().min(1, 'فروشگاه الزامی است'),
  requestDate: z.string().min(1, 'تاریخ درخواست الزامی است'),
  requestNote: z.string().max(500).optional().or(z.literal('')),
})

// فروشگاه: تعیین مبلغ و اقساط
export const purchaseRequestSetTermsSchema = z.object({
  totalAmount: z.coerce.number().positive('مبلغ کل باید بیشتر از صفر باشد'),
  downPayment: z.coerce.number().min(0).default(0),
  installmentCount: z.coerce.number().int().min(1, 'تعداد اقساط الزامی است'),
  installmentValue: z.coerce.number().positive('مبلغ قسط باید بیشتر از صفر باشد'),
})

// پرسنل: تایید خرید
export const purchaseRequestPersonnelConfirmSchema = z.object({
  confirmed: z.literal(true),
  note: z.string().max(500).optional().or(z.literal('')),
})

// فروشگاه: بارگزاری فاکتور و تکمیل خرید
export const purchaseRequestCompleteSchema = z.object({
  invoiceNumber: z.string().min(1, 'شماره فاکتور الزامی است'),
  invoiceDate: z.string().min(1, 'تاریخ فاکتور الزامی است'),
  invoiceFileUrl: z.string().url('آدرس فایل فاکتور نامعتبر است'),
})

// رد / لغو
export const purchaseRequestRejectSchema = z.object({
  status: z.enum(['REJECTED', 'CANCELLED']),
  rejectionNote: z.string().max(500).optional().or(z.literal('')),
})

export type PurchaseRequestFormValues = z.infer<typeof purchaseRequestFormSchema>
export type PurchaseRequestPersonnelValues = z.infer<typeof purchaseRequestPersonnelSchema>
export type PurchaseRequestSetTermsValues = z.infer<typeof purchaseRequestSetTermsSchema>
export type PurchaseRequestCompleteValues = z.infer<typeof purchaseRequestCompleteSchema>
export type PurchaseRequestRejectValues = z.infer<typeof purchaseRequestRejectSchema>

// backward compat aliases
export const introductionRequestFormSchema = purchaseRequestFormSchema
export const introductionRequestPersonnelSchema = purchaseRequestPersonnelSchema

// backward compat type aliases
export type IntroductionRequestFormValues = PurchaseRequestFormValues
export type IntroductionRequestPersonnelValues = PurchaseRequestPersonnelValues

// backward compat: old routes use this
export const introductionRequestReviewSchema = purchaseRequestRejectSchema
export type IntroductionRequestReviewValues = PurchaseRequestRejectValues
