// شکل داده بر اساس تعریف فاز ۱ در docs/bazaar/PLAN.md — Invoice(status: DRAFT|CONFIRMED|CANCELLED)
// + InvoiceItem(productId, barcodeScanned?, unitPrice, qty, lineTotal). unitPrice/productName
// هرگز از کلاینت پذیرفته نمی‌شوند؛ فقط برای اعتبارسنجی qty/productId/barcodeScanned استفاده می‌شود.
// فاز ۱۹ پ۳ کارت ۱۷ (ق۱۱): `isFreebie` استثنای عمدی همین قاعده است — تنها فیلد قیمتی‌ای
// که از کلاینت پذیرفته می‌شود، و آن هم خودِ قیمت نیست، یک boolean در سطح قلم است؛ قیمت
// صفر را خودِ route از آن می‌سازد، نه کلاینت. گیت نقش مدیر همین‌جا رد نمی‌شود — روی boolean
// تنها نمی‌شود فهمید کاربر کیست، آن بررسی در route.ts است.
import { z } from 'zod'

export const invoiceItemInputSchema = z.object({
  productId: z.string().min(1, 'شناسهٔ محصول الزامی است'),
  qty: z.number().int('تعداد باید عدد صحیح باشد').min(1, 'تعداد باید حداقل ۱ باشد'),
  barcodeScanned: z.string().trim().nullable().optional(),
  isFreebie: z.boolean().optional(),
})

export const invoiceCreateSchema = z.object({
  status: z.enum(['DRAFT', 'CONFIRMED']),
  exhibitionId: z.string().trim().nullable().optional(),
  customerName: z.string().trim().nullable().optional(),
  customerPhone: z.string().trim().nullable().optional(),
  discount: z.number().int('تخفیف باید عدد صحیح باشد').min(0, 'تخفیف نمی‌تواند منفی باشد').optional(),
  // تقسیم پرداخت با شرکت پشتیبان (فاز ۳ بخش ب) — هر دو اختیاری‌اند و فقط وقتی فاکتور
  // مستقیم CONFIRMED ثبت شود اثر دارند (بند ب-۳: فقط فاکتور CONFIRMED سقف مصرف می‌کند)
  sponsorCompanyId: z.string().trim().nullable().optional(),
  nationalId: z.string().trim().nullable().optional(),
  items: z.array(invoiceItemInputSchema).min(1, 'حداقل یک قلم لازم است'),
})

export type InvoiceCreateInput = z.infer<typeof invoiceCreateSchema>

export const invoiceStatusValues = ['DRAFT', 'CONFIRMED', 'CANCELLED'] as const
export type InvoiceStatusValue = (typeof invoiceStatusValues)[number]
