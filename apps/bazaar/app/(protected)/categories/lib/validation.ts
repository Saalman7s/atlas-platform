// Source: apps/bazaar/app/products/lib/validation.ts (همان ساختار: فرم + قرارداد API جدا)
import { z } from 'zod'

// فاز ۴ بند ۳ و ۵: skuPrefix/numericCode روی دسته — از نام حدس زده نمی‌شوند، انتخاب
// انسانی و قابل‌ویرایش‌اند (docs/bazaar/features/suppliers-and-settlement.md بند ۳)
// Q6=الف+ب: هر دو اختیاری — گروهی که «گروه کددار» نیست پیشوند ندارد.
const categoryScalarFields = {
  name: z.string().trim().min(1, 'نام دسته‌بندی الزامی است'),
  parentId: z.string().trim().min(1).nullable().optional(),
  // Q6=الف+ب: nullable — پیشوند/کد از نزدیک‌ترین گروه کددار بالادست به ارث می‌رسد وقتی خالی
  skuPrefix: z
    .string()
    .trim()
    .min(1, 'پیشوند SKU نمی‌تواند خالی باشد (یا کاملاً پاک کنید)')
    .max(20, 'پیشوند SKU خیلی طولانی است')
    .nullable()
    .optional(),
  numericCode: z
    .number()
    .int('کد عددی باید عدد صحیح باشد')
    .min(0, 'کد عددی باید بین ۰۰ و ۹۹ باشد')
    .max(99, 'کد عددی باید بین ۰۰ و ۹۹ باشد')
    .nullable()
    .optional(),
  // ⚠️ null ≠ 0: null یعنی «از گروه/سازمان بالادست ارث ببر»، 0 یعنی «عمداً صفر».
  // ادغام با ?? انجام می‌شود نه || — این تفاوت در pricing-settings.ts رعایت می‌شود.
  discountPercent: z
    .number()
    .int('درصد تخفیف باید عدد صحیح باشد')
    .min(0, 'درصد تخفیف باید بین ۰ و ۱۰۰ باشد')
    .max(100, 'درصد تخفیف باید بین ۰ و ۱۰۰ باشد')
    .nullable()
    .optional(),
  taxRatePercent: z
    .number()
    .int('نرخ مالیات باید عدد صحیح باشد')
    .min(0, 'نرخ مالیات باید بین ۰ و ۱۰۰ باشد')
    .max(100, 'نرخ مالیات باید بین ۰ و ۱۰۰ باشد')
    .nullable()
    .optional(),
  minStockQty: z
    .number()
    .int('حداقل موجودی باید عدد صحیح باشد')
    .min(0, 'حداقل موجودی نمی‌تواند منفی باشد')
    .nullable()
    .optional(),
  // ─── فاز ۱۷ بخش ج: override قاعدهٔ قیمت فروش به‌ازای دسته ────────────────────
  // ⚠️ هر چهارتا nullable، و `null` با `0` **یکی نیست**: `null` یعنی «از تنظیمات
  // سازمان ارث ببر»، `0` یعنی «عمداً صفر». ادغامشان در
  // `lib/pricing/pricing-settings.ts` با `??` انجام می‌شود نه `||`.
  pricingMarkupPercent: z
    .number()
    .int('ضریب باید عدد صحیح باشد (درصد)')
    .min(0, 'ضریب نمی‌تواند منفی باشد')
    .max(1000, 'ضریب بیش از حد بزرگ است — عدد به درصد وارد می‌شود، ۱۶۰ یعنی ۱.۶ برابر')
    .nullable()
    .optional(),
  pricingThreshold: z
    .number()
    .int('آستانه باید عدد صحیح باشد')
    .min(0, 'آستانه نمی‌تواند منفی باشد')
    .nullable()
    .optional(),
  pricingStepBelow: z
    .number()
    .int('پلهٔ گرد کردن باید عدد صحیح باشد')
    .min(0, 'پلهٔ گرد کردن نمی‌تواند منفی باشد')
    .nullable()
    .optional(),
  pricingStepAtOrAbove: z
    .number()
    .int('پلهٔ گرد کردن باید عدد صحیح باشد')
    .min(0, 'پلهٔ گرد کردن نمی‌تواند منفی باشد')
    .nullable()
    .optional(),
}

export const categoryFormSchema = z.object(categoryScalarFields)
export type CategoryFormValues = z.infer<typeof categoryFormSchema>

export const defaultCategoryFormValues: CategoryFormValues = {
  name: '',
  parentId: null,
  skuPrefix: null,
  numericCode: null,
  discountPercent: null,
  taxRatePercent: null,
  minStockQty: null,
  pricingMarkupPercent: null,
  pricingThreshold: null,
  pricingStepBelow: null,
  pricingStepAtOrAbove: null,
}

/**
 * تبدیل مقادیر فرم به payload API.
 * 🔴 null ≠ 0: فیلد خالی‌شده باید null ارسال شود، نه 0.
 * هر جایی که کاربر فیلد عددی را خالی می‌کند، Controller.onChange باید null برگرداند
 * (نه صفر). این تابع آن قرارداد را تضمین می‌کند — با ?? null صریح.
 */
export function toCategoryPayload(values: CategoryFormValues) {
  return {
    name: values.name,
    parentId: values.parentId || null,
    skuPrefix: values.skuPrefix || null,
    numericCode: values.numericCode ?? null,
    discountPercent: values.discountPercent ?? null,
    taxRatePercent: values.taxRatePercent ?? null,
    minStockQty: values.minStockQty ?? null,
    pricingMarkupPercent: values.pricingMarkupPercent ?? null,
    pricingThreshold: values.pricingThreshold ?? null,
    pricingStepBelow: values.pricingStepBelow ?? null,
    pricingStepAtOrAbove: values.pricingStepAtOrAbove ?? null,
  }
}

export type CategoryApiPayload = ReturnType<typeof toCategoryPayload>

export const categoryApiSchema = z.object(categoryScalarFields)
export type CategoryApiInput = z.infer<typeof categoryApiSchema>

/**
 * تبدیل مقدار input خام (string یا خالی) به عدد یا null.
 * 🔴 خالی → null (نه 0): قرارداد «null = ارث‌بری از بالادست» حفظ شود.
 */
export function parseNullableInt(raw: string): number | null {
  if (raw.trim() === '') return null
  const n = parseInt(raw, 10)
  return isNaN(n) ? null : n
}
