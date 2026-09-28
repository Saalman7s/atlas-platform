// فاز ۲۴ گام ۲ / کارت ۱۷ — تایپ‌ها + zod فرم سند حسابداری (سمت کلاینت).
// Source: apps/bazaar/app/(protected)/accounting/chart-of-accounts/lib/validation.ts
// (الگوی useForm + zodResolver + پیام فارسی) — بدنهٔ ارسالی به API (کارت ۱۵) شکل
// جدایی دارد؛ toJournalEntryApiPayload همان تبدیل را انجام می‌دهد.
//
// 🔴 ت۱۸ + ت۳۲: مبلغ‌ها روی فرم رشتهٔ رقمی خام‌اند (نه bigint، نه number) — تبدیل به
// BigInt فقط لحظهٔ محاسبهٔ جمع/تعادل (journal-entry-form.tsx، با computeEntryTotals و
// validateEntryBalance کارت ۱۳) و لحظهٔ ارسال به API انجام می‌شود. هرگز `100n` نوشته
// نشده — همه‌جا `BigInt(...)`.
import { z } from 'zod'
import type { AccountBindingRow, AccountRow } from '../../chart-of-accounts/types'
import type { JournalEntryDetail } from '../types'

// ─── تایپ‌های ردیف/فرم ────────────────────────────────────────────────────────

/** عکس‌فوری حساب انتخاب‌شدهٔ یک ردیف — همان چیزی که AccountPicker از درخت برمی‌دارد. */
export interface JournalLineAccountRef {
  id: string
  code: string
  name: string
  nature: string
  level: string
  subsidiaryBindings: AccountBindingRow[]
}

export interface JournalLineSubsidiaryValue {
  subsidiaryTypeId: string
  subsidiaryAccountId: string
}

export interface JournalLineFormValues {
  account: JournalLineAccountRef | null
  costCenterId: string | null
  debit: string // رشتهٔ رقمی لاتین، '' یعنی صفر (ت۱۸: bigint فقط لحظهٔ محاسبه)
  credit: string
  description: string
  subsidiaries: JournalLineSubsidiaryValue[]
}

export interface JournalEntryFormValues {
  fiscalYearId: string
  entryDate: string // ISO (YYYY-MM-DD) — خروجی مستقیم JalaliDatePicker
  description: string
  referenceNumber: string
  lines: JournalLineFormValues[]
}

export function createEmptyLine(): JournalLineFormValues {
  return {
    account: null,
    costCenterId: null,
    debit: '',
    credit: '',
    description: '',
    subsidiaries: [],
  }
}

export const defaultJournalEntryFormValues: JournalEntryFormValues = {
  fiscalYearId: '',
  entryDate: '',
  description: '',
  referenceNumber: '',
  lines: [],
}

// ─── zod (فقط برای پیام خطای زودهنگام — منبع واحد تعادل همچنان validateEntryBalance
// کارت ۱۳ است، این‌جا دوباره نوشته نمی‌شود؛ superRefine فقط «هر دو طرف صفر» و «تفصیلی
// الزامی جا افتاده» را زود نشان می‌دهد) ──────────────────────────────────────
const digitsSchema = z
  .string()
  .trim()
  .regex(/^\d*$/, 'فقط رقم لاتین یا خالی مجاز است')

const journalLineFormSchema = z
  .object({
    account: z.custom<JournalLineAccountRef | null>(),
    costCenterId: z.string().nullable(),
    debit: digitsSchema,
    credit: digitsSchema,
    description: z.string().max(500, 'شرح ردیف خیلی طولانی است'),
    subsidiaries: z.array(
      z.object({ subsidiaryTypeId: z.string(), subsidiaryAccountId: z.string() }),
    ),
  })
  .superRefine((line, ctx) => {
    if (!line.account) {
      ctx.addIssue({ code: 'custom', message: 'انتخاب حساب الزامی است', path: ['account'] })
      return
    }
    const debit = BigInt(line.debit || '0')
    const credit = BigInt(line.credit || '0')
    if (debit === BigInt(0) && credit === BigInt(0)) {
      ctx.addIssue({ code: 'custom', message: 'یکی از دو طرف بدهکار یا بستانکار را پر کنید', path: ['debit'] })
    }
    const providedTypeIds = new Set(line.subsidiaries.map((s) => s.subsidiaryTypeId))
    const missingRequired = line.account.subsidiaryBindings.find(
      (b) => b.isRequired && !providedTypeIds.has(b.subsidiaryTypeId),
    )
    if (missingRequired) {
      ctx.addIssue({
        code: 'custom',
        message: `بُعد تفصیلی «${missingRequired.subsidiaryType.name}» برای این حساب الزامی است`,
        path: ['subsidiaries'],
      })
    }
  })

export const journalEntryFormSchema = z.object({
  fiscalYearId: z.string().min(1, 'انتخاب دورهٔ مالی الزامی است'),
  entryDate: z.string().min(1, 'تاریخ سند الزامی است'),
  description: z.string().trim().min(1, 'شرح سند الزامی است').max(500, 'شرح سند خیلی طولانی است'),
  referenceNumber: z.string().max(60, 'شمارهٔ عطف خیلی طولانی است'),
  lines: z.array(journalLineFormSchema).min(2, 'سند باید دست‌کم دو ردیف داشته باشد'),
})

// ─── تبدیل به بدنهٔ API (کارت ۱۵: مبلغ به‌صورت رشته، سازمان/دفتر هرگز از بدنه) ───
export interface JournalEntryApiPayload {
  fiscalYearId: string
  entryDate: string
  description: string
  referenceNumber: string | null
  lines: Array<{
    accountId: string
    costCenterId: string | null
    debit: string
    credit: string
    description: string | null
    subsidiaries: JournalLineSubsidiaryValue[]
  }>
}

export function toJournalEntryApiPayload(values: JournalEntryFormValues): JournalEntryApiPayload {
  return {
    fiscalYearId: values.fiscalYearId,
    entryDate: values.entryDate,
    description: values.description.trim(),
    referenceNumber: values.referenceNumber.trim() || null,
    lines: values.lines.map((line) => ({
      accountId: line.account!.id,
      costCenterId: line.costCenterId,
      debit: line.debit || '0',
      credit: line.credit || '0',
      description: line.description.trim() || null,
      subsidiaries: line.subsidiaries,
    })),
  }
}

// ─── نمای سند موجود (کارت ۱۶) → مقدارهای اولیهٔ فرم ویرایش ────────────────────
// entry.lines فقط code/name/nature حساب را دارد (نه subsidiaryBindings) — بایند‌های
// واقعی حساب از درخت زندهٔ useAccountTree می‌آید (accountsById این‌جا از همان پر می‌شود)،
// چون فقط آن‌جا AccountSubsidiaryBinding کامل است.
export function journalEntryDetailToFormValues(
  entry: JournalEntryDetail,
  accountsById: ReadonlyMap<string, AccountRow>,
): JournalEntryFormValues {
  return {
    fiscalYearId: entry.fiscalYear.id,
    entryDate: entry.entryDate.slice(0, 10),
    description: entry.description,
    referenceNumber: entry.referenceNumber ?? '',
    lines: entry.lines.map((line) => {
      const fullAccount = accountsById.get(line.account.id)
      const account: JournalLineAccountRef = fullAccount
        ? {
            id: fullAccount.id,
            code: fullAccount.code,
            name: fullAccount.name,
            nature: fullAccount.nature,
            level: fullAccount.level,
            subsidiaryBindings: fullAccount.subsidiaryBindings,
          }
        : {
            id: line.account.id,
            code: line.account.code,
            name: line.account.name,
            nature: line.account.nature,
            level: 'MOIN',
            subsidiaryBindings: [],
          }
      return {
        account,
        costCenterId: line.costCenter?.id ?? null,
        debit: line.debit === '0' ? '' : line.debit,
        credit: line.credit === '0' ? '' : line.credit,
        description: line.description ?? '',
        subsidiaries: line.subsidiaries.map((s) => ({
          subsidiaryTypeId: s.subsidiaryType.id,
          subsidiaryAccountId: s.subsidiaryAccount.id,
        })),
      }
    }),
  }
}
