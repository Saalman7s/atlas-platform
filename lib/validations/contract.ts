import { z } from 'zod'

export const createContractSchema = z.object({
  contractNumber: z.string().min(3, 'شماره قرارداد حداقل ۳ کاراکتر'),
  title: z.string().min(5, 'عنوان حداقل ۵ کاراکتر'),
  supplierId: z.string().min(1, 'انتخاب تأمین‌کننده الزامی است'),
  type: z.enum(['GOODS', 'SERVICE', 'MIXED'], { error: 'نوع قرارداد را انتخاب کنید' }),
  startDate: z.string().min(1, 'تاریخ شروع الزامی است'),
  endDate: z.string().min(1, 'تاریخ پایان الزامی است'),
  totalAmount: z.number({ error: 'مبلغ باید عدد باشد' }).min(1, 'مبلغ الزامی است'),
  maxCreditAmount: z.number().min(0).optional(),
  interestRate: z.number().min(0).max(100).optional(),
  description: z.string().max(1000).optional().or(z.literal('')),
  terms: z.string().max(2000).optional().or(z.literal('')),
}).refine(
  (data) => new Date(data.endDate) > new Date(data.startDate),
  { message: 'تاریخ پایان باید بعد از تاریخ شروع باشد', path: ['endDate'] }
).refine(
  (data) => !data.maxCreditAmount || data.maxCreditAmount <= data.totalAmount,
  { message: 'سقف اعتبار نمی‌تواند از مبلغ کل بیشتر باشد', path: ['maxCreditAmount'] }
)

export const updateContractSchema = z.object({
  title: z.string().min(5).optional(),
  endDate: z.string().optional(),
  maxCreditAmount: z.number().min(0).optional(),
  interestRate: z.number().min(0).max(100).optional(),
  description: z.string().max(1000).optional().or(z.literal('')),
  terms: z.string().max(2000).optional().or(z.literal('')),
  // for DRAFT only:
  supplierId: z.string().optional(),
  type: z.enum(['GOODS', 'SERVICE', 'MIXED']).optional(),
  startDate: z.string().optional(),
  totalAmount: z.number().min(1).optional(),
})

export const changeStatusSchema = z.object({
  status: z.enum(['ACTIVE', 'SUSPENDED', 'TERMINATED', 'EXPIRED']),
  reason: z.string().max(500).optional().or(z.literal('')),
})

export type CreateContractValues = z.infer<typeof createContractSchema>
export type UpdateContractValues = z.infer<typeof updateContractSchema>
export type ChangeStatusValues = z.infer<typeof changeStatusSchema>
