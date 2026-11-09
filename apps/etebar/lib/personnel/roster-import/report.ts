import type { ParsedRosterRow, RosterPlanCounts, RosterReportEntry, RosterReportKind, RosterReportSeverity } from './types'

/**
 * شدت هر نوع ردیف گزارش. «خطا» = ردیف اعمال نشد، به‌جز `INVALID_NATIONAL_CODE` که طبق §۷.۱ ردیف
 * با کد ملی `null` ساخته/به‌روز می‌شود ولی در گزارش خطا می‌آید.
 */
export const REPORT_SEVERITY: Record<RosterReportKind, RosterReportSeverity> = {
  NAME_INVALID: 'error',
  INVALID_NATIONAL_CODE: 'error',
  MISSING_PERSONNEL_CODE: 'error',
  DUPLICATE_IN_FILE: 'error',
  CODE_CONFLICT: 'error',
  DELETED_RECORD: 'error',
  UNKNOWN_ATTENDANCE: 'error',
  MISSING_NATIONAL_CODE: 'warning',
  CODE_NOT_FILLED: 'warning',
  AMBIGUOUS_NAME: 'warning',
  POSSIBLE_DUPLICATE: 'warning',
  NAME_NOT_UPDATED_VERIFIED: 'warning',
  OVERLAP: 'warning',
  UNMATCHED: 'warning',
  REMOVED: 'info',
}

export function entryFromRow(
  sheetName: string,
  kind: RosterReportKind,
  row: ParsedRosterRow,
  value?: string | null,
): RosterReportEntry {
  return {
    sheetName,
    row: row.rowNumber,
    kind,
    severity: REPORT_SEVERITY[kind],
    personnelCode: row.personnelCode,
    nationalCode: row.nationalCode ?? row.rawNationalCode,
    name: row.firstName && row.lastName ? `${row.firstName} ${row.lastName}` : row.rawName,
    ...(value !== undefined ? { value } : {}),
  }
}

export function countSeverities(entries: RosterReportEntry[]): Pick<RosterPlanCounts, 'errorCount' | 'warningCount'> {
  let errorCount = 0
  let warningCount = 0
  for (const e of entries) {
    if (e.severity === 'error') errorCount++
    else if (e.severity === 'warning' && e.kind !== 'UNMATCHED') warningCount++
  }
  return { errorCount, warningCount }
}

export interface ReportCsvLabels {
  kind: (kind: RosterReportKind) => string
  severity: (severity: RosterReportSeverity) => string
  headers: {
    sheetName: string
    row: string
    severity: string
    kind: string
    personnelCode: string
    nationalCode: string
    name: string
    value: string
  }
}

function csvCell(value: string | number | null | undefined): string {
  if (value == null) return ''
  const text = String(value)
  return /[",\n\r]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text
}

/**
 * گزارش قابل دانلود (CSV با BOM تا اکسل UTF-8 فارسی را درست باز کند). برچسب‌ها از بیرون
 * می‌آیند (i18n در کلاینت، `fa.json` در route سرور) تا این تابع خالص و بی‌زبان بماند.
 */
export function buildReportCsv(entries: RosterReportEntry[], labels: ReportCsvLabels): string {
  const h = labels.headers
  const lines = [[h.sheetName, h.row, h.severity, h.kind, h.personnelCode, h.nationalCode, h.name, h.value].map(csvCell).join(',')]
  for (const e of entries) {
    lines.push(
      [
        e.sheetName.trim(),
        e.row,
        labels.severity(e.severity),
        labels.kind(e.kind),
        // کدها با پیشوند tab تا اکسل صفرهای ابتدای کد ملی را حذف نکند
        e.personnelCode ? `\t${e.personnelCode}` : null,
        e.nationalCode ? `\t${e.nationalCode}` : null,
        e.name,
        e.value ?? null,
      ]
        .map(csvCell)
        .join(','),
    )
  }
  return `﻿${lines.join('\r\n')}\r\n`
}
