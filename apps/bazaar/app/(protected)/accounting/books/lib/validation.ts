// Source: apps/bazaar/app/(protected)/brands/lib/validation.ts (همان ساختار — بدون درخت)
import { z } from 'zod'

// ت۲ در docs/bazaar/tasks/phase-24/PACK.md: رسمی/غیررسمی یک Boolean روی BookSet است،
// نه enum دو‌مقداری — تعداد دفتر محدود به دو نمی‌شود.
const bookSetScalarFields = {
  code: z.string().trim().min(1, 'کد دفتر الزامی است').max(30, 'کد دفتر خیلی طولانی است'),
  name: z.string().trim().min(1, 'نام دفتر الزامی است'),
  isOfficial: z.boolean(),
  note: z.string().trim().max(500, 'یادداشت خیلی طولانی است').nullable().optional(),
}

export const bookSetFormSchema = z.object(bookSetScalarFields)
export type BookSetFormValues = z.infer<typeof bookSetFormSchema>

export const defaultBookSetFormValues: BookSetFormValues = {
  code: '',
  name: '',
  isOfficial: false,
  note: null,
}

export function toBookSetPayload(values: BookSetFormValues) {
  return {
    code: values.code,
    name: values.name,
    isOfficial: values.isOfficial,
    note: values.note || null,
  }
}

export type BookSetFormPayload = ReturnType<typeof toBookSetPayload>

// قرارداد POST /api/book-sets — همان فیلدهای فرم + isDefault اختیاری (سرور برای اولین
// دفتر سازمان صرف‌نظر از این مقدار isDefault را true می‌کند، «مهم #۲» در pack).
export const bookSetApiSchema = z.object({
  ...bookSetScalarFields,
  isDefault: z.boolean().optional().default(false),
})
export type BookSetApiInput = z.infer<typeof bookSetApiSchema>
