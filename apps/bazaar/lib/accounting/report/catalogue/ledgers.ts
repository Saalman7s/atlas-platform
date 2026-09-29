// فاز ۲۴ گام ۳ / کارت ۳۲ — تعریف دفاتر قانونی: روزنامه، کل، معین (ت۴۸، ت۴۹، ت۵۱).
// spec: docs/bazaar/features/accounting-suite.md بخش ۴-۱ · بخش ۲-۲ · docs/bazaar/tasks/phase-24/STEP-3-PACK.md (ت۴۸، ت۴۹، ت۵۱)
//
// ت۴۸: سه گزارش جدا روی همان موتور (ت۳۵) بدون تغییر runner/renderer/api — این فایل
// و datasets/journal-lines-detail.ts تمامِ هزینهٔ «گزارش دوم» را تشکیل می‌دهند.
//
// ت۴۹: موتور فعلاً یک گروه (degenerate) برمی‌گرداند — definition.grouping در runner.ts
// هنوز پیاده‌سازی نشده (فقط comment وعده داده). نتیجه: کل/معین/تفصیلی به‌صورت فهرست
// مسطح حساب‌ها نمایش می‌یابند، نه با سربرگ/جمع‌میانی به‌ازای حساب.
// این یک نقص runner.ts (کارت ۲۶) است که گزارش شده.
//
// ت۵۱: صفحه فقط «ستونی» را وعده می‌دهد — نه فرم استاندارد ممیزی (گام آینده).
// دفتر تفصیلی در اینجا سطح AccountLevel.TAFSILI است، نه تفصیلی شناور (گام ۵).

import type { ReportDefinitionShape } from '../types'

const STATUS_OPTIONS = [
  { value: 'DRAFT', label: 'پیش‌نویس' },
  { value: 'REVIEWED', label: 'بررسی‌شده' },
  { value: 'APPROVED', label: 'تأییدشده' },
  { value: 'FINALIZED', label: 'قطعی‌شده' },
]

const LEVEL_OPTIONS = [
  { value: 'KOL', label: 'کل' },
  { value: 'MOIN', label: 'معین' },
  { value: 'TAFSILI', label: 'تفصیلی' },
]

const COMMON_DATE_AND_STATUS = [
  { key: 'dateFrom', label: 'از تاریخ', type: 'date', required: true },
  { key: 'dateTo', label: 'تا تاریخ', type: 'date', required: true },
  {
    key: 'statuses',
    label: 'مبنای وضعیت سند',
    type: 'enum',
    // ت۳۹: پیش‌فرض DRAFT را کنار می‌گذارد.
    default: ['REVIEWED', 'APPROVED', 'FINALIZED'],
    options: STATUS_OPTIONS,
  },
  { key: 'costCenterId', label: 'مرکز هزینه', type: 'string', required: false },
] as const

// ─── دفتر روزنامه ────────────────────────────────────────────────────────────

/**
 * دفتر روزنامه — ردیف‌به‌ردیف، dataset JOURNAL_LINES_DETAIL، یک گروه.
 *
 * ⚠️ محدودیت ساختاری: RawAggregateRow دو فیلد متنی دارد (code, name). ستون‌های stub
 * (شمارهٔ سند · تاریخ · کد حساب · نام حساب · بدهکار · بستانکار) نیازمند ۴ فیلد متنی
 * جدا هستند. راه‌حل فعلی: code = شمارهٔ سند، name = «کد نام حساب» (ترکیب). تاریخ سند
 * در ستون جداگانه نیاز به تغییر types.ts دارد — گزارش‌شده.
 */
export const JOURNAL_BOOK_DEFINITION: ReportDefinitionShape = {
  key: 'JOURNAL_BOOK',
  title: 'دفتر روزنامه',
  description: 'ردیف‌های سند به ترتیب تاریخ — ستونی. خروجی چاپی مطابق فرم استاندارد ممیزی در گام آینده.',
  dataset: 'JOURNAL_LINES_DETAIL',
  parameters: [
    ...COMMON_DATE_AND_STATUS,
  ],
  columns: [
    { key: 'code', header: 'شمارهٔ سند', type: 'code' },
    { key: 'name', header: 'کد و نام حساب', type: 'text' },
    { key: 'turnoverDebit', header: 'بدهکار', type: 'amount', unit: 'ریال', align: 'end' },
    { key: 'turnoverCredit', header: 'بستانکار', type: 'amount', unit: 'ریال', align: 'end' },
  ],
  grouping: null,
  sort: null,
  // ت۵۰: دفتر روزنامه می‌تواند میلیون‌ها ردیف داشته باشد؛ سقف اعلامی.
  maxRows: 5000,
}

// ─── دفتر کل ─────────────────────────────────────────────────────────────────

/**
 * دفتر کل — تجمیع بر مبنای سطح کدینگ، dataset JOURNAL_LINES (موجود، ت۴۸).
 *
 * ⚠️ runner.ts فعلاً یک گروه برمی‌گرداند — گروه‌بندی به‌ازای حساب (ت۴۹، هدف نهایی)
 * نیازمند پیاده‌سازی definition.grouping در runner.ts کارت ۲۶ است که گزارش شده.
 */
export const GENERAL_LEDGER_DEFINITION: ReportDefinitionShape = {
  key: 'GENERAL_LEDGER',
  title: 'دفتر کل',
  description: 'گردش و مانده حساب‌های کل در بازه — ستونی. خروجی چاپی مطابق فرم استاندارد ممیزی در گام آینده.',
  dataset: 'JOURNAL_LINES',
  parameters: [
    {
      key: 'level',
      label: 'سطح',
      type: 'enum',
      required: true,
      default: 'KOL',
      options: LEVEL_OPTIONS,
    },
    ...COMMON_DATE_AND_STATUS,
    { key: 'includeZeroRows', label: 'نمایش حساب‌های بدون گردش', type: 'boolean', default: false },
  ],
  columns: [
    { key: 'code', header: 'کد حساب', type: 'code' },
    { key: 'name', header: 'نام حساب', type: 'text' },
    { key: 'turnoverDebit', header: 'گردش بدهکار', type: 'amount', unit: 'ریال', align: 'end' },
    { key: 'turnoverCredit', header: 'گردش بستانکار', type: 'amount', unit: 'ریال', align: 'end' },
    { key: 'closingDebit', header: 'مانده بدهکار', type: 'amount', unit: 'ریال', align: 'end' },
    { key: 'closingCredit', header: 'مانده بستانکار', type: 'amount', unit: 'ریال', align: 'end' },
  ],
  grouping: null,
  sort: null,
  maxRows: 2000,
}

// ─── دفتر معین ───────────────────────────────────────────────────────────────

/**
 * دفتر معین — همان تعریف دفتر کل با پیش‌فرض سطح MOIN (ت۳۷/ت۴۶).
 * دفتر تفصیلی: همین گزارش با level = TAFSILI — پارامتر، نه تعریف جدا.
 */
export const SUBSIDIARY_LEDGER_DEFINITION: ReportDefinitionShape = {
  key: 'SUBSIDIARY_LEDGER',
  title: 'دفتر معین',
  description: 'گردش و مانده حساب‌های معین در بازه — ستونی. دفتر تفصیلی: همین گزارش با سطح تفصیلی.',
  dataset: 'JOURNAL_LINES',
  parameters: [
    {
      key: 'level',
      label: 'سطح',
      type: 'enum',
      required: true,
      default: 'MOIN',
      options: LEVEL_OPTIONS,
    },
    ...COMMON_DATE_AND_STATUS,
    { key: 'includeZeroRows', label: 'نمایش حساب‌های بدون گردش', type: 'boolean', default: false },
  ],
  columns: [
    { key: 'code', header: 'کد حساب', type: 'code' },
    { key: 'name', header: 'نام حساب', type: 'text' },
    { key: 'turnoverDebit', header: 'گردش بدهکار', type: 'amount', unit: 'ریال', align: 'end' },
    { key: 'turnoverCredit', header: 'گردش بستانکار', type: 'amount', unit: 'ریال', align: 'end' },
    { key: 'closingDebit', header: 'مانده بدهکار', type: 'amount', unit: 'ریال', align: 'end' },
    { key: 'closingCredit', header: 'مانده بستانکار', type: 'amount', unit: 'ریال', align: 'end' },
  ],
  grouping: null,
  sort: null,
  maxRows: 2000,
}
