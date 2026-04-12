import { z } from 'zod'

export const createExpenseSchema = z.object({
  title: z.string().min(3, 'عنوان حداقل ۳ کاراکتر'),
  amount: z.number({ error: 'مبلغ باید عدد باشد' }).min(1, 'مبلغ الزامی است'),
  category: z.enum(['ADVERTISING', 'OFFICE', 'SALARY', 'RENT', 'UTILITIES', 'TRANSPORTATION', 'SUPPLIES', 'MAINTENANCE', 'INSURANCE', 'TAX', 'OTHER'], { error: 'دسته‌بندی را انتخاب کنید' }),
  expenseDate: z.string().min(1, 'تاریخ هزینه الزامی است'),
  description: z.string().max(1000).optional().or(z.literal('')),
  receiptNumber: z.string().max(100).optional().or(z.literal('')),
  promotionId: z.string().optional().or(z.literal('')),
  supplierId: z.string().optional().or(z.literal('')),
  contractId: z.string().optional().or(z.literal('')),
  bankName: z.string().max(100).optional().or(z.literal('')),
  bankAccount: z.string().max(50).optional().or(z.literal('')),
})

export const updateExpenseSchema = z.object({
  title: z.string().min(3).optional(),
  amount: z.number().min(1).optional(),
  category: z.enum(['ADVERTISING', 'OFFICE', 'SALARY', 'RENT', 'UTILITIES', 'TRANSPORTATION', 'SUPPLIES', 'MAINTENANCE', 'INSURANCE', 'TAX', 'OTHER']).optional(),
  expenseDate: z.string().optional(),
  description: z.string().max(1000).optional().or(z.literal('')),
  receiptNumber: z.string().max(100).optional().or(z.literal('')),
  promotionId: z.string().optional().or(z.literal('')),
  supplierId: z.string().optional().or(z.literal('')),
  contractId: z.string().optional().or(z.literal('')),
  bankName: z.string().max(100).optional().or(z.literal('')),
  bankAccount: z.string().max(50).optional().or(z.literal('')),
})

export const changeExpenseStatusSchema = z.object({
  status: z.enum(['APPROVED', 'REJECTED', 'PAID', 'PENDING']),
  reason: z.string().max(500).optional().or(z.literal('')),
})

export type CreateExpenseValues = z.infer<typeof createExpenseSchema>
export type UpdateExpenseValues = z.infer<typeof updateExpenseSchema>
export type ChangeExpenseStatusValues = z.infer<typeof changeExpenseStatusSchema>
