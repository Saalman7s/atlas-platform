// فاز ۱۷ گام ۱ — اعتبارسنجی فاکتور خرید. الگو: app/api/invoices/validation.ts
import { z } from 'zod'

export const purchaseItemInputSchema = z.object({
  productId: z.string().min(1, 'شناسهٔ کالا الزامی است'),
  qty: z.number().int('تعداد باید عدد صحیح باشد').min(1, 'تعداد باید حداقل ۱ باشد'),
  // ⚠️ برخلاف فاکتور فروش، قیمت **از کلاینت** می‌آید و باید بیاید: قیمت خرید همان چیزی
  // است که روی کاغذ فاکتور فروشنده نوشته، نه عددی که سیستم بداند.
  unitPrice: z.number().int('قیمت باید عدد صحیح باشد').min(0, 'قیمت نمی‌تواند منفی باشد'),
  discountAmount: z.number().int().min(0, 'تخفیف نمی‌تواند منفی باشد').optional(),
})

export const purchaseInvoiceCreateSchema = z.object({
  supplierId: z.string().min(1, 'تأمین‌کننده الزامی است'),
  supplierNumber: z.string().trim().nullable().optional(),
  // YYYY-MM-DD — خروجی JalaliDatePicker
  invoiceDate: z.string().min(1, 'تاریخ فاکتور الزامی است'),
  /**
   * مهلت تسویهٔ **مانده**. عمداً به هیچ «نوع فاکتور»ی گره نخورده — `paymentTerm` در
   * اصلاح ۱۴۰۵/۰۶/۱۴ حذف شد چون فاکتور می‌تواند هم‌زمان بخشی نقد و بخشی اعتباری باشد.
   */
  dueDate: z.string().nullable().optional(),
  /** تخفیف روی کل فاکتور — سمت سرور به نسبت بین اقلام سرشکن می‌شود (بند «ناوردا» در route) */
  discount: z.number().int().min(0, 'تخفیف نمی‌تواند منفی باشد').optional(),
  note: z.string().trim().nullable().optional(),
  items: z.array(purchaseItemInputSchema).min(1, 'حداقل یک قلم لازم است'),
})

export const purchaseInvoiceUpdateSchema = purchaseInvoiceCreateSchema.partial().extend({
  items: z.array(purchaseItemInputSchema).min(1, 'حداقل یک قلم لازم است').optional(),
})

export const purchaseInvoiceStatusValues = ['DRAFT', 'CONFIRMED', 'CANCELLED'] as const
export type PurchaseInvoiceStatusValue = (typeof purchaseInvoiceStatusValues)[number]
