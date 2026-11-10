// فاز ۲۷ کارت ۱۲ — طرح Zod گسترده‌شدهٔ API کالا:
// فیلدهای پایه‌ای بدون تغییر + فیلدهای اطلاعات پایه، کد دستی، نوع کالا/خدمت.
//
// 🔴 productApiSchema از validation.ts زیر ZodEffects است (پس از .refine)، پس
//    .extend() روی آن کار نمی‌کند — schema جدید مستقل تعریف شده ولی تمام فیلدهای
//    مشترک کلمه‌به‌کلمه کپی شده‌اند تا رفتار یکسان بماند.
//
// 🔴 §۱-الف پک: هر فیلد ارثی `.nullable().optional()` است؛ «پاک‌کردن» = فرستادن null،
//    نه ۰ — ۰ یعنی «صریحاً صفر» و با ارث‌بری فرق دارد.
import { z } from 'zod'
import { barcodeFieldSchema } from '../../(protected)/products/lib/validation'
import { isUnitCode } from '@/lib/units/catalog'

// ─── فیلدهای مشترک (همان productScalarFields، دست‌نخورده) ────────────────────
const baseScalarFields = {
  name: z.string().trim().min(1, 'نام کالا الزامی است'),
  price: z.number().int('قیمت باید عدد صحیح باشد').min(0, 'قیمت نمی‌تواند منفی باشد').nullable(),
  categoryId: z.string().trim().min(1, 'دسته‌بندی الزامی است'),
  supplierId: z.string().trim().min(1, 'تأمین‌کننده نامعتبر است').optional(),
  discountPercent: z
    .number()
    .int('درصد تخفیف باید عدد صحیح باشد')
    .min(0, 'درصد تخفیف باید بین ۰ و ۱۰۰ باشد')
    .max(100, 'درصد تخفیف باید بین ۰ و ۱۰۰ باشد')
    .nullable(),
  brandName: z.string().trim().nullable().optional(),
  unit: z.string().trim().nullable().optional(),
  unitCode: z
    .string()
    .trim()
    .nullable()
    .optional()
    .refine((v) => !v || isUnitCode(v), 'واحد نامعتبر است'),
  trackInventory: z.boolean(),
  stockQty: z.number().int('تعداد باید عدد صحیح باشد').nullable(),
  isAvailable: z.boolean(),
}

// ─── فیلدهای جدید (کارت ۱۲) ─────────────────────────────────────────────────
// Q11=ب: نوع کالا / خدمت. پیش‌فرض GOOD = رفتار امروز بدون تغییر.
// Q6=ب: کد دستی اختیاری.
// Q10=الف: نرخ مالیات و معافیت — override روی کالا؛ null = «از گروه ارث ببر».
// Q10-ب=الف: شناسهٔ مؤدیان — فقط ذخیره در این فاز.
// Q15=الف: حداقل موجودی — null = «از گروه ارث ببر»؛ ۰ یعنی «صریحاً صفر».
// Q13=ج: یادداشت آزاد.
// Q28=الف: حالت ردیابی.
// Q32=الف: مدت ماندگاری.
// Q8=ب/Q9=الف: واحد اصلی/فرعی از جدول واحد سازمانی.
const extendedFields = {
  type: z.enum(['GOOD', 'SERVICE'] as const).default('GOOD'),
  itemCode: z.string().trim().nullable().optional(),
  taxRatePercent: z
    .number()
    .int('نرخ مالیات باید عدد صحیح باشد')
    .min(0, 'نرخ مالیات نمی‌تواند منفی باشد')
    .max(100, 'نرخ مالیات نمی‌تواند بیش از ۱۰۰ باشد')
    .nullable()
    .optional(),
  isTaxExempt: z.boolean().nullable().optional(),
  moadianItemId: z.string().trim().nullable().optional(),
  // 🔴 null = ارث‌بری از گروه؛ ۰ = صریحاً «بدون حداقل موجودی» و متفاوت با null
  minStockQty: z
    .number()
    .int('حداقل موجودی باید عدد صحیح باشد')
    .min(0, 'حداقل موجودی نمی‌تواند منفی باشد')
    .nullable()
    .optional(),
  note: z.string().trim().nullable().optional(),
  shelfLifeDays: z
    .number()
    .int('مدت ماندگاری باید عدد صحیح باشد')
    .min(1, 'مدت ماندگاری باید حداقل ۱ روز باشد')
    .nullable()
    .optional(),
  tracingMode: z.enum(['NONE', 'BATCH', 'SERIAL'] as const).nullable().optional(),
  unitId: z.string().nullable().optional(),
  secondaryUnitId: z.string().nullable().optional(),
  // ضریب واحد فرعی یک عدد صحیح ≥ ۱ است (Q32 = Int در schema)
  secondaryUnitFactor: z
    .number()
    .int('ضریب واحد فرعی باید عدد صحیح باشد')
    .min(1, 'ضریب واحد فرعی باید حداقل ۱ باشد')
    .nullable()
    .optional(),
  imageKey: z.string().nullable().optional(),
}

export const extendedProductApiSchema = z
  .object({
    ...baseScalarFields,
    ...extendedFields,
    barcodes: z.array(barcodeFieldSchema),
  })
  .refine((data) => !data.trackInventory || data.stockQty !== null, {
    message: 'برای کالاها دارای مدیریت موجودی، تعداد الزامی است',
    path: ['stockQty'],
  })
  .refine((data) => !data.trackInventory || (data.stockQty ?? 0) >= 0, {
    message: 'تعداد نمی‌تواند منفی باشد',
    path: ['stockQty'],
  })
  .refine(
    (data) => new Set(data.barcodes).size === data.barcodes.length,
    { message: 'بارکدهای وارد شده تکراری‌اند', path: ['barcodes'] },
  )

export type ExtendedProductApiInput = z.infer<typeof extendedProductApiSchema>
