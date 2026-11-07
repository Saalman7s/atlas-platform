// فاز ۱۷ گام ۵ (docs/bazaar/features/purchasing-costing-and-investors.md §۴-۳، §۸-۴) —
// دوره‌های مالی (فصل جلالی) و شکل مشترک گزارش سود دوره که کارت‌های ۱۰ و ۱۲ هم مصرف می‌کنند.
export type PeriodStatus = 'OPEN' | 'CLOSED'

/** نگاشت فصل جلالی → بازهٔ ماه‌ها، برای برچسب «فصل ۲ (تیر تا شهریور)». */
export const QUARTER_MONTHS_LABEL: Record<number, string> = {
  1: 'فروردین تا خرداد',
  2: 'تیر تا شهریور',
  3: 'مهر تا آذر',
  4: 'دی تا اسفند',
}

/** «۱۴۰۵ — فصل ۲ (تیر تا شهریور)» — هرگز OPEN/CLOSED خام، هرگز متد‌های محلی‌سازی تاریخ میلادی. */
export function formatPeriodLabel(jalaliYear: number, quarter: number): string {
  return `${jalaliYear.toLocaleString('fa-IR')} — فصل ${quarter.toLocaleString('fa-IR')} (${QUARTER_MONTHS_LABEL[quarter] ?? ''})`
}

export interface PeriodRow {
  id: string
  organizationId: string
  jalaliYear: number
  quarter: number
  startDate: string
  endDate: string
  status: PeriodStatus
  openingInventoryValue: number
  purchasesValue: number
  closingInventoryValue: number
  cogs: number
  revenue: number
  grossProfit: number
  periodExpenses: number
  netProfit: number
  uncostedProductCount: number
  negativeQtyProductCount: number
  closedAt: string | null
  closedById: string | null
  reopenedAt: string | null
  reopenedById: string | null
  reopenCount: number
  entriesReissueRequired: boolean
  /** فاز ۲۱ کارت ۰۹/۳۱ — روی رکورد خام هم از قبل بود، اینجا برای اولین‌بار تایپ می‌شود. */
  depreciationExpense: number
  depreciationCoverage: DepreciationCoverage
  /** فاز ۲۱ کارت ۳۲ (ق۱۲ بند ۲ب/۳/۵-۶) — تأیید مدیر بر داشتن قید استهلاک این دوره.
   *  فقط دوره‌ی CLOSED و COVERED می‌تواند غیر-null باشد؛ بازگشایی آن را پاک می‌کند
   *  (lib/periods/reopen-period.ts، `clearDepreciationApproval`). کارت ۳۳ این را هم به
   *  `coverage.approval` کامپوننت `PeriodPlBreakdown` و هم به دیالوگ بازگشایی می‌دهد. */
  depreciationApproval: { approvedAt: string; approvedByName: string | null } | null
}

export interface PeriodListResponse {
  success: true
  data: { items: PeriodRow[] }
}

export interface PeriodPayload {
  jalaliYear: number
  quarter: number
}

export interface PeriodCreateResponse {
  success: true
  data: PeriodRow
}

// ── شکل مشترک گزارش سود دوره — دقیقاً پاسخ GET /api/reports/period (کارت ۰۸) ──────────
// کارت‌های ۱۰ و ۱۲ همین تایپ را برای رندر period-pl-breakdown.tsx وارد می‌کنند.

export type DistributionSettlement = 'PAID' | 'RETAINED'

/** فاز ۲۱ — عیناً `enum DepreciationCoverage` در schema.prisma؛ این‌جا به‌صورت یونیون
 *  رشته‌ای تکرار شده، نه import از `@prisma/bazaar-client`، چون این فایل در کامپوننت‌های
 *  کلاینت هم استفاده می‌شود (الگوی همین فایل برای `PeriodStatus`). */
export type DepreciationCoverage = 'NO_ASSET_REGISTER' | 'COVERED' | 'PARTIAL'

export interface PeriodDistributionRow {
  stakeholderId: string
  stakeholderName: string
  weightedCapital: number
  managementAmount: number
  capitalAmount: number
  total: number
  lossRecoveryAmount: number
  settlement: DistributionSettlement
}

export interface PeriodPLReportData {
  /** 'snapshot' = دورهٔ CLOSED، عدد منجمد (BRIEF ت۶). 'live' = محاسبهٔ لحظه (ق۶). */
  computed: 'snapshot' | 'live'
  jalaliYear: number
  quarter: number | null
  month: number | null
  openingInventoryValue: number
  purchasesValue: number
  closingInventoryValue: number
  cogs: number
  revenue: number
  grossProfit: number
  periodExpenses: number
  /** فاز ۲۱ کارت ۲۰/۲۲ (ق۱۰) — `grossProfit − periodExpenses`؛ دقیقاً همان عددی که تا
   *  پیش از ۱۴۰۵/۰۷/۲۸ `netProfit` نام داشت. هر سه پاسخ GET /api/reports/period
   *  (snapshot، live، و دوره‌ی تازه‌بسته‌شده) این کلید را می‌فرستند. */
  operatingProfit: number
  /** Σ `AssetDisposal.result` مثبت (سود واگذاری) در همان دوره — غیرعملیاتی، ق۱۰. */
  nonOperatingIncome: number
  /** Σ قدرمطلق `AssetDisposal.result` منفی (زیان واگذاری) در همان دوره — غیرعملیاتی،
   *  دیگر `ExpenseDoc` نیست (ق۱۰). */
  nonOperatingExpense: number
  /** `nonOperatingIncome − nonOperatingExpense`. */
  nonOperatingResult: number
  netProfit: number
  uncostedProductCount: number
  negativeQtyProductCount: number
  /** ق۱۰: همیشه false — هیچ فیلد استهلاکی (برآوردی یا دستی) هرگز این‌جا نمی‌آید. */
  depreciationIncluded: false
  /** فاز ۲۱ §۵-۴ (کارت ۰۹ منتشر می‌کند) — از قبل داخل periodExpenses است، یک کسر
   *  اضافه نیست؛ فقط تفکیک نمایشی برای قید روی صفحهٔ بستن/گزارش. */
  depreciationExpense: number
  /** فاز ۱۹ کارت ۲۲e (پ۱۱) — Σ `ExpenseDoc.amount` دستهٔ سیستمی «ضایعات انبار» داخل
   *  دوره؛ از قبل در `periodExpenses` نشسته (یک کسر اضافه نیست)، فقط تفکیک نمایشی —
   *  دقیقاً همان نقشِ `depreciationExpense` بالا (`PeriodInputs.wastageExpense`،
   *  `collect-period-inputs.ts` کارت ۰۸). snapshotِ دورهٔ بسته از ستون ذخیره‌شدهٔ
   *  `AccountingPeriod.wastageExpense` می‌آید، live از `inputs.wastageExpense`. */
  wastageExpense: number
  depreciationCoverage: DepreciationCoverage
  /** فاز ۲۱ کارت ۳۲ (ق۱۲ بند ۲ب/۳/۵-۶) — تأیید مدیر بر داشتن قید استهلاک این دوره.
   *  فقط snapshotِ دورهٔ CLOSED+COVERED می‌تواند غیر-null باشد؛ live (quarter یا ماهانه)
   *  همیشه null است — بدون کوئری تازه در شاخهٔ باز/زنده. کارت ۳۳ این را به
   *  `coverage.approval` کامپوننت `PeriodPlBreakdown` می‌دهد. */
  depreciationApproval: { approvedAt: string; approvedByName: string | null } | null
  /** فاز ۲۱ کارت ۴۳ (OQ-6 = ب) — کارت ۳۶: `assetCount > 0` ولی هیچ ماهِ این دوره
   *  انتظار استهلاک نمی‌رفت. فقط live (quarter/ماهانه) از `collectPeriodInputs` مستقیم
   *  می‌آید؛ snapshotِ دورهٔ بسته همیشه `false` است (OQ-7 — تعامل با تأیید مدیر هنوز
   *  کارتی ندارد، این فیلد آن تصمیم را پیش‌دستی نمی‌کند). */
  depreciationNoneSubject: boolean
  /** فاز ۲۱ کارت ۴۳ — تعداد کل `FixedAsset` سازمان (کارت ۳۶، ق۵)، برای متن قید
   *  اطلاعاتی «هیچ دارایی‌ای مشمول استهلاک نیست». snapshotِ دورهٔ بسته همیشه `0` است،
   *  به همان دلیل بالا. */
  depreciationAssetCount: number
  /** فقط snapshotِ دورهٔ بسته مقدار دارد؛ live همیشه null (ق۶ — توزیع‌نشده منتشر نمی‌شود). */
  distributions: PeriodDistributionRow[] | null
  entriesReissueRequired?: boolean
  reopenCount: number
}

export interface PeriodPLReportResponse {
  success: true
  data: PeriodPLReportData
}
