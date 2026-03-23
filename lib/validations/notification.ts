import { z } from 'zod'

export const createNotificationSchema = z.object({
  type: z.enum(['INSTALLMENT_DUE', 'INSTALLMENT_OVERDUE', 'CREDIT_APPROVED', 'CREDIT_REJECTED', 'CONTRACT_EXPIRING', 'EXPENSE_APPROVED', 'EXPENSE_REJECTED', 'PROMOTION_COMPLETED', 'BUDGET_WARNING', 'SYSTEM']),
  title: z.string().min(2, 'عنوان الزامی است'),
  message: z.string().min(2, 'پیام الزامی است'),
  priority: z.enum(['LOW', 'NORMAL', 'HIGH', 'URGENT']).default('NORMAL'),
  link: z.string().optional().or(z.literal('')),
  userId: z.string().min(1, 'کاربر الزامی است').optional(),
})

export const notificationFiltersSchema = z.object({
  type: z.string().optional(),
  priority: z.string().optional(),
  status: z.enum(['all', 'read', 'unread']).optional(),
  range: z.enum(['today', 'week', 'month', 'all']).optional(),
  page: z.coerce.number().min(1).optional(),
  limit: z.coerce.number().min(1).max(100).optional(),
})

export type CreateNotificationValues = z.infer<typeof createNotificationSchema>
