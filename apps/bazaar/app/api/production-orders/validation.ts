// فاز ۱۷ گام ۳ — اعتبارسنجی سند تولید. الگو: app/api/purchase-invoices/validation.ts
import { z } from 'zod'
import { expenseLineInputSchema } from '../purchase-invoices/validation'

export const productionInputSchema = z.object({
  productId: z.string().min(1, 'شناسهٔ کالای ورودی الزامی است'),
  /**
   * مقدار **واقعاً مصرف‌شده**. فرمول (اگر انتخاب شده باشد) فقط پیش‌فرض فرم را پر می‌کند
   * و کاربر آزاد است عوضش کند — «۱۰۰ کیلو کره گذاشتیم ولی ۹۷ کیلو درآمد» یک واقعیت
   * روزمرهٔ تولید است، نه خطای ورودی.
   */
  qty: z.number().int('مقدار باید عدد صحیح باشد').min(1, 'مقدار مصرفی باید حداقل ۱ باشد'),
})

export const productionOrderCreateSchema = z.object({
  /** فرمول **اختیاری** است — تولید موردی بدون فرمول باید ممکن باشد (سند بند ۳-۳) */
  recipeId: z.string().trim().nullable().optional(),
  outputProductId: z.string().min(1, 'کالای خروجی الزامی است'),
  /** مقدار **واقعی تولیدشده**، نه مقدار فرمول */
  outputQty: z
    .number()
    .int('مقدار خروجی باید عدد صحیح باشد')
    .min(1, 'مقدار خروجی باید حداقل ۱ باشد'),
  /**
   * مقدار **مورد انتظار** — برای دیده‌شدن ضایعات خروجی (سعید: «گاهی آخرش کم می‌آید»).
   * اختیاری: `null` یعنی «انتظار نامعلوم»، نه صفر. هیچ اثری بر بها ندارد.
   */
  expectedOutputQty: z
    .number()
    .int('مقدار مورد انتظار باید عدد صحیح باشد')
    .min(1, 'مقدار مورد انتظار باید حداقل ۱ باشد')
    .nullable()
    .optional(),
  // YYYY-MM-DD — خروجی JalaliDatePicker
  producedAt: z.string().min(1, 'تاریخ تولید الزامی است'),
  note: z.string().trim().nullable().optional(),
  /**
   * ⚠️ عمداً `min(0)` و نه `min(1)`: تولیدی که فقط هزینه دارد و ورودی انباری ندارد
   * حالت معتبری است — مثلاً بسته‌بندی کالای امانی، یا وقتی ظرف و لیبل به‌صورت ردیف
   * هزینه ثبت می‌شوند نه محصول انباردار.
   */
  inputs: z.array(productionInputSchema),
  /**
   * ردیف‌های هزینهٔ این سند — اجرت تولید · هزینهٔ بسته‌بندی · هزینهٔ ظرف · هزینهٔ لیبل
   * و هر ردیف دلخواه. همان مکانیزم فاکتور خرید (`lib/costing/expense-lines.ts`).
   */
  expenseLines: z.array(expenseLineInputSchema).optional(),
})

export const productionOrderUpdateSchema = productionOrderCreateSchema.partial()

export const productionStatusValues = ['DRAFT', 'CONFIRMED', 'CANCELLED'] as const
export type ProductionStatusValue = (typeof productionStatusValues)[number]

export const recipeInputSchema = z.object({
  productId: z.string().min(1, 'شناسهٔ کالای ورودی الزامی است'),
  qty: z.number().int('مقدار باید عدد صحیح باشد').min(1, 'مقدار باید حداقل ۱ باشد'),
})

export const recipeCreateSchema = z.object({
  name: z.string().trim().min(1, 'نام فرمول الزامی است').max(160, 'نام فرمول بیش از حد بلند است'),
  outputProductId: z.string().min(1, 'کالای خروجی الزامی است'),
  outputQty: z
    .number()
    .int('مقدار خروجی باید عدد صحیح باشد')
    .min(1, 'مقدار خروجی استاندارد باید حداقل ۱ باشد'),
  isActive: z.boolean().optional(),
  note: z.string().trim().nullable().optional(),
  inputs: z.array(recipeInputSchema).min(1, 'فرمول باید حداقل یک ورودی داشته باشد'),
})

export const recipeUpdateSchema = recipeCreateSchema.partial()
