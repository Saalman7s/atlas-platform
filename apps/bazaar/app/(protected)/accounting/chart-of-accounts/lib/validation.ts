// فاز ۲۴ گام ۱ / کارت ۵ — قرارداد فرم و API برای سرفصل حساب‌ها.
// الگو: apps/bazaar/app/(protected)/categories/lib/validation.ts (فرم + قرارداد API جدا).
import { z } from 'zod'
import type { ChartVariantKey } from '@/lib/accounting/types'

const accountScalarFields = {
  // نرمال‌سازی ارقام فارسی→لاتین در مرز API انجام می‌شود (ت۴)، نه اینجا — این فقط
  // «رشتهٔ خالی نیست» را رد می‌کند، طول/الگو کار inferLevelFromCode/validateAccountCode است.
  code: z.string().trim().min(1, 'کد حساب الزامی است'),
  name: z.string().trim().min(1, 'نام حساب الزامی است'),
  nature: z.enum(['NONE', 'DEBIT', 'CREDIT', 'STRICT_DEBIT', 'STRICT_CREDIT'], {
    message: 'ماهیت حساب را انتخاب کنید',
  }),
  parentId: z.string().trim().min(1).nullable().optional(),
  description: z.string().trim().max(500, 'توضیحات خیلی طولانی است').nullable().optional(),
  // فقط برای سطح معین معنا دارد (ت۶) — سرور برای سطوح دیگر نادیده می‌گیرد.
  bindings: z
    .array(
      z.object({
        subsidiaryTypeId: z.string().trim().min(1),
        isRequired: z.boolean(),
      }),
    )
    .optional(),
}

export const accountFormSchema = z.object(accountScalarFields)
export type AccountFormValues = z.infer<typeof accountFormSchema>

export const defaultAccountFormValues: AccountFormValues = {
  code: '',
  name: '',
  nature: 'NONE',
  parentId: null,
  description: '',
  bindings: [],
}

export function toAccountPayload(values: AccountFormValues) {
  return {
    code: values.code,
    name: values.name,
    nature: values.nature,
    parentId: values.parentId || null,
    description: values.description?.trim() ? values.description.trim() : null,
    bindings: values.bindings ?? [],
  }
}

export type AccountApiPayload = ReturnType<typeof toAccountPayload>

export const accountApiSchema = z.object(accountScalarFields)
export type AccountApiInput = z.infer<typeof accountApiSchema>

const CHART_VARIANT_KEYS: readonly ChartVariantKey[] = ['RETAIL', 'TRADING', 'MANUFACTURING', 'IRAN_STANDARD']

export const defaultChartRequestSchema = z.object({
  variant: z.enum(CHART_VARIANT_KEYS as [ChartVariantKey, ...ChartVariantKey[]], {
    message: 'نسخهٔ کدینگ نامعتبر است',
  }),
})

export const subsidiaryTypeApiSchema = z.object({
  name: z.string().trim().min(1, 'نام بُعد تفصیلی الزامی است').max(60, 'نام خیلی طولانی است'),
  // کلید پایدار داخلی — از نام مشتق می‌شود اگر کاربر ندهد (شبیهِ slugify دسته‌بندی‌ها ولی
  // بدون محدودیت ASCII چون کلید تفصیلی برخلاف slug مسیر در URL نمی‌نشیند).
  key: z.string().trim().min(1).max(40).optional(),
})
export type SubsidiaryTypeApiInput = z.infer<typeof subsidiaryTypeApiSchema>
