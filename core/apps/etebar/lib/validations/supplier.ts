import { z } from 'zod'

export const supplierFormSchema = z.object({
  name: z.string().min(2, 'نام حداقل ۲ کاراکتر'),
  code: z.string().min(2, 'کد حداقل ۲ کاراکتر').max(20, 'کد حداکثر ۲۰ کاراکتر'),
  ownerName: z.string().optional().or(z.literal('')),
  category: z.string().min(1, 'دسته‌بندی الزامی است'),
  phone: z.string().optional().or(z.literal('')),
  mobile: z.string().optional().or(z.literal('')),
  address: z.string().optional().or(z.literal('')),
  city: z.string().optional().or(z.literal('')),
  province: z.string().optional().or(z.literal('')),
  commissionRate: z.number().min(0, 'کمیسیون نمی‌تواند منفی باشد').max(100, 'کمیسیون حداکثر ۱۰۰٪').default(0),
  isActive: z.boolean().default(true),
})

export type SupplierFormValues = z.infer<typeof supplierFormSchema>
