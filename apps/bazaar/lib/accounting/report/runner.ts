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
  ReportColumnSpec,
  ReportDefinitionShape,
  ReportGroup,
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

function buildRowValues(row: RolledUpRow): Record<string, string> {
  const zero = BigInt(0)
  const openingNet = row.openingDebit - row.openingCredit
  const closingNet = openingNet + row.turnoverDebit - row.turnoverCredit

  return {
    code: row.code,
    name: row.name,
    openingDebit: (openingNet > zero ? openingNet : zero).toString(),
    openingCredit: (openingNet < zero ? -openingNet : zero).toString(),
    turnoverDebit: row.turnoverDebit.toString(),
    turnoverCredit: row.turnoverCredit.toString(),
    closingDebit: (closingNet > zero ? closingNet : zero).toString(),
    closingCredit: (closingNet < zero ? -closingNet : zero).toString(),
  }
}

/** ت۴۴: هشدار ماهیت — یک فراخوان checkBalanceAgainstNature روی مانده‌ی پایان دوره. */
function buildRow(row: RolledUpRow): ReportRow {
  const openingNet = row.openingDebit - row.openingCredit
  const closingNet = openingNet + row.turnoverDebit - row.turnoverCredit
  const natureResult = checkBalanceAgainstNature({ nature: row.nature, balance: closingNet })

  return {
    key: row.accountId,
    values: buildRowValues(row),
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

  const requestedLevel = (typeof params.level === 'string' ? params.level : 'TAFSILI') as AccountLevel
  const rolled = rollupToLevel(rawRows, requestedLevel)

  const includeZeroRows = params.includeZeroRows === true
  const filtered = includeZeroRows ? rolled : rolled.filter((row) => !isZeroRow(row))

  const maxRows = definition.maxRows ?? DEFAULT_MAX_ROWS
  const truncated = filtered.length > maxRows
  const pageRows = truncated ? filtered.slice(0, maxRows) : filtered

  const columns = resolveActiveColumns(definition, params)
  const rows = pageRows.map((row) => buildRow(row))
  const footer = computeFooter(rows, columns)
  const meta = buildMeta({ scope, definition, params, rowCount: filtered.length, truncated })

  // ت۴۹: تراز آزمایشی حالت تباهیدهٔ شکل گروه‌بندی‌شده است — یک گروه، key: null، بدون
  // سربرگ/جمع‌میانی. گزارش‌های گروه‌بندی‌شدهٔ واقعی (دفتر کل، کارت ۳۲) این را با
  // definition.grouping پر می‌کنند بدون اینکه این تابع دوباره نوشته شود.
  const group: ReportGroup = { key: null, header: null, rows, subtotal: null }

  return { columns, groups: [group], footer, meta }
}
