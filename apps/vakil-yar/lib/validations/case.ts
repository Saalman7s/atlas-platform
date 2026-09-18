// اسکیمای فرم‌های پرونده/موکل/جلسه/کارآموز/تراکنش (S1-F, S1-H)
import { z } from 'zod'
import { CaseStatus, CaseType, Gender } from '@/lib/db'

// z.coerce.number() تبدیل می‌کند null/false را به 0 و رشته‌ی خالی را به NaN — یعنی اگر
// closureYear هنوز پر نشده (null/''‌) بی‌صدا 0 ذخیره می‌شد، نه «خالی». اول null/'' را به
// undefined نگاشت می‌کنیم تا optional() واقعاً کار کند.
const optionalJalaliYear = z.preprocess(
  (v) => (v === null || v === '' ? undefined : v),
  z.coerce.number().int().optional(),
)

// فیلدهای تکمیلی S1-H — نه بخشی از فهرست ۱۶ فیلد PDF (که هفت فیلد بالا + این نه‌تا است)
const caseSupplementalFields = {
  archiveNumber: z.string().optional(),
  internalNumber: z.string().optional(),
  roleInCase: z.string().optional(),
  representationMode: z.string().optional(),
  judicialComplex: z.string().optional(),
  city: z.string().optional(),
  entryYear: optionalJalaliYear,
  closureYear: optionalJalaliYear,
  result: z.string().optional(),
}

export const createCaseSchema = z.object({
  caseNumber: z.string().min(1, 'شماره پرونده الزامی است'),
  branch: z.string().optional(),
  court: z.string().optional(),
  caseType: z.nativeEnum(CaseType),
  opposingParty: z.string().optional(),
  subject: z.string().min(3, 'موضوع پرونده الزامی است'),
  ...caseSupplementalFields,
  // موکل: یا یک موکل موجود انتخاب می‌شود (clientId) یا یکی تازه ساخته می‌شود (clientName) —
  // هر دو اختیاری، هم‌زمان هم نباید بیایند (case-service.ts فقط clientId را اولویت می‌دهد)
  clientId: z.string().optional(),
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
  ...caseSupplementalFields,
})

export const createClientSchema = z
  .object({
    fullName: z.string().optional(),
    firstName: z.string().optional(),
    lastName: z.string().optional(),
    gender: z.nativeEnum(Gender).optional(),
    mobile: z.string().optional(),
    nationalCode: z.string().optional(),
    email: z.string().optional(),
    address: z.string().optional(),
    note: z.string().optional(),
  })
  .refine((d) => d.fullName?.trim() || (d.firstName?.trim() && d.lastName?.trim()), {
    message: 'نام کامل یا نام و نام‌خانوادگی الزامی است',
  })

export const updateClientSchema = z.object({
  fullName: z.string().optional(),
  firstName: z.string().optional(),
  lastName: z.string().optional(),
  gender: z.nativeEnum(Gender).optional(),
  mobile: z.string().optional(),
  nationalCode: z.string().optional(),
  email: z.string().optional(),
  address: z.string().optional(),
  note: z.string().optional(),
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
