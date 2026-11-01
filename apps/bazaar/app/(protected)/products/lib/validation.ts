import { z } from 'zod'
import { isValidBarcode } from '@atlas/persian-text'
import { isUnitCode } from '@/lib/units/catalog'

export const barcodeFieldSchema = z
  .string()
  .min(1, 'بارکد نمی‌تواند خالی باشد')
  .refine((v) => isValidBarcode(v), 'بارکد نامعتبر است (باید ۸ تا ۳۰ رقم باشد)')

const productScalarFields = {
  name: z.string().trim().min(1, 'نام محصول الزامی است'),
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

// فرم سمت کلاینت — useFieldArray برای key‌گذاری پایدار به آرایه‌ای از اشیاء نیاز دارد، نه string خام
export const productFormSchema = z
  .object({
    ...productScalarFields,
    // بارکد اینجا اختیاری است — محصولات وارد‌شده از فاکتور PDF بدون بارکد ساخته می‌شوند
    // و در «صف بارکدزنی» (/barcode-assign) تخصیص می‌گیرند، نه لزوماً از این فرم
    barcodes: z.array(z.object({ value: barcodeFieldSchema })),
  })
  .refine((data) => !data.trackInventory || data.stockQty !== null, {
    message: 'برای محصولات دارای مدیریت موجودی، تعداد الزامی است',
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
}

/** برای ارسال به API — شکل ساده‌ی { name, price, ..., barcodes: string[] } */
export function toProductPayload(values: ProductFormValues) {
  return {
    ...values,
    brandName: values.brandName || null,
    unit: values.unit || null,
    barcodes: values.barcodes.map((b) => b.value),
  }
}

export type ProductApiPayload = ReturnType<typeof toProductPayload>

// قرارداد API — بدنهٔ HTTP واقعی، barcodes به شکل ساده‌ی string[] (نه {value} مثل فرم)
export const productApiSchema = z
  .object({
    ...productScalarFields,
    barcodes: z.array(barcodeFieldSchema),
  })
  .refine((data) => !data.trackInventory || data.stockQty !== null, {
    message: 'برای محصولات دارای مدیریت موجودی، تعداد الزامی است',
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
