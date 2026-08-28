// Source: apps/bazaar/app/categories/lib/validation.ts (همان ساختار، بدون parentId)
import { z } from 'zod'

const brandScalarFields = {
  name: z.string().trim().min(1, 'نام برند الزامی است'),
}

export const brandFormSchema = z.object(brandScalarFields)
export type BrandFormValues = z.infer<typeof brandFormSchema>

export const defaultBrandFormValues: BrandFormValues = {
  name: '',
}

export function toBrandPayload(values: BrandFormValues) {
  return { name: values.name }
}

export type BrandApiPayload = ReturnType<typeof toBrandPayload>

export const brandApiSchema = z.object(brandScalarFields)
export type BrandApiInput = z.infer<typeof brandApiSchema>
