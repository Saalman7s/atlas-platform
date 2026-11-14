import { z } from 'zod'
import { isValidBarcode, toLatinDigits } from '@atlas/persian-text'
import { isUnitCode } from '@/lib/units/catalog'
import { ITEM_CODE_MAX_LENGTH } from '@/lib/products/validate-item-code'
import type { ItemType, TracingMode } from '../types'

export const barcodeFieldSchema = z
  .string()
  .min(1, 'بارکد نمی‌تواند خالی باشد')
  .refine((v) => isValidBarcode(v), 'بارکد نامعتبر است (باید ۸ تا ۳۰ رقم باشد)')

const productScalarFields = {
  name: z.string().trim().min(1, 'نام کالا الزامی است'),
  price: z.number().int('قیمت باید عدد صحیح باشد').min(0, 'قیمت نمی‌تواند منفی باشد').nullable(),
  // فاز ۴ بند ۲: دسته‌بندی اجباری ماند — categoryName متنی جای خود را به categoryId
  // واقعی داد (فقط منبع backfill قدیمی روی مدل باقی مانده، در فرم استفاده نمی‌شود)
  categoryId: z.string().trim().min(1, 'دسته‌بندی الزامی است'),
  // ۰۴ ۱۴۰۵/۰۸/۱۰ (کارت ۲۴): تأمین‌کننده اختیاری شد و کادرش از فرم کالا حذف شد — فیلد
  // اینجا optional می‌ماند فقط برای این که این schema (مشترک بین productFormSchema و
  // productApiSchema) با یک supplierId مستقیم از API (مثل import/hypermarket-quick-add
  // که خودشان schema جدا دارند، یا هر کلاینت دیگر) هم کار کند؛ فرم دیگر این فیلد را
  // رندر نمی‌کند و مقدارش را هرگز ست نمی‌کند.
  supplierId: z.string().trim().min(1, 'تأمین‌کننده نامعتبر است').optional(),
  // پیوست ۱ بند ۱-۲ (کارت اضافه‌شده): تخفیف مخصوص همین کالا — خالی یعنی از دسته ارث می‌برد
  discountPercent: z
    .number()
    .int('درصد تخفیف باید عدد صحیح باشد')
    .min(0, 'درصد تخفیف باید بین ۰ و ۱۰۰ باشد')
    .max(100, 'درصد تخفیف باید بین ۰ و ۱۰۰ باشد')
    .nullable(),
  brandName: z.string().trim().nullable().optional(),
  unit: z.string().trim().nullable().optional(),
  // فیچر «واحد واقعی اندازه‌گیری»: ارجاع به apps/bazaar/lib/units/catalog.ts. خالی/نال
  // یعنی کالا هنوز دسته‌بندی نشده — رفتارش COUNT با ضریب ۱ می‌ماند (همان امروز).
  unitCode: z
    .string()
    .trim()
    .nullable()
    .optional()
    .refine((v) => !v || isUnitCode(v), 'واحد نامعتبر است'),
  trackInventory: z.boolean(),
  // ⚠️ عمداً بدون `.min(0)` این‌جا. وقتی trackInventory خاموش است این فیلد اصلاً در فرم
  // دیده نمی‌شود (فرم به‌جایش سوییچ «موجود است» را نشان می‌دهد) — ولی مقدارش می‌تواند
  // منفی باشد چون `applyStockMove` بی‌قید‌وشرط برای هر فروش آن را کم می‌کند، حتی برای
  // کالاهایی که مدیریت موجودی‌شان خاموش است (lib/inventory/apply-stock-move.ts: «فروش
  // هرگز به‌خاطر موجودی بلاک نمی‌شود... stockQty نهایی می‌تواند منفی شود، این خطا نیست»).
  // اگر این‌جا `.min(0)` بماند، هر محصولی که این‌طور منفی شده برای همیشه غیرقابل‌ویرایش
  // می‌شود: خطا روی فیلدی می‌نشیند که اصلاً رندر نمی‌شود، submit بی‌صدا رد می‌شود، و
  // دکمهٔ ذخیره انگار هیچ کاری نمی‌کند (باگ واقعی، ۱۴۰۵/۰۶/۱۴ — گزارش سعید، تأیید شد
  // روی پروداکشن با ۳۹ محصول دارای همین ترکیب). عدم‌منفی‌بودن فقط وقتی مهم است که
  // trackInventory روشن باشد — همان‌جا در refine زیر چک می‌شود.
  stockQty: z.number().int('تعداد باید عدد صحیح باشد').nullable(),
  isAvailable: z.boolean(),
}

// ─── فاز ۲۷ کارت ۱۳ — فیلدهای اطلاعات پایه ───────────────────────────────────
//
// 🔴 این بلوک آینهٔ `app/api/products/extended-schema.ts` (کارت ۱۲) است و کارت ۱۲ حرف
// آخر را می‌زند. تست `validation.test.ts` خروجی `toProductPayload` را با همان schema
// کارت ۱۲ parse می‌کند تا اگر یکی از دو طرف تکان خورد، تست بشکند — نه فرم روی
// پروداکشن. (درون‌ریزی خودِ schema کارت ۱۲ در این فایل عمداً انجام نشده: آن schema
// پس از `.refine` یک ZodEffects است و `.extend` نمی‌پذیرد — همان یادداشت کارت ۱۲.)
const extendedFormFields = {
  type: z.enum(['GOOD', 'SERVICE'] as const),
  // فرم رشتهٔ خالی می‌دهد، API نال می‌خواهد: `validateItemCode('')` خطای «خالی یا فقط
  // فاصله» می‌دهد (lib/products/validate-item-code.ts) — تبدیل در toProductPayload.
  itemCode: z
    .string()
    .trim()
    .max(ITEM_CODE_MAX_LENGTH, `کد کالا نمی‌تواند بیش از ${ITEM_CODE_MAX_LENGTH} نویسه باشد`),
  // 🔴 nullable و **بدون** مقدار پیش‌فرض عددی: خالی = «از گروه ارث ببر»، ۰ = «صریحاً صفر»
  taxRatePercent: z
    .number()
    .int('نرخ مالیات باید عدد صحیح باشد')
    .min(0, 'نرخ مالیات نمی‌تواند منفی باشد')
    .max(100, 'نرخ مالیات نمی‌تواند بیش از ۱۰۰ باشد')
    .nullable(),
  isTaxExempt: z.boolean().nullable(),
  moadianItemId: z.string().trim(),
  minStockQty: z
    .number()
    .int('حداقل موجودی باید عدد صحیح باشد')
    .min(0, 'حداقل موجودی نمی‌تواند منفی باشد')
    .nullable(),
  note: z.string().trim(),
  shelfLifeDays: z
    .number()
    .int('مدت ماندگاری باید عدد صحیح باشد')
    .min(1, 'مدت ماندگاری باید حداقل ۱ روز باشد')
    .nullable(),
  // Q35 — فرم این را عوض نمی‌کند؛ مقدار ذخیره‌شده را دست‌نخورده حمل می‌کند
  tracingMode: z.enum(['NONE', 'BATCH', 'SERIAL'] as const),
  unitId: z.string().nullable(),
  secondaryUnitId: z.string().nullable(),
  secondaryUnitFactor: z
    .number()
    .int('ضریب واحد فرعی باید عدد صحیح باشد')
    .min(1, 'ضریب واحد فرعی باید حداقل ۱ باشد')
    .nullable(),
  imageKey: z.string().nullable(),
}

// فرم سمت کلاینت — useFieldArray برای key‌گذاری پایدار به آرایه‌ای از اشیاء نیاز دارد، نه string خام
export const productFormSchema = z
  .object({
    ...productScalarFields,
    ...extendedFormFields,
    // بارکد اینجا اختیاری است — محصولات وارد‌شده از فاکتور PDF بدون بارکد ساخته می‌شوند
    // و در «صف بارکدزنی» (/barcode-assign) تخصیص می‌گیرند، نه لزوماً از این فرم
    barcodes: z.array(z.object({ value: barcodeFieldSchema })),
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
    (data) => {
      const values = data.barcodes.map((b) => b.value)
      return new Set(values).size === values.length
    },
    { message: 'بارکدهای وارد شده تکراری‌اند', path: ['barcodes'] },
  )
  // Q27=الف — ضریب **روی کالا** برنده است، پس واحد دوم بی‌ضریب بی‌معنی است («کارتن» در
  // جدول واحد می‌تواند بی‌ضریب تعریف شده باشد و تنها عددِ معتبر همین است)
  .refine((data) => !data.secondaryUnitId || data.secondaryUnitFactor !== null, {
    message: 'برای واحد دوم، ضریب تبدیل الزامی است',
    path: ['secondaryUnitFactor'],
  })
  .refine((data) => !data.secondaryUnitId || data.secondaryUnitId !== data.unitId, {
    message: 'واحد دوم نمی‌تواند همان واحد اصلی باشد',
    path: ['secondaryUnitId'],
  })

export type ProductFormValues = z.infer<typeof productFormSchema>

export const defaultProductFormValues: ProductFormValues = {
  name: '',
  price: null,
  categoryId: '',
  discountPercent: null,
  brandName: '',
  unit: '',
  unitCode: null,
  trackInventory: false,
  stockQty: null,
  isAvailable: true,
  barcodes: [{ value: '' }],
  // فاز ۲۷ کارت ۱۳ — پیش‌فرض هر فیلد ارثی `null` است، نه ۰ (پک §۱-الف)
  type: 'GOOD',
  itemCode: '',
  taxRatePercent: null,
  isTaxExempt: null,
  moadianItemId: '',
  minStockQty: null,
  note: '',
  shelfLifeDays: null,
  tracingMode: 'NONE',
  unitId: null,
  secondaryUnitId: null,
  secondaryUnitFactor: null,
  imageKey: null,
}

/**
 * رشتهٔ خالی/فقط-فاصله ⟹ `null`. برای `itemCode` اجباری است (کارت ۱۲ رشتهٔ خالی را با
 * خطای «کد کالا نمی‌تواند خالی یا فقط فاصله باشد» رد می‌کند) و برای بقیهٔ متن‌های
 * اختیاری هم درست‌ترین شکل است: «خالی» در دیتابیس باید `NULL` باشد نه `''`.
 */
function nullIfBlank(value: string | null | undefined): string | null {
  const trimmed = value?.trim()
  return trimmed ? trimmed : null
}

/**
 * ورودی عددیِ «خالی یعنی ارثی» ⟹ `number | null`.
 *
 * 🔴 پک §۱-الف: خالی **باید** `null` شود و `0` **باید** `0` بماند. هر `Number(x) || 0`
 * یا `?? 0` این‌جا ارث‌بری گروه را برای همیشه قطع می‌کند (یک کالا با نرخ مالیات خالی
 * زیر گروه ۹٪، پس از یک ذخیرهٔ ساده، نرخ ۰ ثابت می‌گرفت).
 *
 * ارقام فارسی/عربی پذیرفته می‌شوند — فروشنده‌ای که «۹» تایپ می‌کند نباید عدد از دست
 * بدهد (همان قاعدهٔ components/quantity-input.tsx، این‌جا فقط برای عدد صحیح).
 */
export function parseNullableInt(raw: string): number | null {
  const digits = toLatinDigits(raw).replace(/[^\d]/g, '')
  if (digits === '') return null
  const parsed = Number.parseInt(digits, 10)
  return Number.isFinite(parsed) ? parsed : null
}

/**
 * برای ارسال به API — شکل ساده‌ی { name, price, ..., barcodes: string[] }.
 *
 * دو کار بیشتر از «صاف‌کردن» انجام می‌دهد:
 * ۱. رشتهٔ خالی ⟹ `null` (بالا)؛
 * ۲. Q11=ب — برای «خدمت» فیلدهای موجودی/بارکد/ردیابی **حذف** می‌شوند، نه اینکه صفر
 *    بشوند. کارت ۱۲ سمت سرور هم همین کار را می‌کند؛ این‌جا تکرارش برای این است که
 *    payload همان چیزی باشد که کاربر در فرم می‌بیند (بخش‌ها پنهان شده‌اند) و یک
 *    GOODِ دارای بارکد که به SERVICE تغییر می‌کند بارکد نامرئی نفرستد.
 */
export function toProductPayload(values: ProductFormValues) {
  const isService = values.type === 'SERVICE'
  return {
    ...values,
    brandName: nullIfBlank(values.brandName),
    unit: nullIfBlank(values.unit),
    itemCode: nullIfBlank(values.itemCode),
    moadianItemId: nullIfBlank(values.moadianItemId),
    note: nullIfBlank(values.note),
    trackInventory: isService ? false : values.trackInventory,
    stockQty: isService ? null : values.trackInventory ? values.stockQty : null,
    minStockQty: isService ? null : values.minStockQty,
    shelfLifeDays: isService ? null : values.shelfLifeDays,
    tracingMode: isService ? ('NONE' as const) : values.tracingMode,
    // ضریب بی واحد دوم بی‌معنی است — با هم پاک می‌شوند
    secondaryUnitFactor: values.secondaryUnitId ? values.secondaryUnitFactor : null,
    barcodes: isService ? [] : values.barcodes.map((b) => b.value),
  }
}

/** مقدارهای فرم از یک ردیف واقعی API — یک جا، تا فرم و تست یک تبدیل داشته باشند. */
export function productRowToFormValues(product: {
  name: string
  price: number | null
  categoryId: string
  discountPercent: number | null
  brandName: string | null
  unit: string | null
  unitCode: string | null
  trackInventory: boolean
  stockQty: number | null
  isAvailable: boolean
  barcodes: { barcode: string; kind: string }[]
  type: ItemType
  itemCode: string | null
  taxRatePercent: number | null
  isTaxExempt: boolean | null
  moadianItemId: string | null
  minStockQty: number | null
  note: string | null
  shelfLifeDays: number | null
  tracingMode: TracingMode
  unitId: string | null
  secondaryUnitId: string | null
  secondaryUnitFactor: number | null
  imageKey: string | null
}): ProductFormValues {
  return {
    name: product.name,
    price: product.price,
    categoryId: product.categoryId,
    discountPercent: product.discountPercent,
    brandName: product.brandName ?? '',
    // برچسب آزاد قدیمی و `unitCode` قدیمی در فرم **رندر نمی‌شوند** (منبع واحد از کارت
    // ۰۸ به بعد `unitId` است) ولی عیناً حمل می‌شوند تا یک ذخیرهٔ ساده دادهٔ ممیزی
    // Q24/Q39 را پاک نکند.
    unit: product.unit ?? '',
    unitCode: product.unitCode ?? null,
    trackInventory: product.trackInventory,
    stockQty: product.stockQty,
    isAvailable: product.isAvailable,
    // بارکدهای PACK/LOCAL از این فرم مدیریت نمی‌شوند — مال /barcode-assign هستند
    barcodes: product.barcodes.filter((b) => b.kind === 'UNIT').map((b) => ({ value: b.barcode })),
    type: product.type,
    itemCode: product.itemCode ?? '',
    taxRatePercent: product.taxRatePercent,
    isTaxExempt: product.isTaxExempt,
    moadianItemId: product.moadianItemId ?? '',
    minStockQty: product.minStockQty,
    note: product.note ?? '',
    shelfLifeDays: product.shelfLifeDays,
    tracingMode: product.tracingMode,
    unitId: product.unitId,
    secondaryUnitId: product.secondaryUnitId,
    secondaryUnitFactor: product.secondaryUnitFactor,
    imageKey: product.imageKey,
  }
}

export type ProductApiPayload = ReturnType<typeof toProductPayload>

// قرارداد API — بدنهٔ HTTP واقعی، barcodes به شکل ساده‌ی string[] (نه {value} مثل فرم)
//
// ⚠️ فاز ۲۷ کارت ۱۲ قرارداد واقعی `/api/products` را به
// `app/api/products/extended-schema.ts` برد (`extendedProductApiSchema`) و همان حرف آخر
// است. این schema فقط برای سازگاری کلاینت‌های قدیمی مانده و فیلدهای اطلاعات پایه را
// نمی‌شناسد — برای ارزیابی بدنهٔ واقعی از schema کارت ۱۲ استفاده کن، نه از این.
export const productApiSchema = z
  .object({
    ...productScalarFields,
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

export type ProductApiInput = z.infer<typeof productApiSchema>
