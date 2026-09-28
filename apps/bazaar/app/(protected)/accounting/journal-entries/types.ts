// فاز ۲۴ گام ۲ / کارت ۱۶ — تایپ‌های صفحهٔ اسناد حسابداری (فهرست + نمای سند).
// spec: docs/bazaar/features/accounting-suite.md بخش ۲-۲ · STEP-2-PACK.md (ت۱۸، ت۳۱)
//
// ⚠️ مبالغ (totalDebit/totalCredit/debit/credit) روی سیم `string` هستند — BigInt قابل
// JSON.stringify نیست (ت۱۸). هرگز Number() روی آن‌ها صدا نزن.

import type { JournalEntryStatus } from '@/lib/accounting/journal/status'
export type { JournalEntryStatus }

// ─── ردیف فهرست ─────────────────────────────────────────────────────────────
export interface JournalEntryRow {
  id: string
  number: string
  referenceNumber: string | null
  entryDate: string           // ISO
  description: string
  status: JournalEntryStatus
  totalDebit: string          // ریال — BigInt as string (ت۱۸)
  totalCredit: string         // ریال — BigInt as string (ت۱۸)
  sourceModule: string | null
  reversalOfId: string | null
  finalizedAt: string | null  // ISO
  createdAt: string           // ISO
  fiscalYear: { id: string; title: string }
}

export interface JournalEntryListResponse {
  success: true
  data: {
    items: JournalEntryRow[]
  }
}

// ─── ردیف سند (نمای کامل) ────────────────────────────────────────────────────
export interface JournalLineAccount {
  id: string
  code: string
  name: string
  nature: string
}

export interface JournalLineCostCenter {
  id: string
  code: string
  name: string
}

export interface JournalLineSubsidiaryType {
  id: string
  key: string
  name: string
}

export interface JournalLineSubsidiaryAccount {
  id: string
  code: string
  name: string
}

export interface JournalLineSubsidiary {
  subsidiaryType: JournalLineSubsidiaryType
  subsidiaryAccount: JournalLineSubsidiaryAccount
}

export interface JournalLineDetail {
  id: string
  lineNumber: number
  description: string | null
  debit: string          // ریال — BigInt as string
  credit: string         // ریال — BigInt as string
  currencyCode: string
  exchangeRate: string | null
  foreignAmount: string | null
  createdAt: string
  account: JournalLineAccount
  costCenter: JournalLineCostCenter | null
  subsidiaries: JournalLineSubsidiary[]
}

export interface JournalEntryDetail extends JournalEntryRow {
  updatedAt: string
  bookSet: { id: string; name: string }
  createdBy: { id: string; name: string } | null
  reversalOf: { id: string; number: string } | null
  reversedBy: { id: string; number: string; status: JournalEntryStatus } | null
  lines: JournalLineDetail[]
}

export interface JournalEntryDetailResponse {
  success: true
  data: JournalEntryDetail
}

// ─── کمکی نمایش ──────────────────────────────────────────────────────────────
/**
 * رشتهٔ BigInt (از API) را با اعداد فارسی و جداکنندهٔ هزارتایی نمایش می‌دهد.
 * هرگز Number() نمی‌شود — از BigInt مستقیماً toLocaleString.
 */
export function formatRial(amount: string): string {
  try {
    return BigInt(amount).toLocaleString('fa-IR')
  } catch {
    return amount
  }
}
