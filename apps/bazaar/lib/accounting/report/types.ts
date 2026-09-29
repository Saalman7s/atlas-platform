// فاز ۲۴ گام ۳ / کارت ۲۶ — شکل TS مشترک موتور گزارش (ت۳۵، ت۴۹، ت۱۸).
// spec: docs/bazaar/features/accounting-suite.md بخش ۴-۱ · بخش ۴-۲ · docs/bazaar/tasks/phase-24/STEP-3-PACK.md (ت۳۴ تا ت۴۱، ت۴۹، ت۵۰)
//
// این فایل تنها جایی در apps/bazaar/lib/accounting/report/** است که «تعریف گزارش» و
// «نتیجهٔ گزارش» را تایپ می‌کند — همهٔ ماژول‌های دیگر (catalogue، runner، rollup،
// datasets) از همین تایپ‌ها می‌خوانند، دوباره تعریفشان نمی‌کنند.
//
// ت۱۸: هر مبلغ در ReportResult یک string است — هیچ‌جای این فایل bigint خام را بیرون
// از report/** منتقل نمی‌کند.
import type { $Enums } from '@prisma/bazaar-client'

// ─── پارامتر یک تعریف (ورودی کاربر: enum/تاریخ/بولین/رشته) ──────────────────

export type ReportParameterType = 'string' | 'enum' | 'date' | 'boolean'

export interface ReportParameterOption {
  value: string
  label: string
  /**
   * ت۳۵/ت۳۷: اگر انتخاب این مقدار زیرمجموعهٔ متفاوتی از «columns» تعریف را فعال
   * می‌کند (مثلاً تراز آزمایشی: TWO/FOUR/SIX)، آن زیرمجموعه اینجا با کلید ستون
   * اعلام می‌شود. نبودش یعنی این مقدار روی ستون‌های نمایش‌داده‌شده اثر ندارد.
   * عمداً روی خودِ پارامتر است، نه یک فیلد جدای «columnSets» — چون parameters تنها
   * ستون Json ای است که یک option با برچسب دارد، و این یعنی DB نیازی به فیلد Json
   * تازه ندارد؛ یک تعریف که از DB خوانده می‌شود همین یک شکل را کافی دارد.
   */
  columnKeys?: readonly string[]
}

export interface ReportParameterSpec {
  key: string
  label: string
  type: ReportParameterType
  required?: boolean
  /** نبودش یعنی الزامی بدون پیش‌فرض؛ نبودِ required هم یعنی پیش‌فرض ندارد و اختیاری است. */
  default?: unknown
  /** فقط برای type: 'enum' — منبع واحد برچسب فارسی هر مقدار (متا هم از همین می‌خواند). */
  options?: ReportParameterOption[]
}

// ─── ستون یک تعریف ────────────────────────────────────────────────────────

export type ReportColumnType = 'text' | 'code' | 'amount' | 'runningBalance'

export interface ReportColumnSpec {
  key: string
  header: string
  type: ReportColumnType
  /** فقط برای amount — واحد نمایشی (ت۳۱: همیشه «ریال» در این گام). */
  unit?: string
  align?: 'start' | 'end' | 'center'
}

export interface ReportGroupingSpec {
  /** کلیدی که گروه‌بندی ردیف‌ها بر اساس آن انجام می‌شود (دفتر کل: accountId). */
  key: string
}

export interface ReportSortSpec {
  key: string
  direction: 'asc' | 'desc'
}

// ─── شکل ذخیره‌شدهٔ یک تعریف (ستون‌های Json مدل ReportDefinition، کارت ۲۳) ────

export interface ReportDefinitionShape {
  key: string
  title: string
  description?: string | null
  /** کلید dataset — resolveDataset در runner.ts آن را به تابع واقعی نگاشت می‌کند. */
  dataset: string
  parameters: ReportParameterSpec[]
  /** مجموعهٔ کامل ستون‌هایی که این تعریف می‌تواند نشان دهد. */
  columns: ReportColumnSpec[]
  grouping?: ReportGroupingSpec | null
  sort?: ReportSortSpec | null
  /** ت۵۰: سقف ردیف خام. نبودش یعنی DEFAULT_MAX_ROWS در runner.ts. */
  maxRows?: number
}

// ─── ورودی dataset: یک ردیف خام به‌ازای هر حساب سازمان ───────────────────────

/**
 * کارت ۳۶ (Finding ۲): فقط dataset های خطی (سند-محور، مثل JOURNAL_LINES_DETAIL) این
 * را پر می‌کنند. نبودش یعنی ردیف حساب‌محور است — رفتار امروز، دست‌نخورده. هدف این شکل
 * این است که code/name همچنان معنای «کد/نام حساب» را نگه دارند و مجبور نشوند شمارهٔ
 * سند یا تاریخ را قورت بدهند (که راه‌حل کارت ۳۲ بود و همان دفتر روزنامهٔ بدون ستون
 * تاریخ را نتیجه داد).
 */
export interface RawAggregateRowLine {
  documentNumber: string
  /** شیء Date واقعی — تبدیل به جلالی روی همین مقدار در runner.ts انجام می‌شود، نه
   *  یک رشتهٔ از پیش‌فرمت‌شده، تا هیچ dataset ای مجبور به import کردن @atlas/persian-date نباشد. */
  entryDate: Date
  description: string
}

export interface RawAggregateRow {
  accountId: string
  code: string
  name: string
  level: $Enums.AccountLevel
  parentId: string | null
  nature: $Enums.AccountNature
  /** ت۳۸: مانده‌ی ابتدای دوره — همهٔ ردیف‌های قطعاً پیش از dateFrom. bigint، ریال. */
  openingDebit: bigint
  openingCredit: bigint
  /** گردش طی بازهٔ dateFrom..dateTo. bigint، ریال. */
  turnoverDebit: bigint
  turnoverCredit: bigint
  /** فقط dataset های خطی — بند «Finding ۲» بالا را ببین. */
  line?: RawAggregateRowLine
}

/**
 * ت۴۰: امضای هر dataset دقیقاً همین است — scope تنها راه رسیدن به تنانت است، هیچ
 * dataset ای یک where دلخواه از پارامتر قبول نمی‌کند.
 */
export type DatasetFn = (
  scope: import('./scope').ReportScope,
  params: Record<string, unknown>,
) => Promise<RawAggregateRow[]>

// ─── خروجی runner ─────────────────────────────────────────────────────────

export interface ReportRowWarning {
  severity: 'WARN' | 'BLOCK'
  message: string
}

export interface ReportRow {
  /** شناسهٔ ردیف — برای گزارش‌های حساب‌محور، accountId. */
  key: string
  /** کلید ستون → مقدار رشته‌ای آمادهٔ نمایش (ت۱۸: مبلغ هم اینجا string است). */
  values: Record<string, string>
  /** ت۴۱: حسابی که مستقیم بالاتر از سطح درخواستی سند خورده و قابل شکستن نیست. */
  aboveRequestedLevel?: boolean
  /** ت۴۴: هشدار checkBalanceAgainstNature — نبودش یعنی مغایرتی نیست. */
  warning?: ReportRowWarning
}

/**
 * ت۴۹: شکل گزارش از روز اول گروه‌بندی‌شده است — تراز آزمایشی حالت تباهیده (یک گروه با
 * key: null و بدون سربرگ/جمع‌میانی) است، نه یک شکل دوم.
 */
export interface ReportGroup {
  key: string | null
  header: Record<string, string> | null
  rows: ReportRow[]
  subtotal: Record<string, string> | null
}

export interface ReportMeta {
  /** ت۵۰: dataset به سقف رسیده و ردیف قطع شده — هرگز بی‌صدا. */
  truncated: boolean
  /** تعداد واقعی ردیف (پیش از برش صفحه/maxRows). */
  rowCount: number
  /** ت۳۱ — «واحد: ریال»، رشتهٔ فارسیِ آمادهٔ چاپ. */
  unit: string
  /** ت۳۹ — نام دفتری که این گزارش رویش اجرا شده. */
  book: string
  /** بازهٔ تاریخ، جلالی، آمادهٔ چاپ. */
  dateRange: string
  /** برچسب فارسی سطح (کل/معین/تفصیلی)، از options پارامتر «level». */
  level: string
  /** برچسب فارسی مجموعه‌ستون، از options پارامتر columnSetParam تعریف. */
  columnSet: string
  /** ت۳۹ — 🔴 مبنای وضعیت، رشتهٔ فارسیِ آمادهٔ چاپ. هرگز پنهان نمی‌ماند. */
  statuses: string
}

export interface ReportResult {
  columns: ReportColumnSpec[]
  groups: ReportGroup[]
  /** جمع ستون‌های amount روی همهٔ ردیف‌های (بعد از فیلتر/برش) گزارش. */
  footer: Record<string, string>
  meta: ReportMeta
}
