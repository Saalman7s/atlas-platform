import { z } from 'zod'
import { isValidBarcode } from '@atlas/persian-text'

export const barcodeFieldSchema = z
  .string()
  .min(1, 'بارکد نمی‌تواند خالی باشد')
  .refine((v) => isValidBarcode(v), 'بارکد نامعتبر است (باید ۸ تا ۳۰ رقم باشد)')

const productScalarFields = {
  name: z.string().trim().min(1, 'نام محصول الزامی است'),
  price: z.number().int('قیمت باید عدد صحیح باشد').min(0, 'قیمت نمی‌تواند منفی باشد').nullable(),
  // فاز ۴ بند ۲: دسته‌بندی و تأمین‌کننده اجباری شدند — categoryName متنی جای خود را به
  // categoryId واقعی داد (فقط منبع backfill قدیمی روی مدل باقی مانده، در فرم استفاده نمی‌شود)
  categoryId: z.string().trim().min(1, 'دسته‌بندی الزامی است'),
  supplierId: z.string().trim().min(1, 'تأمین‌کننده الزامی است'),
  // پیوست ۱ بند ۱-۲ (کارت اضافه‌شده): تخفیف مخصوص همین کالا — خالی یعنی از دسته ارث می‌برد
  discountPercent: z
    .number()
    .int('درصد تخفیف باید عدد صحیح باشد')
    .min(0, 'درصد تخفیف باید بین ۰ و ۱۰۰ باشد')
    .max(100, 'درصد تخفیف باید بین ۰ و ۱۰۰ باشد')
    .nullable(),
  brandName: z.string().trim().nullable().optional(),
  unit: z.string().trim().nullable().optional(),
  trackInventory: z.boolean(),
  stockQty: z.number().int('تعداد باید عدد صحیح باشد').min(0, 'تعداد نمی‌تواند منفی باشد').nullable(),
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
  supplierId: '',
  discountPercent: null,
  brandName: '',
  unit: '',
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
  .refine(
    (data) => new Set(data.barcodes).size === data.barcodes.length,
    { message: 'بارکدهای وارد شده تکراری‌اند', path: ['barcodes'] },
  )

export type ProductApiInput = z.infer<typeof productApiSchema>
