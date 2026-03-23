import { z } from 'zod'

export const createContractSchema = z.object({
  contractNumber: z.string().min(3, 'شماره قرارداد الزامی است'),
  title: z.string().min(3, 'عنوان قرارداد الزامی است'),
  supplierId: z.string().min(1, 'تأمین‌کننده الزامی است'),
  type: z.enum(['FACILITATION', 'ADVERTISING']),
  startDate: z.string().min(1, 'تاریخ شروع الزامی است'),
  endDate: z.string().min(1, 'تاریخ پایان الزامی است'),
  fixedFee: z.number().min(0).optional(),
  variableRate: z.number().min(0).max(100).optional(),
  advertisingFee: z.number().min(0).optional(),
  maxMonthlyCredit: z.number().min(0).optional(),
  description: z.string().optional().or(z.literal('')),
  terms: z.string().optional().or(z.literal('')),
}).refine((data) => new Date(data.endDate) > new Date(data.startDate), {
  path: ['endDate'],
  message: 'تاریخ پایان باید بعد از تاریخ شروع باشد',
})

export const updateContractSchema = z.object({
  title: z.string().min(3).optional(),
  supplierId: z.string().min(1).optional(),
  type: z.enum(['FACILITATION', 'ADVERTISING']).optional(),
  startDate: z.string().optional(),
  endDate: z.string().optional(),
  fixedFee: z.number().min(0).optional(),
  variableRate: z.number().min(0).max(100).optional(),
  advertisingFee: z.number().min(0).optional(),
  maxMonthlyCredit: z.number().min(0).optional(),
  description: z.string().optional().or(z.literal('')),
  terms: z.string().optional().or(z.literal('')),
})

export const changeStatusSchema = z.object({
  status: z.enum(['ACTIVE', 'SUSPENDED', 'TERMINATED', 'EXPIRED']),
  reason: z.string().max(500).optional().or(z.literal('')),
})

export type CreateContractValues = z.infer<typeof createContractSchema>
export type UpdateContractValues = z.infer<typeof updateContractSchema>
export type ChangeStatusValues = z.infer<typeof changeStatusSchema>
