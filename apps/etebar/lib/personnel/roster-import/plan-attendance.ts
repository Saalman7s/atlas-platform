import { compactText } from './detect'
import { countSeverities, entryFromRow } from './report'
import type { AttendanceStatus, ExistingPersonnel, ParsedRosterRow, RosterPlanCounts, RosterReportEntry } from './types'

/**
 * مقدار ستون وضعیت برگهٔ غیبت: خالی → `null` (حاضر)؛ «غیبت» → ABSENT؛ «مامور»/«مأمور» → ON_MISSION؛
 * هر چیز دیگر → `'UNKNOWN'`. مقدارهای واقعی فاصلهٔ انتهایی دارند (`'غیبت '`).
 */
export function parseAttendanceMark(raw: string | null): Exclude<AttendanceStatus, 'PRESENT'> | null | 'UNKNOWN' {
  const text = compactText(raw) // «مأمور» → «مامور» (أ→ا در normalizePersianText)
  if (text === '') return null
  if (text === 'غیبت') return 'ABSENT'
  if (text === 'مامور') return 'ON_MISSION'
  return 'UNKNOWN'
}

export interface AttendanceSheetPlan {
  sheetName: string
  listDate: string
  absentIds: string[]
  onMissionIds: string[]
  /** رکوردهایی که وضعیت حضورشان واقعاً عوض می‌شود (از جمله برگشت به PRESENT) */
  changedIds: string[]
  /** غیرحاضر قبلی → PRESENT */
  resetCount: number
  entries: RosterReportEntry[]
  counts: RosterPlanCounts
}

/**
 * برنامهٔ برگهٔ غیبت (§۷.۱) — snapshot کامل: همهٔ پرسنل (حذف‌نشده) → PRESENT، سپس «غیبت» → ABSENT
 * و «مامور» → ON_MISSION. تطبیق **فقط** با شماره پرسنلی. مقدار ناشناخته → خطای ردیف بدون تغییر؛
 * شماره پرسنلی بدون رکورد → `unmatchedCount`.
 */
export function planAttendanceSheet(input: {
  sheetName: string
  listDate: string
  rows: ParsedRosterRow[]
  existing: ExistingPersonnel[]
}): AttendanceSheetPlan {
  const { sheetName, listDate, rows } = input
  const active = input.existing.filter((p) => p.deletedAt == null)
  const byPersonnel = new Map(active.filter((p) => p.personnelCode).map((p) => [p.personnelCode!, p]))

  const entries: RosterReportEntry[] = []
  const marks = new Map<string, Exclude<AttendanceStatus, 'PRESENT'>>()
  const seenCodes = new Map<string, Exclude<AttendanceStatus, 'PRESENT'> | null>()
  let unmatchedCount = 0

  for (const row of rows) {
    if (!row.personnelCode) {
      entries.push(entryFromRow(sheetName, 'MISSING_PERSONNEL_CODE', row))
      continue
    }
    const mark = parseAttendanceMark(row.attendanceRaw)
    if (mark === 'UNKNOWN') {
      entries.push(entryFromRow(sheetName, 'UNKNOWN_ATTENDANCE', row, row.attendanceRaw))
      continue
    }
    if (seenCodes.has(row.personnelCode)) {
      if (seenCodes.get(row.personnelCode) !== mark) entries.push(entryFromRow(sheetName, 'DUPLICATE_IN_FILE', row, row.attendanceRaw))
      continue
    }
    seenCodes.set(row.personnelCode, mark)

    const record = byPersonnel.get(row.personnelCode)
    if (!record) {
      unmatchedCount++
      entries.push(entryFromRow(sheetName, 'UNMATCHED', row, row.attendanceRaw))
      continue
    }
    if (mark) marks.set(record.id, mark)
  }

  const changedIds: string[] = []
  let resetCount = 0
  for (const p of active) {
    const next = marks.get(p.id) ?? 'PRESENT'
    if (next !== p.attendanceStatus) {
      changedIds.push(p.id)
      if (next === 'PRESENT') resetCount++
    }
  }

  const absentIds = [...marks].filter(([, m]) => m === 'ABSENT').map(([id]) => id)
  const onMissionIds = [...marks].filter(([, m]) => m === 'ON_MISSION').map(([id]) => id)

  return {
    sheetName,
    listDate,
    absentIds,
    onMissionIds,
    changedIds,
    resetCount,
    entries,
    counts: {
      totalRows: rows.length,
      createdCount: 0,
      updatedCount: changedIds.length,
      removedCount: 0,
      unmatchedCount,
      ...countSeverities(entries),
    },
  }
}

export function applyAttendancePlan(existing: ExistingPersonnel[], plan: AttendanceSheetPlan): ExistingPersonnel[] {
  const absent = new Set(plan.absentIds)
  const onMission = new Set(plan.onMissionIds)
  return existing.map((p) => {
    if (p.deletedAt != null) return p
    const attendanceStatus: AttendanceStatus = absent.has(p.id) ? 'ABSENT' : onMission.has(p.id) ? 'ON_MISSION' : 'PRESENT'
    return { ...p, attendanceStatus, attendanceListDate: plan.listDate }
  })
}
