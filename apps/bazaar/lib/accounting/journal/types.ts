// فاز ۲۴ گام ۲ / کارت ۱۳ — تایپ‌های مشترک منطق خالص «سند حسابداری» (`journal/`).
// spec: docs/bazaar/features/accounting-suite.md بخش ۲-۲ · docs/bazaar/tasks/phase-24/STEP-2-PACK.md (کارت ۱۳)
//
// این فایل هم مثل بقیهٔ journal/ به دیتابیس دست نمی‌زند. تایپ‌های زیر عمداً فقط زیرمجموعهٔ
// فیلدهایی از JournalLine/JournalLineSubsidiary هستند که منطق خالص این پوشه به آن نیاز
// دارد — نه کپی کامل مدل Prisma.

/** یک ردیف سند برای محاسبهٔ تعادل. مبلغ‌ها ت۱۸: `bigint`، واحد ریال. */
export interface JournalLineBalanceInput {
  debit: bigint
  credit: bigint
}

/** یک مقدار تفصیلی روی ردیف — یکی به‌ازای هر بُعد (ت۲۰). */
export interface JournalLineSubsidiaryInput {
  subsidiaryTypeId: string
  subsidiaryAccountId: string
}

/** ردیف سند لازم برای ساخت ردیف‌های سند اصلاحی (ت۲۳). */
export interface JournalLineForReversal {
  accountId: string
  costCenterId: string | null
  debit: bigint
  credit: bigint
  description: string | null
  currencyCode: string | null
  exchangeRate: string | number | null
  foreignAmount: string | number | null
  subsidiaries: readonly JournalLineSubsidiaryInput[]
}

/** ردیف تولیدشده برای سند اصلاحی — بدون `id`/`lineNumber` قدیمی، بدون `journalEntryId`. */
export interface ReversalLine {
  lineNumber: number
  accountId: string
  costCenterId: string | null
  debit: bigint
  credit: bigint
  description: string | null
  currencyCode: string | null
  exchangeRate: string | number | null
  foreignAmount: string | number | null
  subsidiaries: readonly JournalLineSubsidiaryInput[]
}
