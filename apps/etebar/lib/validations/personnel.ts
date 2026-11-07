import { z } from 'zod'
import { isValidNationalCode, normalizeNationalCode, normalizeIranMobile } from '@atlas/kyc/utils'

export const personnelFormSchema = z.object({
  // فقط نام و نام خانوادگی ضروری
  firstName: z.string().min(2, 'نام حداقل ۲ کاراکتر').max(50, 'نام حداکثر ۵۰ کاراکتر'),
  lastName: z.string().min(2, 'نام خانوادگی حداقل ۲ کاراکتر').max(50, 'نام خانوادگی حداکثر ۵۰ کاراکتر'),

  // یکی از کد پرسنلی یا کد ملی باید پر باشه
  personnelCode: z.string().max(20, 'کد پرسنلی حداکثر ۲۰ کاراکتر').optional().or(z.literal('')),
  // ETB-M15-03: normalizeNationalCode پیش از validation اجرا می‌شود — ارقام فارسی/عربی
  // به لاتین تبدیل و padding صفر از چپ انجام می‌شود، پس کدهای ۸/۹ رقمی هم پذیرفته می‌شوند.
  nationalCode: z.preprocess(
    (val) => typeof val === 'string' && val ? normalizeNationalCode(val) : val,
    z.string().optional().or(z.literal('')).refine((val) => {
      if (!val || val === '') return true
      return isValidNationalCode(val)
    }, 'کد ملی نامعتبر است'),
  ),

  fatherName: z.string().max(50).optional().or(z.literal('')),
  birthDate: z.string().optional().or(z.literal('')),
  gender: z.enum(['MALE', 'FEMALE', '']).optional().or(z.literal('')),
  // ETB-M15-03: normalizeIranMobile پیش از validation — ارقام فارسی/عربی و پیشوند +98/0098 → 09xxxxxxxxx
  mobile: z.preprocess(
    (val) => typeof val === 'string' && val ? normalizeIranMobile(val) : val,
    z.string().regex(/^09\d{9}$/, 'شماره موبایل نامعتبر است (09xxxxxxxxx)').optional().or(z.literal('')),
  ),
  phone: z.string().optional().or(z.literal('')),
  email: z.string().email('ایمیل نامعتبر است').optional().or(z.literal('')),
  organizationalUnitId: z.string().optional().or(z.literal('')),
  position: z.string().optional().or(z.literal('')),
  employmentType: z.enum(['PERMANENT', 'CONTRACT', 'THIRD_PARTY', '']).optional().or(z.literal('')),
  permanentType: z.enum(['OLD_HIRE', 'CLAUSE_VAV', 'CLAUSE_DAL']).optional().or(z.literal('')),
  employmentDate: z.string().optional().or(z.literal('')),
  employmentStatus: z.enum(['ACTIVE', 'RETIRED', '']).optional().or(z.literal('')),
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
