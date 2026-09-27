// فاز ۲۴ گام ۲ / کارت ۱۳ — گذار وضعیت سند حسابداری (ت۲۹) و قابلیت ویرایش/حذف (ت۳۰).
// spec: docs/bazaar/features/accounting-suite.md بخش ۲-۲ · docs/bazaar/tasks/phase-24/STEP-2-PACK.md (ت۲۹، ت۳۰، کارت ۱۳)
//
// ⚠️ این با بستن دورهٔ مالی (ت۱۰، FiscalYear.status) هیچ ربطی ندارد — قطعی‌شدن یک سند
// ≠ بسته‌شدن یک دوره، و این فایل هیچ منطقی برای دومی ندارد.
import type { $Enums } from '@prisma/bazaar-client'

export type JournalEntryStatus = $Enums.JournalEntryStatus

/** ترتیب استاندارد ایران: پیش‌نویس/بررسی‌شده/تأییدشده/قطعی‌شده. */
export const JOURNAL_ENTRY_STATUS_LABELS: Record<JournalEntryStatus, string> = {
  DRAFT: 'پیش‌نویس',
  REVIEWED: 'بررسی‌شده',
  APPROVED: 'تأییدشده',
  FINALIZED: 'قطعی‌شده',
}

// ترتیب رو به جلو، برای محاسبهٔ «مجاورت» گذار.
const STATUS_ORDER: readonly JournalEntryStatus[] = ['DRAFT', 'REVIEWED', 'APPROVED', 'FINALIZED']

/**
 * گذار مجاز: هر وضعیت به وضعیت مجاورش (جلو یا عقب) — **به‌جز** خروج از `FINALIZED` که
 * اصلاً وجود ندارد. `FINALIZED` یعنی هیچ `update`؛ فقط سند اصلاحی (ت۲۳) که یک سند تازه
 * می‌سازد، نه یک گذار وضعیت روی همین سند.
 */
export function canTransition(from: JournalEntryStatus, to: JournalEntryStatus): boolean {
  if (from === 'FINALIZED') return false
  if (from === to) return false

  const fromIndex = STATUS_ORDER.indexOf(from)
  const toIndex = STATUS_ORDER.indexOf(to)
  return Math.abs(fromIndex - toIndex) === 1
}

/** فقط `DRAFT`، `REVIEWED`، `APPROVED` قابل ویرایشند — `FINALIZED` هرگز. */
export function isEditable(status: JournalEntryStatus): boolean {
  return status !== 'FINALIZED'
}

/** فقط `DRAFT` قابل حذف است — از `REVIEWED` به بعد حذف باید `409` بدهد (ت۳۰). */
export function isDeletable(status: JournalEntryStatus): boolean {
  return status === 'DRAFT'
}
