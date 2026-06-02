import { z } from 'zod'

function validateNationalCode(code: string): boolean {
  if (!code) return true // optional validation
  if (code.length !== 10 || !/^\d{10}$/.test(code)) return false
  // فقط بررسی 10 رقمی بودن (بدون چک digit)
  // اگر نیاز به اعتبارسنجی کامل دارید، کد قبلی را برگردانید
  return true
}

export const personnelFormSchema = z.object({
  // فقط نام و نام خانوادگی ضروری
  firstName: z.string().min(2, 'نام حداقل ۲ کاراکتر').max(50, 'نام حداکثر ۵۰ کاراکتر'),
  lastName: z.string().min(2, 'نام خانوادگی حداقل ۲ کاراکتر').max(50, 'نام خانوادگی حداکثر ۵۰ کاراکتر'),
  
  // یکی از کد پرسنلی یا کد ملی باید پر باشه
  personnelCode: z.string().max(20, 'کد پرسنلی حداکثر ۲۰ کاراکتر').optional().or(z.literal('')),
  nationalCode: z
    .string()
    .optional()
    .or(z.literal(''))
    .refine((val) => {
      if (!val || val === '') return true
      return /^\d{10}$/.test(val) && validateNationalCode(val)
    }, 'کد ملی نامعتبر است'),
  
  fatherName: z.string().max(50).optional().or(z.literal('')),
  birthDate: z.string().optional().or(z.literal('')),
  gender: z.enum(['MALE', 'FEMALE', '']).optional().or(z.literal('')),
  mobile: z.string().regex(/^09\d{9}$/, 'شماره موبایل نامعتبر است (09xxxxxxxxx)').optional().or(z.literal('')),
  phone: z.string().optional().or(z.literal('')),
  email: z.string().email('ایمیل نامعتبر است').optional().or(z.literal('')),
  organizationalUnitId: z.string().optional().or(z.literal('')),
  position: z.string().optional().or(z.literal('')),
  employmentType: z.enum(['PERMANENT', 'CONTRACT', 'THIRD_PARTY', '']).optional().or(z.literal('')),
  permanentType: z.enum(['OLD_HIRE', 'CLAUSE_VAV', 'CLAUSE_DAL']).optional().or(z.literal('')),
  employmentDate: z.string().optional().or(z.literal('')),
  employmentStatus: z.enum(['ACTIVE', 'RETIRED', '']).optional().or(z.literal('')),
  isCooperativeMember: z.boolean().optional(),
  workCity: z.string().optional().or(z.literal('')),
  pxdCode: z.string().max(10, 'کد PXD حداکثر ۱۰ کاراکتر').optional().or(z.literal('')),
  cardNumber: z.string().optional().or(z.literal('')),
  bankName: z.string().optional().or(z.literal('')),
  bankAccount: z.string().optional().or(z.literal('')),
  shebaNumber: z.string().regex(/^IR\d{24}$/, 'شماره شبا نامعتبر است (IR + 24 رقم)').optional().or(z.literal('')),
  address: z.string().max(500).optional().or(z.literal('')),
  postalCode: z.string().regex(/^\d{10}$/, 'کد پستی باید ۱۰ رقم باشد').optional().or(z.literal('')),
  city: z.string().optional().or(z.literal('')),
  province: z.string().optional().or(z.literal('')),
  status: z.enum(['ACTIVE', 'INACTIVE', '']).optional().or(z.literal('')),
  organizationId: z.string().optional(),
}).refine(
  (data) => {
    // حداقل یکی از کد پرسنلی یا کد ملی باید پر باشه
    return (data.personnelCode && data.personnelCode !== '') || (data.nationalCode && data.nationalCode !== '')
  },
  {
    message: 'حداقل یکی از کد پرسنلی یا کد ملی باید وارد شود',
    path: ['personnelCode'],
  }
)

export type PersonnelFormValues = z.infer<typeof personnelFormSchema>
