// اسکیمای فرم‌های پرونده/جلسه/کارآموز/تراکنش (S1-F)
import { z } from 'zod'
import { CaseStatus, CaseType } from '@/lib/db'

export const createCaseSchema = z.object({
  caseNumber: z.string().min(1, 'شماره پرونده الزامی است'),
  branch: z.string().optional(),
  court: z.string().optional(),
  caseType: z.nativeEnum(CaseType),
  opposingParty: z.string().optional(),
  subject: z.string().min(3, 'موضوع پرونده الزامی است'),
  clientName: z.string().optional(),
  clientMobile: z.string().optional(),
})

export const updateCaseSchema = z.object({
  branch: z.string().optional(),
  court: z.string().optional(),
  caseType: z.nativeEnum(CaseType).optional(),
  opposingParty: z.string().optional(),
  subject: z.string().min(3).optional(),
  status: z.nativeEnum(CaseStatus).optional(),
})

export const assignCaseSchema = z.object({
  assignedMembershipId: z.string().nullable(),
})

export const createCourtSessionSchema = z.object({
  sessionAt: z.string().datetime({ message: 'تاریخ/ساعت جلسه نامعتبر است' }),
  location: z.string().optional(),
  note: z.string().optional(),
})

export const createTraineeSchema = z.object({
  fullName: z.string().min(2, 'نام باید حداقل ۲ کاراکتر باشد'),
  mobile: z.string().regex(/^09\d{9}$/, 'شماره موبایل باید ۱۱ رقم و با ۰۹ شروع شود'),
  password: z.string().min(6, 'رمز عبور باید حداقل ۶ کاراکتر باشد'),
})

export const createTransactionSchema = z.object({
  type: z.enum(['INCOME', 'EXPENSE']),
  amount: z.coerce.number().int().positive('مبلغ باید بزرگ‌تر از صفر باشد'),
  description: z.string().optional(),
  caseId: z.string().optional(),
})
