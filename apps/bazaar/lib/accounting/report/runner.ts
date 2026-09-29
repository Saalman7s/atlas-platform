// فاز ۲۴ گام ۳ / کارت ۲۶ — اجراکنندهٔ گزارش: یک تعریف + پارامتر → ReportResult (ت۳۵).
// spec: docs/bazaar/features/accounting-suite.md بخش ۴-۱ · docs/bazaar/tasks/phase-24/STEP-3-PACK.md (ت۳۵، ت۳۹، ت۴۴، ت۴۹، ت۵۰)
//
// 🔴 این فایل هیچ‌جا کلید گزارش تراز را نمی‌شناسد و نباید بشناسد — تراز آزمایشی یک
// مقدار «definition» روی همین موتور است، نه یک شاخهٔ کد جدا (ت۳۵، بند «باید» کارت ۲۶).
// dataset واقعی با import پویا صدا زده می‌شود تا صرفِ import این فایل هیچ db ای را
// بار نکند — تست‌های vitest همیشه یک dataset ساختگی از طریق deps.dataset می‌دهند، پس
// مسیر پویا هرگز در تست‌ها اجرا نمی‌شود و vitest «خالص» می‌ماند.
import type { $Enums } from '@prisma/bazaar-client'

import { JOURNAL_ENTRY_STATUS_LABELS } from '@/lib/accounting/journal/status'
import { checkBalanceAgainstNature } from '@/lib/accounting/nature'
import { RIAL_UNIT_LABEL } from '@/lib/accounting/format'
import { toJalali } from '@atlas/persian-date'

import { rollupToLevel, type RolledUpRow } from './rollup'
import type { ReportScope } from './scope'
import type {
  DatasetFn,
  RawAggregateRow,
  RawAggregateRowLine,
  ReportColumnSpec,
  ReportDefinitionShape,
  ReportGroup,
  ReportGroupingSpec,
  ReportMeta,
  ReportParameterSpec,
  ReportResult,
  ReportRow,
} from './types'

type AccountLevel = $Enums.AccountLevel

export class ReportParamsError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'ReportParamsError'
  }
}

/** ت۵۰: سقف پیش‌فرض وقتی خودِ تعریف maxRows اعلام نکرده باشد. */
export const DEFAULT_MAX_ROWS = 5000

async function resolveDefaultDataset(datasetKey: string): Promise<DatasetFn> {
  switch (datasetKey) {
    case 'JOURNAL_LINES': {
      const mod = await import('./datasets/journal-lines')
      return mod.journalLinesDataset
    }
    // کارت ۳۲: dataset ردیف‌به‌ردیف برای دفتر روزنامه — ثبت‌شده اینجا طبق انتظار کامنت
    // بالا («گزارش‌های کارت ۳۲ این را پر می‌کنند»). اضافهٔ یک case به switch، نه
    // بازنویسی منطق — ساختار datasetFn و runReport دست‌نخورده می‌ماند.
    case 'JOURNAL_LINES_DETAIL': {
      const mod = await import('./datasets/journal-lines-detail')
      return mod.journalLinesDetailDataset
    }
    default:
      throw new ReportParamsError(`dataset ناشناخته: «${datasetKey}»`)
  }
}

/** پارامترهای ورودی را با specهای تعریف می‌سنجد: الزامی‌ها را چک، پیش‌فرض‌ها را پر می‌کند. */
export function resolveReportParams(
  specs: readonly ReportParameterSpec[],
  input: Record<string, unknown>,
): Record<string, unknown> {
  const result: Record<string, unknown> = {}
  for (const spec of specs) {
    const provided = input[spec.key]
    if (provided !== undefined && provided !== null) {
      result[spec.key] = provided
      continue
    }
    if (spec.default !== undefined) {
      result[spec.key] = spec.default
      continue
    }
    if (spec.required) {
      throw new ReportParamsError(`پارامتر «${spec.label}» الزامی است`)
    }
  }
  return result
}

/**
 * ت۳۵/ت۳۷: زیرمجموعهٔ ستون فعال را از `columnKeys` گزینهٔ انتخاب‌شدهٔ هر پارامتر
 * می‌خواند — هیچ نام گزارشی (نه «تراز»، نه کلید دیگری) در این تابع نیست. اولین
 * پارامتری که برای مقدار داده‌شده‌اش columnKeys دارد تعیین‌کننده است.
 */
function resolveActiveColumns(definition: ReportDefinitionShape, params: Record<string, unknown>): ReportColumnSpec[] {
  const byKey = new Map(definition.columns.map((column) => [column.key, column]))

  for (const spec of definition.parameters) {
    const value = params[spec.key]
    const option = spec.options?.find((o) => o.value === value)
    if (!option?.columnKeys) continue

    const resolved: ReportColumnSpec[] = []
    for (const key of option.columnKeys) {
      const column = byKey.get(key)
      if (column) resolved.push(column)
    }
    if (resolved.length > 0) return resolved
  }

  return definition.columns
}

function isZeroRow(row: RolledUpRow): boolean {
  return (
    row.openingDebit === BigInt(0) &&
    row.openingCredit === BigInt(0) &&
    row.turnoverDebit === BigInt(0) &&
    row.turnoverCredit === BigInt(0)
  )
}

function buildRowValues(row: RolledUpRow, line: RawAggregateRowLine | undefined): Record<string, string> {
  const zero = BigInt(0)
  const openingNet = row.openingDebit - row.openingCredit
  const closingNet = openingNet + row.turnoverDebit - row.turnoverCredit

  const values: Record<string, string> = {
    code: row.code,
    name: row.name,
    openingDebit: (openingNet > zero ? openingNet : zero).toString(),
    openingCredit: (openingNet < zero ? -openingNet : zero).toString(),
    turnoverDebit: row.turnoverDebit.toString(),
    turnoverCredit: row.turnoverCredit.toString(),
    closingDebit: (closingNet > zero ? closingNet : zero).toString(),
    closingCredit: (closingNet < zero ? -closingNet : zero).toString(),
  }

  // کارت ۳۶ / Finding ۲: فقط ردیف‌های خطی (دفتر روزنامه) این سه کلید را دارند. تاریخ
  // از شیء Date واقعی به جلالی تبدیل می‌شود — هرگز از toISOString() (تلهٔ +۰۳:۳۰ تهران،
  // ۱abb60ae). `line` از rawRows می‌آید (runReport)، نه از RolledUpRow — rollup.ts
  // (کارت ۲۶) برای این کارت read-only است و RolledUpRow را عوض نمی‌کنیم؛ چون هر ردیف
  // خطی به accountId مجازی یکتای خودش (line.id) نگاشته می‌شود، یک lookup ساده روی
  // accountId کافی است.
  if (line) {
    values.documentNumber = line.documentNumber
    values.entryDate = toJalali(line.entryDate)
    values.description = line.description
  }

  return values
}

/** ت۴۴: هشدار ماهیت — یک فراخوان checkBalanceAgainstNature روی مانده‌ی پایان دوره. */
function buildRow(row: RolledUpRow, lineByAccountId: ReadonlyMap<string, RawAggregateRowLine>): ReportRow {
  const openingNet = row.openingDebit - row.openingCredit
  const closingNet = openingNet + row.turnoverDebit - row.turnoverCredit
  const natureResult = checkBalanceAgainstNature({ nature: row.nature, balance: closingNet })

  return {
    key: row.accountId,
    values: buildRowValues(row, lineByAccountId.get(row.accountId)),
    aboveRequestedLevel: row.aboveRequestedLevel,
    warning: natureResult.ok ? undefined : { severity: natureResult.severity, message: natureResult.message },
  }
}

function computeFooter(rows: readonly ReportRow[], columns: readonly ReportColumnSpec[]): Record<string, string> {
  const footer: Record<string, string> = {}
  for (const column of columns) {
    if (column.type !== 'amount') continue
    let sum = BigInt(0)
    for (const row of rows) {
      const raw = row.values[column.key]
      if (raw === undefined) continue
      sum += BigInt(raw)
    }
    footer[column.key] = sum.toString()
  }
  return footer
}

/** برچسب فارسی یک مقدار پارامتر enum را از options همان پارامتر در تعریف می‌خواند. */
function labelForParamValue(definition: ReportDefinitionShape, paramKey: string, value: unknown): string {
  const spec = definition.parameters.find((p) => p.key === paramKey)
  const option = spec?.options?.find((o) => o.value === value)
  if (option) return option.label
  return typeof value === 'string' && value.length > 0 ? value : '—'
}

/** همان پارامتری که resolveActiveColumns فعالش کرده را برای متا هم برچسب می‌زند. */
function labelForActiveColumnSet(definition: ReportDefinitionShape, params: Record<string, unknown>): string {
  for (const spec of definition.parameters) {
    const value = params[spec.key]
    const option = spec.options?.find((o) => o.value === value)
    if (option?.columnKeys) return option.label
  }
  return '—'
}

function buildMeta(args: {
  scope: ReportScope
  definition: ReportDefinitionShape
  params: Record<string, unknown>
  rowCount: number
  truncated: boolean
}): ReportMeta {
  const { scope, definition, params, rowCount, truncated } = args
  const dateFrom = params.dateFrom
  const dateTo = params.dateTo
  const statuses = Array.isArray(params.statuses) ? (params.statuses as $Enums.JournalEntryStatus[]) : []

  const dateRange =
    typeof dateFrom === 'string' && typeof dateTo === 'string'
      ? `${toJalali(new Date(dateFrom))} تا ${toJalali(new Date(dateTo))}`
      : '—'

  return {
    truncated,
    rowCount,
    unit: `واحد: ${RIAL_UNIT_LABEL}`,
    book: scope.bookLabel,
    dateRange,
    level: labelForParamValue(definition, 'level', params.level),
    columnSet: labelForActiveColumnSet(definition, params),
    statuses: statuses.length > 0 ? statuses.map((s) => JOURNAL_ENTRY_STATUS_LABELS[s]).join('، ') : '—',
  }
}

/** سربرگ گروه: ستون‌های متنی/کد مقدار خودِ اولین ردیف گروه را می‌گیرند، ستون‌های
 *  مبلغی خالی می‌مانند (سربرگ عددی ندارد — report-table.test.tsx همین قرارداد را
 *  در fixture خودش دارد: bal: ''). */
function buildGroupHeader(firstRow: ReportRow, columns: readonly ReportColumnSpec[]): Record<string, string> {
  const header: Record<string, string> = {}
  for (const column of columns) {
    header[column.key] = column.type === 'amount' ? '' : (firstRow.values[column.key] ?? '')
  }
  return header
}

/** جمع‌میانی گروه: از ردیف‌های خودِ همان گروه محاسبه می‌شود (computeFooter دوباره
 *  استفاده می‌شود — همان تابعی که فوتر کل گزارش را می‌سازد)، نه از گرد کردن مقادیر
 *  دیگر — این دقیقاً همان بند «must» کارت ۳۶ است که جمع کل باید جمع روی همهٔ گروه‌ها
 *  بماند. اولین ستون غیر مبلغی از نوع 'text' برچسب «جمع …» می‌گیرد؛ بقیهٔ ستون‌های
 *  غیر مبلغی خالی می‌مانند. */
function buildGroupSubtotal(groupRows: readonly ReportRow[], columns: readonly ReportColumnSpec[]): Record<string, string> {
  const subtotal = computeFooter(groupRows, columns)
  const labelColumn = columns.find((c) => c.type === 'text')
  for (const column of columns) {
    if (column.type === 'amount') continue
    subtotal[column.key] =
      labelColumn && column.key === labelColumn.key ? `جمع ${groupRows[0]?.values[column.key] ?? ''}` : ''
  }
  return subtotal
}

/**
 * ت۴۹ (کارت ۳۶) — این تابع دقیقاً همان شکاف runner.ts:۲۴۶ (پیش از این کارت) را
 * می‌بندد: definition.grouping غایب → همان یک گروه تباهیدهٔ همیشگی (تراز آزمایشی اینجا
 * هیچ تفاوتی نمی‌بیند، رد پذیرش ۴ کارت ۳۶). definition.grouping حاضر → ردیف‌ها به
 * ترتیب اولین‌بار دیده‌شدن سطل‌بندی می‌شوند؛ چون rows از قبل بر مبنای code مرتب‌اند
 * (rollupToLevel)، ترتیب گروه‌ها هم همان ترتیب می‌ماند.
 *
 * کلید سطل‌بندی: `grouping.key` روی row.values جست‌وجو می‌شود (مثلاً یک ستون واقعی)
 * و اگر آنجا نبود (مثل «accountId» که هیچ ستون نمایشی‌ای با این نام وجود ندارد) به
 * هویت خودِ ردیف (row.key — که buildRow همیشه با accountId پر می‌کند) برمی‌گردد. این
 * یعنی ReportGroupingSpec به هیچ فیلد دومی نیاز ندارد؛ «accountId» یک مقدار مفهومی
 * است، نه نام یک ستون.
 */
function buildGroups(
  rows: readonly ReportRow[],
  grouping: ReportGroupingSpec | null | undefined,
  columns: readonly ReportColumnSpec[],
): ReportGroup[] {
  if (!grouping) {
    return [{ key: null, header: null, rows: [...rows], subtotal: null }]
  }

  const order: string[] = []
  const buckets = new Map<string, ReportRow[]>()
  for (const row of rows) {
    const groupKey = row.values[grouping.key] ?? row.key
    if (!buckets.has(groupKey)) {
      order.push(groupKey)
      buckets.set(groupKey, [])
    }
    buckets.get(groupKey)!.push(row)
  }

  return order.map((groupKey) => {
    const groupRows = buckets.get(groupKey)!
    return {
      key: groupKey,
      header: buildGroupHeader(groupRows[0], columns),
      rows: groupRows,
      subtotal: buildGroupSubtotal(groupRows, columns),
    }
  })
}

/**
 * کارت ۳۶ — گارد یک اثر جانبی که Finding ۲ باز کرد و هیچ ردیف پذیرشی امتحانش
 * نمی‌کند، پس اینجا مستند است: `rollupToLevel` (rollup.ts، کارت ۲۶، read-only برای
 * این کارت) همیشه خروجی‌اش را با `code.localeCompare` مرتب می‌کند. برای گزارش‌های
 * حساب‌محور همین درست است. ولی دفتر روزنامه (JOURNAL_LINES_DETAIL) دیگر `code` را
 * برای شمارهٔ سند overload نمی‌کند — `code` واقعاً کد حساب است (رفع Finding ۲) — پس
 * همان مرتب‌سازی حالا ردیف‌های دفتر روزنامه را بر مبنای کد حساب به‌هم می‌ریزد و ترتیب
 * زمانی (entryDate ← شمارهٔ سند ← شمارهٔ ردیف) که dataset با orderBy تضمین کرده را دور
 * می‌ریزد — دقیقاً همان «ترتیب کل» که «build» بند ۳ این کارت گفته حفظ شود.
 *
 * چون هر ردیف خطی به یک accountId مجازی یکتا (line.id) نگاشته می‌شود و parentId آن
 * null است، rollupToLevel هرگز دو ردیف خطی را در یک bucket ادغام نمی‌کند — مجموعهٔ
 * accountId های خروجی دقیقاً همان مجموعهٔ rawRows است، فقط با ترتیب اشتباه. پس ترتیب
 * اصلی dataset (که «مهم» این کارت آن را تضمین‌شده می‌داند) از rawRows بازیابی می‌شود،
 * بدون نیاز به لمس rollup.ts. برای dataset های حساب‌محور (هیچ ردیفی `.line` ندارد)
 * این تابع no-op است — ترتیب امروزیِ کد-محور برای تراز آزمایشی/دفتر کل/معین دست‌نخورده
 * می‌ماند (رد پذیرش ۴).
 */
function restoreLineOrder(rolled: RolledUpRow[], rawRows: readonly RawAggregateRow[]): RolledUpRow[] {
  if (!rawRows.some((row) => row.line)) return rolled
  const originalIndex = new Map(rawRows.map((row, index) => [row.accountId, index]))
  return [...rolled].sort((a, b) => (originalIndex.get(a.accountId) ?? 0) - (originalIndex.get(b.accountId) ?? 0))
}

export interface RunReportDeps {
  /** فقط برای تست — dataset واقعی را جایگزین می‌کند تا هیچ db ای لازم نباشد. */
  dataset?: DatasetFn
}

/**
 * تعریف + پارامتر → نتیجهٔ گزارش. تراز آزمایشی صرفاً یک مقدار «definition» روی همین
 * تابع است — هیچ شاخهٔ کد جدایی برایش نیست (ت۳۵).
 */
export async function runReport(
  scope: ReportScope,
  definition: ReportDefinitionShape,
  rawParams: Record<string, unknown>,
  deps: RunReportDeps = {},
): Promise<ReportResult> {
  const params = resolveReportParams(definition.parameters, rawParams)
  const dataset = deps.dataset ?? (await resolveDefaultDataset(definition.dataset))

  const rawRows = await dataset(scope, params)
  // rollup.ts (کارت ۲۶) برای این کارت read-only است، پس RolledUpRow شکلش عوض نمی‌شود —
  // خط سند/تاریخ/شرح از خودِ rawRows با یک lookup روی accountId خوانده می‌شود
  // (ایمن چون هر ردیف خطی accountId مجازی یکتای خودش را دارد، هرگز در rollup ادغام نمی‌شود).
  const lineByAccountId = new Map(
    rawRows.filter((row): row is RawAggregateRow & { line: RawAggregateRowLine } => Boolean(row.line)).map((row) => [row.accountId, row.line]),
  )

  const requestedLevel = (typeof params.level === 'string' ? params.level : 'TAFSILI') as AccountLevel
  const rolled = restoreLineOrder(rollupToLevel(rawRows, requestedLevel), rawRows)

  const includeZeroRows = params.includeZeroRows === true
  const filtered = includeZeroRows ? rolled : rolled.filter((row) => !isZeroRow(row))

  const maxRows = definition.maxRows ?? DEFAULT_MAX_ROWS
  const truncated = filtered.length > maxRows
  const pageRows = truncated ? filtered.slice(0, maxRows) : filtered

  const columns = resolveActiveColumns(definition, params)
  const rows = pageRows.map((row) => buildRow(row, lineByAccountId))
  const footer = computeFooter(rows, columns)
  const meta = buildMeta({ scope, definition, params, rowCount: filtered.length, truncated })

  // ت۴۹ (کارت ۳۶): تراز آزمایشی (grouping: null) همان یک گروه تباهیدهٔ همیشگی را
  // می‌گیرد. دفتر کل/معین (grouping غیر null) واقعاً به‌ازای حساب گروه‌بندی می‌شوند —
  // buildGroups تنها جایی است که این شاخه تصمیم گرفته می‌شود.
  const groups = buildGroups(rows, definition.grouping, columns)

  return { columns, groups, footer, meta }
}
