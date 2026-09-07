// Source: apps/bazaar/app/(protected)/categories/lib/validation.ts (همان ساختار: فرم + قرارداد API جدا)
import { z } from 'zod'

const supplierScalarFields = {
  name: z.string().trim().min(1, 'نام تأمین‌کننده الزامی است'),
  phone: z.string().trim().max(30, 'شمارهٔ تلفن خیلی طولانی است').nullable().optional(),
  address: z.string().trim().max(500, 'آدرس خیلی طولانی است').nullable().optional(),
  // ⚠️ فقط ADMIN می‌بیند/ویرایش می‌کند — کل مسیر API با requireAdmin گیت شده
  bankAccount: z.string().trim().max(50, 'شمارهٔ شبا/حساب خیلی طولانی است').nullable().optional(),
  contactPerson: z.string().trim().max(100, 'نام شخص رابط خیلی طولانی است').nullable().optional(),
  note: z.string().trim().max(1000, 'یادداشت خیلی طولانی است').nullable().optional(),
}

export const supplierFormSchema = z.object(supplierScalarFields)
export type SupplierFormValues = z.infer<typeof supplierFormSchema>

export const defaultSupplierFormValues: SupplierFormValues = {
  name: '',
  phone: null,
  address: null,
  bankAccount: null,
  contactPerson: null,
  note: null,
}

export function toSupplierPayload(values: SupplierFormValues) {
  return {
    name: values.name,
    phone: values.phone || null,
    address: values.address || null,
    bankAccount: values.bankAccount || null,
    contactPerson: values.contactPerson || null,
    note: values.note || null,
  }
}

export type SupplierApiPayload = ReturnType<typeof toSupplierPayload>

// PATCH — همه‌چیز اختیاری (به‌جز نام اگر بفرستی نباید خالی باشد)، + isActive برای
// غیرفعال‌سازی. برخلاف دسته‌بندی، این یک partial update واقعی است: هم فرم ویرایش
// کامل از آن استفاده می‌کند، هم سوییچ سریع فعال/غیرفعال در فهرست (فقط `isActive`).
export const supplierUpdateSchema = z.object({
  ...supplierScalarFields,
  name: supplierScalarFields.name.optional(),
  isActive: z.boolean().optional(),
})
export type SupplierUpdateInput = z.infer<typeof supplierUpdateSchema>
