// فاز ۲۴ گام ۳ / کارت ۳۲ (دفاتر) + کارت ۳۶ (گروه‌بندی واقعی + ستون تاریخ) — تعریف
// دفاتر قانونی: روزنامه، کل، معین (ت۴۸، ت۴۹، ت۵۱).
// spec: docs/bazaar/features/accounting-suite.md بخش ۴-۱ · بخش ۲-۲ · docs/bazaar/tasks/phase-24/STEP-3-PACK.md (ت۴۸، ت۴۹، ت۵۱)
//
// ت۴۸: سه گزارش جدا روی همان موتور (ت۳۵) بدون تغییر renderer/api — این فایل و
// datasets/journal-lines-detail.ts تمامِ هزینهٔ «گزارش دوم» را تشکیل می‌دهند.
//
// ت۴۹: کارت ۳۶ definition.grouping را در runner.ts پیاده کرد — کل/معین اینجا واقعاً
// به‌ازای حساب گروه‌بندی می‌شوند (سربرگ + جمع‌میانی)، نه فهرست مسطح.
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
 * دفتر روزنامه — ردیف‌به‌ردیف، dataset JOURNAL_LINES_DETAIL، بدون گروه‌بندی (فهرست
 * زمانی، نه دسته‌بندی‌شده به‌ازای حساب).
 *
 * کارت ۳۶: شش ستون واقعی — شمارهٔ سند و تاریخ از RawAggregateRow.line، کد/نام حساب
 * از خودِ code/name (دیگر ترکیب نیستند). دفتر روزنامهٔ بدون ستون تاریخ نبودش یک دفتر
 * روزنامهٔ قانونی نیست؛ این کارت آن نقص را می‌بندد.
 */
export const JOURNAL_BOOK_DEFINITION: ReportDefinitionShape = {
  key: 'JOURNAL_BOOK',
  title: 'دفتر روزنامه',
  description: 'ردیف‌های سند به ترتیب تاریخ — خروجی ستونی.',
  dataset: 'JOURNAL_LINES_DETAIL',
  parameters: [
    ...COMMON_DATE_AND_STATUS,
  ],
  columns: [
    { key: 'documentNumber', header: 'شمارهٔ سند', type: 'code' },
    { key: 'entryDate', header: 'تاریخ', type: 'text' },
    { key: 'code', header: 'کد حساب', type: 'code' },
    { key: 'name', header: 'نام حساب', type: 'text' },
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
 * دفتر کل — تجمیع بر مبنای سطح کدینگ، dataset JOURNAL_LINES (موجود، ت۴۸)، واقعاً
 * گروه‌بندی‌شده به‌ازای حساب (ت۴۹، کارت ۳۶): هر حساب یک گروه با سربرگ (کد/نام) و
 * جمع‌میانی خودش می‌گیرد.
 */
export const GENERAL_LEDGER_DEFINITION: ReportDefinitionShape = {
  key: 'GENERAL_LEDGER',
  title: 'دفتر کل',
  description: 'گردش و مانده حساب‌های کل در بازه — خروجی ستونی.',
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
  grouping: { key: 'accountId' },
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
  description: 'گردش و مانده حساب‌ها در بازه — خروجی ستونی. دفتر تفصیلی: همین گزارش با سطح تفصیلی.',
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
  grouping: { key: 'accountId' },
  sort: null,
  maxRows: 2000,
}
