// Source: apps/bazaar/app/products/lib/validation.ts (همان ساختار: فرم + قرارداد API جدا)
import { z } from 'zod'

const categoryScalarFields = {
  name: z.string().trim().min(1, 'نام دسته‌بندی الزامی است'),
  parentId: z.string().trim().min(1).nullable().optional(),
}

export const categoryFormSchema = z.object(categoryScalarFields)
export type CategoryFormValues = z.infer<typeof categoryFormSchema>

export const defaultCategoryFormValues: CategoryFormValues = {
  name: '',
  parentId: null,
}

export function toCategoryPayload(values: CategoryFormValues) {
  return {
    name: values.name,
    parentId: values.parentId || null,
  }
}

export type CategoryApiPayload = ReturnType<typeof toCategoryPayload>

export const categoryApiSchema = z.object(categoryScalarFields)
export type CategoryApiInput = z.infer<typeof categoryApiSchema>
