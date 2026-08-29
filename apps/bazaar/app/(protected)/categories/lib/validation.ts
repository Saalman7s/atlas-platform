// Source: apps/bazaar/app/products/lib/validation.ts (همان ساختار: فرم + قرارداد API جدا)
import { z } from 'zod'

// فاز ۴ بند ۳ و ۵: skuPrefix/numericCode روی دسته — از نام حدس زده نمی‌شوند، انتخاب
// انسانی و قابل‌ویرایش‌اند (docs/bazaar/features/suppliers-and-settlement.md بند ۳)
const categoryScalarFields = {
  name: z.string().trim().min(1, 'نام دسته‌بندی الزامی است'),
  parentId: z.string().trim().min(1).nullable().optional(),
  skuPrefix: z.string().trim().min(1, 'پیشوند SKU الزامی است').max(20, 'پیشوند SKU خیلی طولانی است'),
  numericCode: z
    .number()
    .int('کد عددی باید عدد صحیح باشد')
    .min(0, 'کد عددی باید بین ۰۰ و ۹۹ باشد')
    .max(99, 'کد عددی باید بین ۰۰ و ۹۹ باشد'),
  // پیوست ۱ بند ۱-۲ (بازنویسی ۱۴۰۵/۰۶/۰۷): تخفیف فروشگاهی روی دسته — مستقل از طرح شرکت پشتیبان
  discountPercent: z
    .number()
    .int('درصد تخفیف باید عدد صحیح باشد')
    .min(0, 'درصد تخفیف باید بین ۰ و ۱۰۰ باشد')
    .max(100, 'درصد تخفیف باید بین ۰ و ۱۰۰ باشد'),
}

export const categoryFormSchema = z.object(categoryScalarFields)
export type CategoryFormValues = z.infer<typeof categoryFormSchema>

export const defaultCategoryFormValues: CategoryFormValues = {
  name: '',
  parentId: null,
  skuPrefix: '',
  numericCode: 0,
  discountPercent: 0,
}

export function toCategoryPayload(values: CategoryFormValues) {
  return {
    name: values.name,
    parentId: values.parentId || null,
    skuPrefix: values.skuPrefix,
    numericCode: values.numericCode,
    discountPercent: values.discountPercent,
  }
}

export type CategoryApiPayload = ReturnType<typeof toCategoryPayload>

export const categoryApiSchema = z.object(categoryScalarFields)
export type CategoryApiInput = z.infer<typeof categoryApiSchema>
