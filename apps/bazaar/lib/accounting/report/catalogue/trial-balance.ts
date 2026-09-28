// فاز ۲۴ گام ۳ / کارت ۲۶ — تعریف «تراز آزمایشی» به شکل داده، نه کد (ت۳۴، ت۳۵، ت۳۷).
// spec: docs/bazaar/features/accounting-suite.md بخش ۴-۱ · docs/bazaar/tasks/phase-24/STEP-3-PACK.md (ت۳۷)
//
// سه شکل (دو/چهار/شش ستونه) و سه سطح (کل/معین/تفصیلی) همه از همین یک تعریف می‌آیند —
// «سطح» و «مجموعه‌ستون» پارامترند، نه سه/دو گزارش جدا (بخش ۴-۱ سند).
//
// ت۳۷: واژهٔ «دو ستونه» اینجا طبق خودِ جدول بخش ۴-۱ سند «مانده» است (بستهٔ trial بین
// شش‌گانهٔ closingDebit/closingCredit)، نه «فقط گردش» که بریف در جای دیگری گفته بود —
// سند برنده است.
import type { ReportDefinitionShape } from '../types'

const STATUS_OPTIONS = [
  { value: 'DRAFT', label: 'پیش‌نویس' },
  { value: 'REVIEWED', label: 'بررسی‌شده' },
  { value: 'APPROVED', label: 'تأییدشده' },
  { value: 'FINALIZED', label: 'قطعی‌شده' },
]

export const TRIAL_BALANCE_DEFINITION: ReportDefinitionShape = {
  key: 'TRIAL_BALANCE',
  title: 'تراز آزمایشی',
  description: 'مانده و گردش حساب‌ها در یک بازه، در سطح کل/معین/تفصیلی و با ۲/۴/۶ ستون.',
  dataset: 'JOURNAL_LINES',
  parameters: [
    {
      key: 'level',
      label: 'سطح',
      type: 'enum',
      required: true,
      default: 'MOIN',
      options: [
        { value: 'KOL', label: 'کل' },
        { value: 'MOIN', label: 'معین' },
        { value: 'TAFSILI', label: 'تفصیلی' },
      ],
    },
    {
      key: 'columnSet',
      label: 'مجموعه ستون',
      type: 'enum',
      required: true,
      default: 'FOUR',
      // ت۳۷: هر مقدار columnKeys خودش را دارد — runner.ts این را عمومی می‌خواند
      // (resolveActiveColumns)، بدون شناختن نام «تراز» یا مقادیر TWO/FOUR/SIX.
      options: [
        { value: 'TWO', label: 'دو ستونه', columnKeys: ['code', 'name', 'closingDebit', 'closingCredit'] },
        {
          value: 'FOUR',
          label: 'چهار ستونه',
          columnKeys: ['code', 'name', 'turnoverDebit', 'turnoverCredit', 'closingDebit', 'closingCredit'],
        },
        {
          value: 'SIX',
          label: 'شش ستونه',
          columnKeys: [
            'code',
            'name',
            'openingDebit',
            'openingCredit',
            'turnoverDebit',
            'turnoverCredit',
            'closingDebit',
            'closingCredit',
          ],
        },
      ],
    },
    { key: 'dateFrom', label: 'از تاریخ', type: 'date', required: true },
    { key: 'dateTo', label: 'تا تاریخ', type: 'date', required: true },
    {
      key: 'statuses',
      label: 'مبنای وضعیت سند',
      type: 'enum',
      // ت۳۹: پیش‌فرض DRAFT را کنار می‌گذارد — فقط با پارامتر صریح وارد می‌شود.
      default: ['REVIEWED', 'APPROVED', 'FINALIZED'],
      options: STATUS_OPTIONS,
    },
    { key: 'costCenterId', label: 'مرکز هزینه', type: 'string', required: false },
    { key: 'includeZeroRows', label: 'نمایش حساب‌های بدون گردش', type: 'boolean', default: false },
  ],
  columns: [
    { key: 'code', header: 'کد حساب', type: 'code' },
    { key: 'name', header: 'نام حساب', type: 'text' },
    { key: 'openingDebit', header: 'مانده ابتدای دوره — بدهکار', type: 'amount', unit: 'ریال', align: 'end' },
    { key: 'openingCredit', header: 'مانده ابتدای دوره — بستانکار', type: 'amount', unit: 'ریال', align: 'end' },
    { key: 'turnoverDebit', header: 'گردش بدهکار', type: 'amount', unit: 'ریال', align: 'end' },
    { key: 'turnoverCredit', header: 'گردش بستانکار', type: 'amount', unit: 'ریال', align: 'end' },
    { key: 'closingDebit', header: 'مانده بدهکار', type: 'amount', unit: 'ریال', align: 'end' },
    { key: 'closingCredit', header: 'مانده بستانکار', type: 'amount', unit: 'ریال', align: 'end' },
  ],
  // ت۴۹: تراز آزمایشی حالت تباهیدهٔ شکل گروه‌بندی‌شده است — بدون گروه‌بندی واقعی.
  grouping: null,
  sort: null,
  // فیکسچر امروز ۳۶۵ حساب دارد؛ سقف سخاوتمند برای وقتی نصب واقعی چندهزار حساب دارد.
  maxRows: 2000,
}
