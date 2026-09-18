// اسکیمای فرم ثبت تراکنش در صفحه‌ی حساب مالی (S1-N) — مستقل از lib/validations/case.ts
// (مالک آن نشست A است)، چون این فرم category/clientId/membershipId هم دارد.
import { z } from 'zod'
import { TRANSACTION_CATEGORIES } from './labels'

export const createFinanceTransactionSchema = z.object({
  type: z.enum(['INCOME', 'EXPENSE']),
  amount: z.coerce.number().int().positive('مبلغ باید بزرگ‌تر از صفر باشد'),
  description: z.string().optional(),
  category: z.enum(TRANSACTION_CATEGORIES).optional(),
  clientId: z.string().optional(),
  caseId: z.string().optional(),
  membershipId: z.string().optional(),
})
