// فاز ۲۴ گام ۲ / کارت ۱۵ — اعتبارسنجی درخواست‌های API سند حسابداری.
// spec: docs/bazaar/features/accounting-suite.md بخش ۲-۲ · docs/bazaar/tasks/phase-24/STEP-2-PACK.md (کارت ۱۵)
//
// الگو: apps/bazaar/app/api/purchase-invoices/validation.ts (zod در همین پوشهٔ api، نه
// در lib/ — این کارت هیچ فایل lib/ را عوض نمی‌کند).
//
// ت۱۸ + ت۳۱: مبلغ‌ها bigint و واحدشان ریال است. zod به‌خودی‌خود bigint اعتبارسنجی
// نمی‌کند مگر با transform صریح — rialAmountSchema هم عدد (number) و هم رشتهٔ رقمی را
// می‌پذیرد (رشته برای مبالغ بزرگ‌تر از Number.MAX_SAFE_INTEGER که در ریال بعید نیست) و
// bigint برمی‌گرداند. 🔴 ت۳۲: هیچ‌جا لیترال bigint (`100n`) نوشته نشده — همه‌جا
// `BigInt(...)`.
import { z } from 'zod'
import { jalaliToIso } from '@atlas/persian-date'

const rialAmountSchema = z.union([z.number(), z.string()]).transform((val, ctx) => {
  const raw = typeof val === 'number' ? val : val.trim()

  if (typeof raw === 'number') {
    if (!Number.isFinite(raw) || !Number.isInteger(raw) || raw < 0) {
      ctx.addIssue({ code: 'custom', message: 'مبلغ باید عدد صحیح نامنفی (ریال) باشد' })
      return z.NEVER
    }
    return BigInt(raw)
  }

  if (raw.length === 0 || !/^\d+$/.test(raw)) {
    ctx.addIssue({ code: 'custom', message: 'مبلغ باید عدد صحیح نامنفی (ریال) باشد' })
    return z.NEVER
  }
  return BigInt(raw)
})

// ت۲۰: یک مقدار در هر بُعد تفصیلی — یکتایی خودِ بُعدها (نه فقط دو‌به‌دو) در سرویس
// (route.ts) با @@unique([journalLineId, subsidiaryTypeId]) هم‌راستا چک می‌شود.
const journalLineSubsidiaryInputSchema = z.object({
  subsidiaryTypeId: z.string().uuid('شناسهٔ نوع تفصیلی نامعتبر است'),
  subsidiaryAccountId: z.string().uuid('شناسهٔ حساب تفصیلی نامعتبر است'),
})

// «مهم» ۱ کارت ۱۵: organizationId/bookSetId این‌جا عمداً نیستند — سرویس همیشه از
// header/session کپی می‌کند (ت۲۵)، حتی اگر کاربر در بدنه فرستاده باشد نادیده گرفته می‌شود.
export const journalLineInputSchema = z
  .object({
    accountId: z.string().uuid('شناسهٔ حساب نامعتبر است'),
    costCenterId: z.string().uuid('شناسهٔ مرکز هزینه نامعتبر است').nullable().optional(),
    debit: rialAmountSchema,
    credit: rialAmountSchema,
    description: z.string().trim().max(500, 'شرح ردیف خیلی طولانی است').nullable().optional(),
    subsidiaries: z
      .array(journalLineSubsidiaryInputSchema)
      .max(20, 'تعداد ابعاد تفصیلی این ردیف خیلی زیاد است')
      .optional()
      .default([]),
  })
  .superRefine((line, ctx) => {
    // معادل قاعدهٔ balance.ts کارت ۱۳ («هر ردیف دقیقاً یک طرف ناصفر») — این‌جا هم تکرار
    // می‌شود تا خطای زودهنگام و روی فیلد درست باشد؛ validateEntryBalance دوباره همین را
    // روی کل سند (بعد از بازمحاسبه) داخل تراکنش چک می‌کند (منبع واحد تصمیم، نه این‌جا).
    const debitIsZero = line.debit === BigInt(0)
    const creditIsZero = line.credit === BigInt(0)
    if (!debitIsZero && !creditIsZero) {
      ctx.addIssue({ code: 'custom', message: 'هر ردیف نباید هم‌زمان بدهکار و بستانکار داشته باشد', path: ['credit'] })
    }
    if (debitIsZero && creditIsZero) {
      ctx.addIssue({ code: 'custom', message: 'هر ردیف باید یکی از دو طرف بدهکار یا بستانکار را پر کند', path: ['debit'] })
    }
    const subsidiaryTypeIds = new Set<string>()
    for (const subsidiary of line.subsidiaries) {
      if (subsidiaryTypeIds.has(subsidiary.subsidiaryTypeId)) {
        ctx.addIssue({ code: 'custom', message: 'هر بُعد تفصیلی فقط یک‌بار در هر ردیف مجاز است', path: ['subsidiaries'] })
        break
      }
      subsidiaryTypeIds.add(subsidiary.subsidiaryTypeId)
    }
  })

export type JournalLineInput = z.infer<typeof journalLineInputSchema>

// تاریخ: همان الگوی apps/bazaar/app/(protected)/accounting/fiscal-year/lib/validation.ts
// — jalaliToIso محافظِ مرز API است، کلاینت همیشه ISO می‌فرستد.
const entryDateSchema = z
  .string()
  .trim()
  .min(1, 'تاریخ سند الزامی است')
  .transform((v) => jalaliToIso(v))
  .refine((v) => !Number.isNaN(new Date(v).getTime()), { message: 'تاریخ سند نامعتبر است' })

const journalEntryScalarFields = {
  fiscalYearId: z.string().uuid('شناسهٔ دورهٔ مالی نامعتبر است'),
  entryDate: entryDateSchema,
  description: z.string().trim().min(1, 'شرح سند الزامی است').max(500, 'شرح سند خیلی طولانی است'),
  referenceNumber: z.string().trim().max(60, 'شمارهٔ عطف خیلی طولانی است').nullable().optional(),
}

// قرارداد POST/PATCH — «۱۰ ردیف حداکثر معقول» عمداً سخاوتمند است (تعداد واقعی سند
// افتتاحیه می‌تواند از این هم بیشتر باشد)؛ عدد فقط برای جلوگیری از بدنهٔ غیرمنطقی است.
export const journalEntryApiSchema = z.object({
  ...journalEntryScalarFields,
  lines: z
    .array(journalLineInputSchema)
    .min(2, 'سند باید دست‌کم دو ردیف داشته باشد')
    .max(500, 'تعداد ردیف‌های سند خیلی زیاد است'),
})
export type JournalEntryApiInput = z.infer<typeof journalEntryApiSchema>

// قرارداد POST /api/journal-entries/[id]/status
export const journalEntryStatusSchema = z.object({
  to: z.enum(['DRAFT', 'REVIEWED', 'APPROVED', 'FINALIZED']),
})
export type JournalEntryStatusInput = z.infer<typeof journalEntryStatusSchema>

// قرارداد POST /api/journal-entries/[id]/reverse — همه اختیاری، پیش‌فرض‌ها در route.ts
export const journalEntryReverseSchema = z.object({
  entryDate: entryDateSchema.optional(),
  description: z.string().trim().max(500, 'شرح سند خیلی طولانی است').optional(),
  referenceNumber: z.string().trim().max(60, 'شمارهٔ عطف خیلی طولانی است').nullable().optional(),
})
export type JournalEntryReverseInput = z.infer<typeof journalEntryReverseSchema>
