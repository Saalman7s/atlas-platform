import { z } from 'zod'

const JALALI_DATE_REGEX = /^1[4-9]\d{2}\/(0[1-9]|1[0-2])\/(0[1-9]|[12]\d|3[01])$/

export const creditFormSchema = z.object({
  personnelId: z.string().min(1, 'انتخاب پرسنل الزامی است'),
  supplierId: z.string().optional().or(z.literal('')),
  creditType: z.enum(['LOAN', 'INSTALLMENT_PURCHASE', 'DEPOSIT']).default('LOAN'),
  totalAmount: z
    .number()
    .min(1_000_000, 'حداقل مبلغ اعتبار ۱,۰۰۰,۰۰۰ ریال')
    .max(100_000_000_000, 'حداکثر مبلغ اعتبار ۱۰۰ میلیارد ریال'),
  installmentCount: z
    .number()
    .min(1, 'حداقل ۱ قسط')
    .max(60, 'حداکثر ۶۰ قسط'),
  interestRate: z
    .number()
    .min(0, 'نرخ سود نمی‌تواند منفی باشد')
    .max(100, 'نرخ سود نمی‌تواند بیش از ۱۰۰٪ باشد')
    .default(0),
  startDate: z
    .string()
    .min(1, 'تاریخ شروع الزامی است')
    .regex(JALALI_DATE_REGEX, 'تاریخ را به فرمت شمسی وارد کنید (مثال: ۱۴۰۴/۰۲/۰۱)'),
  description: z
    .string()
    .max(500, 'توضیحات حداکثر ۵۰۰ کاراکتر')
    .optional()
    .or(z.literal('')),
})

export type CreditFormValues = z.infer<typeof creditFormSchema>

export const creditStatusChangeSchema = z.object({
  status: z.enum(['APPROVED', 'REJECTED', 'CANCELLED', 'ACTIVE', 'COMPLETED']),
  reason: z.string().max(500).optional().or(z.literal('')),
})

export type CreditStatusChangeValues = z.infer<typeof creditStatusChangeSchema>
