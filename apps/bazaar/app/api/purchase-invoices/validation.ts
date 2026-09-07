// فاز ۱۷ گام ۱ — اعتبارسنجی فاکتور خرید. الگو: app/api/invoices/validation.ts
import { z } from 'zod'

export const purchaseItemInputSchema = z.object({
  productId: z.string().min(1, 'شناسهٔ کالا الزامی است'),
  // فیچر «واحد واقعی اندازه‌گیری»: مقدار نسبت به واحد نمایش خودِ محصول است و می‌تواند
  // اعشاری باشد (۱۴٫۲۳۵ کیلوگرم). صحیح‌بودن/رقم اعشار مجاز به بُعد محصول بستگی دارد
  // که این‌جا (بدون دیتابیس) معلوم نیست — اعتبارسنجی دقیقش در route با
  // apps/bazaar/lib/units/convert-request-qty.ts انجام می‌شود.
  qty: z.number().positive('مقدار باید بزرگ‌تر از صفر باشد'),
  // ⚠️ برخلاف فاکتور فروش، قیمت **از کلاینت** می‌آید و باید بیاید: قیمت خرید همان چیزی
  // است که روی کاغذ فاکتور فروشنده نوشته، نه عددی که سیستم بداند.
  unitPrice: z.number().int('قیمت باید عدد صحیح باشد').min(0, 'قیمت نمی‌تواند منفی باشد'),
  discountAmount: z.number().int().min(0, 'تخفیف نمی‌تواند منفی باشد').optional(),
})

/**
 * فاز ۱۷ گام ۳ بخش الف — ردیف هزینهٔ پویا روی خودِ فاکتور.
 *
 * پیش‌فرض این سند «حمل و نقل» است و کاربر می‌تواند ردیف دلخواه اضافه کند. هر ردیف یک
 * `ExpenseDoc` با `kind = PRODUCT_COST` می‌شود که ۱۰۰٪ به همین فاکتور تخصیص می‌خورد —
 * نه یک مکانیزم ذخیره‌سازی موازی (`lib/costing/expense-lines.ts`).
 *
 * `expenseCategoryId` برای دستهٔ موجود، `categoryName` برای «فیلد جدید». یکی از این دو
 * باید بیاید؛ اعتبارسنجی دقیقش سمت سرور است چون به دیتابیس نیاز دارد.
 */
export const expenseLineInputSchema = z.object({
  expenseCategoryId: z.string().trim().nullable().optional(),
  categoryName: z.string().trim().max(120, 'نام ردیف هزینه بیش از حد بلند است').nullable().optional(),
  /**
   * مرحلهٔ دستهٔ تازه — فقط مرحله‌هایی که وارد بهای تمام‌شده می‌شوند. یک سند تولید
   * می‌تواند هم‌زمان ردیف «اجرت» (PRODUCTION) و «ظرف»/«لیبل» (PACKAGING) داشته باشد.
   */
  categoryStage: z.enum(['PURCHASE', 'PRODUCTION', 'PACKAGING']).nullable().optional(),
  title: z.string().trim().max(200).nullable().optional(),
  amount: z
    .number()
    .int('مبلغ هزینه باید عدد صحیح باشد')
    .min(1, 'مبلغ ردیف هزینه باید بزرگ‌تر از صفر باشد'),
  note: z.string().trim().max(500).nullable().optional(),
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
  /**
   * ردیف‌های هزینهٔ روی خودِ این فاکتور. نبودنش یعنی «دست نزن»؛ آرایهٔ خالی یعنی
   * «همه را پاک کن» — این دو عمداً فرق دارند، چون فرم ویرایش می‌تواند فقط اقلام را
   * بفرستد بدون آنکه بخواهد ردیف‌های هزینه را دور بریزد.
   */
  expenseLines: z.array(expenseLineInputSchema).optional(),
})

export const purchaseInvoiceUpdateSchema = purchaseInvoiceCreateSchema.partial().extend({
  items: z.array(purchaseItemInputSchema).min(1, 'حداقل یک قلم لازم است').optional(),
})

export const purchaseInvoiceStatusValues = ['DRAFT', 'CONFIRMED', 'CANCELLED'] as const
export type PurchaseInvoiceStatusValue = (typeof purchaseInvoiceStatusValues)[number]
