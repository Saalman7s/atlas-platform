// Source: apps/bazaar/app/(protected)/accounting/books/lib/validation.ts (همان ساختار)
// ت۲۴: مرکز هزینه دادهٔ پایه است — bookSetId ندارد.
// ت۴ گام ۱: کد با ارقام لاتین — نرمال‌سازی در مرز API انجام می‌شود.
import { z } from 'zod'

// فرم: isActive غیراختیاری است چون Switch همیشه مقدار می‌دهد (مشابه books — isOfficial: z.boolean())
export const costCenterFormSchema = z.object({
  code: z.string().trim().min(1, 'کد مرکز هزینه الزامی است').max(30, 'کد مرکز هزینه خیلی طولانی است'),
  name: z.string().trim().min(1, 'نام مرکز هزینه الزامی است').max(200, 'نام مرکز هزینه خیلی طولانی است'),
  parentId: z.string().uuid('شناسهٔ والد نامعتبر است').nullable().optional(),
  description: z.string().trim().max(500, 'توضیحات خیلی طولانی است').nullable().optional(),
  isActive: z.boolean(),
})
export type CostCenterFormValues = z.infer<typeof costCenterFormSchema>

export const defaultCostCenterFormValues: CostCenterFormValues = {
  code: '',
  name: '',
  parentId: null,
  description: null,
  isActive: true,
}

export function toCostCenterPayload(values: CostCenterFormValues) {
  return {
    code: values.code,
    name: values.name,
    parentId: values.parentId ?? null,
    description: values.description ?? null,
    isActive: values.isActive,
  }
}

export type CostCenterFormPayload = ReturnType<typeof toCostCenterPayload>

// قرارداد POST /api/cost-centers
export const costCenterApiSchema = z.object({
  code: z.string().trim().min(1, 'کد مرکز هزینه الزامی است').max(30, 'کد مرکز هزینه خیلی طولانی است'),
  name: z.string().trim().min(1, 'نام مرکز هزینه الزامی است').max(200, 'نام مرکز هزینه خیلی طولانی است'),
  parentId: z.string().uuid('شناسهٔ والد نامعتبر است').nullable().optional(),
  description: z.string().trim().max(500).nullable().optional(),
  isActive: z.boolean().optional().default(true),
})
export type CostCenterApiInput = z.infer<typeof costCenterApiSchema>

// قرارداد PATCH /api/cost-centers/[id] — همهٔ فیلدها اختیاری
export const costCenterPatchSchema = z.object({
  code: z.string().trim().min(1).max(30).optional(),
  name: z.string().trim().min(1).max(200).optional(),
  parentId: z.string().uuid().nullable().optional(),
  description: z.string().trim().max(500).nullable().optional(),
  isActive: z.boolean().optional(),
})
