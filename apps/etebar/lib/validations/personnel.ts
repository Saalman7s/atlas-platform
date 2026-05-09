import { z } from 'zod'

function validateNationalCode(code: string): boolean {
  if (code.length !== 10 || !/^\d{10}$/.test(code)) return false
  if (/^(\d)\1{9}$/.test(code)) return false
  let sum = 0
  for (let i = 0; i < 9; i++) sum += parseInt(code[i]) * (10 - i)
  const rem = sum % 11
  const check = parseInt(code[9])
  return (rem < 2 && check === rem) || (rem >= 2 && check === 11 - rem)
}

export const personnelFormSchema = z.object({
  personnelCode: z.string().min(1, 'کد پرسنلی الزامی است').max(20, 'کد پرسنلی حداکثر ۲۰ کاراکتر'),
  nationalCode: z
    .string()
    .regex(/^\d{10}$/, 'کد ملی باید ۱۰ رقم عددی باشد')
    .refine(validateNationalCode, 'کد ملی نامعتبر است'),
  firstName: z.string().min(2, 'نام حداقل ۲ کاراکتر').max(50, 'نام حداکثر ۵۰ کاراکتر'),
  lastName: z.string().min(2, 'نام خانوادگی حداقل ۲ کاراکتر').max(50, 'نام خانوادگی حداکثر ۵۰ کاراکتر'),
  fatherName: z.string().max(50).optional().or(z.literal('')),
  birthDate: z.string().optional().or(z.literal('')),
  gender: z.enum(['MALE', 'FEMALE']),
  mobile: z.string().regex(/^09\d{9}$/, 'شماره موبایل نامعتبر است (09xxxxxxxxx)'),
  phone: z.string().optional().or(z.literal('')),
  email: z.string().email('ایمیل نامعتبر است').optional().or(z.literal('')),
  organizationalUnitId: z.string().optional().or(z.literal('')),
  position: z.string().optional().or(z.literal('')),
  employmentType: z.enum(['PERMANENT', 'CONTRACT', 'THIRD_PARTY']),
  permanentType: z.enum(['OLD_HIRE', 'CLAUSE_VAV', 'CLAUSE_DAL']).optional().or(z.literal('')),
  employmentDate: z.string().optional().or(z.literal('')),
  employmentStatus: z.enum(['ACTIVE', 'RETIRED']),
  isCooperativeMember: z.boolean().optional(),
  workCity: z.string().optional().or(z.literal('')),
  cardNumber: z.string().optional().or(z.literal('')),
  bankName: z.string().optional().or(z.literal('')),
  bankAccount: z.string().optional().or(z.literal('')),
  shebaNumber: z.string().regex(/^IR\d{24}$/, 'شماره شبا نامعتبر است (IR + 24 رقم)').optional().or(z.literal('')),
  address: z.string().max(500).optional().or(z.literal('')),
  postalCode: z.string().regex(/^\d{10}$/, 'کد پستی باید ۱۰ رقم باشد').optional().or(z.literal('')),
  city: z.string().optional().or(z.literal('')),
  province: z.string().optional().or(z.literal('')),
  status: z.enum(['ACTIVE', 'INACTIVE', 'SUSPENDED', 'RETIRED']),
  organizationId: z.string().optional(),
})

export type PersonnelFormValues = z.infer<typeof personnelFormSchema>
