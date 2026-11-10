// Source: apps/bazaar/app/categories/lib/validation.ts (همان ساختار، بدون parentId)
// Q8=ب — برند کامل: کد، فعال/غیرفعال، لوگو، یادداشت
import { z } from 'zod'

const brandScalarFields = {
  name: z.string().trim().min(1, 'نام برند الزامی است'),
  code: z.string().trim().max(50, 'کد نباید بیشتر از ۵۰ کاراکتر باشد').optional(),
  isActive: z.boolean().optional(),
  note: z.string().trim().max(500, 'یادداشت نباید بیشتر از ۵۰۰ کاراکتر باشد').optional(),
  // logoKey عمداً غایب است — فقط از POST|DELETE /api/brands/[id]/logo نوشته می‌شود
}

export const brandFormSchema = z.object(brandScalarFields)
export type BrandFormValues = z.infer<typeof brandFormSchema>

export const defaultBrandFormValues: BrandFormValues = {
  name: '',
  code: '',
  isActive: true,
  note: '',
}

export function toBrandPayload(values: BrandFormValues) {
  return {
    name: values.name,
    code: values.code || undefined,
    isActive: values.isActive,
    note: values.note || undefined,
  }
}

export type BrandApiPayload = ReturnType<typeof toBrandPayload>

export const brandApiSchema = z.object(brandScalarFields)
export type BrandApiInput = z.infer<typeof brandApiSchema>
