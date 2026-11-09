import { compactText } from './detect'
import { countSeverities, entryFromRow, REPORT_SEVERITY } from './report'
import type {
  EmploymentType,
  ExistingPersonnel,
  MemberListType,
  ParsedRosterRow,
  RosterListType,
  RosterPlanCounts,
  RosterReportEntry,
  RosterWritableData,
} from './types'

/** §۶.۱: `rosterListType` → `employmentType` */
export const EMPLOYMENT_TYPE_FOR_LIST: Record<MemberListType, EmploymentType> = {
  PERMANENT: 'PERMANENT',
  DIRECT_CONTRACT: 'CONTRACT',
  CONTRACTOR: 'THIRD_PARTY',
}

/** اولویت هم‌پوشانی: PERMANENT > DIRECT_CONTRACT > CONTRACTOR (عدد بزرگ‌تر = اولویت بالاتر) */
export const LIST_PRIORITY: Record<MemberListType, number> = {
  PERMANENT: 3,
  DIRECT_CONTRACT: 2,
  CONTRACTOR: 1,
}

function isMemberListType(type: RosterListType | null): type is MemberListType {
  return type === 'PERMANENT' || type === 'DIRECT_CONTRACT' || type === 'CONTRACTOR'
}

export interface PlannedCreate {
  /** شناسهٔ موقت برای زنجیرهٔ پیش‌نمایش (`new:<sheet>:<row>`) */
  tempId: string
  rowNumber: number
  data: Required<Pick<RosterWritableData, 'firstName' | 'lastName'>> & RosterWritableData
}

export interface PlannedUpdate {
  id: string
  rowNumber: number
  data: RosterWritableData
}

export interface ListSheetPlan {
  sheetName: string
  listType: MemberListType
  listDate: string
  creates: PlannedCreate[]
  updates: PlannedUpdate[]
  /** LISTED → REMOVED */
  removedIds: string[]
  /** رکوردهای LISTED همین نوع قبل از ورود — مخرج هشدار «حذف‌شده‌ها > ۱۰٪» */
  listedBefore: number
  entries: RosterReportEntry[]
  counts: RosterPlanCounts
}

export function nameKey(firstName: string, lastName: string): string {
  return `${compactText(firstName)}|${compactText(lastName)}`
}

function isDeleted(p: ExistingPersonnel): boolean {
  return p.deletedAt != null
}

/**
 * برنامهٔ ورود یک برگهٔ لیست (PERMANENT / DIRECT_CONTRACT / CONTRACTOR) روی تصویر فعلی رکوردها —
 * بدون نوشتن. قواعد §۷.۱:
 *
 * - تطبیق: ۱. کد ملی ۲. شماره پرسنلی ۳. نام + نام خانوادگی فقط اگر دقیقاً یک رکورد سازگار
 *   (رکوردی که کد ملی/پرسنلیِ متفاوت با ردیف دارد، فرد دیگری است و سازگار نیست)
 * - به‌روزرسانی فقط `RosterWritableData`؛ نام فقط اگر رکورد احراز هویت نشده؛ کدها فقط اگر خالی‌اند
 * - رکوردی که در لیست با اولویت بالاتر LISTED است دست نمی‌خورد (گزارش «هم‌پوشان»)
 * - snapshot: LISTED همین نوع که در برگه نبود → REMOVED (حذف نمی‌شود)
 */
export function planListSheet(input: {
  sheetName: string
  listType: MemberListType
  listDate: string
  rows: ParsedRosterRow[]
  existing: ExistingPersonnel[]
}): ListSheetPlan {
  const { sheetName, listType, listDate, rows } = input
  const records = new Map(input.existing.map((p) => [p.id, { ...p }]))

  // ایندکس کدها رکوردهای حذف‌شده را هم دارد: unique constraint کد ملی/پرسنلی شاملشان است
  const byNational = new Map<string, ExistingPersonnel>()
  const byPersonnel = new Map<string, ExistingPersonnel>()
  const byName = new Map<string, Map<string, ExistingPersonnel>>()
  const index = (p: ExistingPersonnel, previous?: ExistingPersonnel) => {
    if (previous) byName.get(nameKey(previous.firstName, previous.lastName))?.delete(previous.id)
    if (p.nationalCode) byNational.set(p.nationalCode, p)
    if (p.personnelCode) byPersonnel.set(p.personnelCode, p)
    if (!isDeleted(p)) {
      const key = nameKey(p.firstName, p.lastName)
      byName.set(key, (byName.get(key) ?? new Map()).set(p.id, p))
    }
  }
  records.forEach((p) => index(p))

  const listedBefore = [...records.values()].filter(
    (p) => !isDeleted(p) && p.rosterStatus === 'LISTED' && p.rosterListType === listType,
  ).length

  const creates: PlannedCreate[] = []
  const updates: PlannedUpdate[] = []
  const entries: RosterReportEntry[] = []
  const seenIds = new Set<string>()
  const seenNational = new Set<string>()
  const seenPersonnel = new Set<string>()
  const report = (kind: Parameters<typeof entryFromRow>[1], row: ParsedRosterRow, value?: string | null) =>
    entries.push(entryFromRow(sheetName, kind, row, value))

  for (const row of rows) {
    if ((row.nationalCode && seenNational.has(row.nationalCode)) || (row.personnelCode && seenPersonnel.has(row.personnelCode))) {
      report('DUPLICATE_IN_FILE', row)
      continue
    }
    if (row.nationalCode) seenNational.add(row.nationalCode)
    if (row.personnelCode) seenPersonnel.add(row.personnelCode)

    if (row.nationalCodeInvalid) report('INVALID_NATIONAL_CODE', row, row.rawNationalCode)
    else if (!row.nationalCode) report('MISSING_NATIONAL_CODE', row)

    // ── تطبیق سه‌مرحله‌ای ──
    let match: ExistingPersonnel | undefined
    let matchedByCode = false
    const byCodeNational = row.nationalCode ? byNational.get(row.nationalCode) : undefined
    const byCodePersonnel = row.personnelCode ? byPersonnel.get(row.personnelCode) : undefined

    if (byCodeNational) {
      match = byCodeNational
      matchedByCode = true
      if (row.personnelCode && match.personnelCode && match.personnelCode !== row.personnelCode) {
        report('CODE_CONFLICT', row, match.personnelCode)
        if (!isDeleted(match)) seenIds.add(match.id)
        continue
      }
    } else if (byCodePersonnel) {
      match = byCodePersonnel
      matchedByCode = true
      if (row.nationalCode && match.nationalCode && match.nationalCode !== row.nationalCode) {
        report('CODE_CONFLICT', row, match.nationalCode)
        if (!isDeleted(match)) seenIds.add(match.id)
        continue
      }
    } else if (row.firstName && row.lastName) {
      const candidates = [...(byName.get(nameKey(row.firstName, row.lastName))?.values() ?? [])].filter(
        (c) => (!row.nationalCode || !c.nationalCode) && (!row.personnelCode || !c.personnelCode),
      )
      if (candidates.length === 1) match = candidates[0]
      else if (candidates.length > 1) report('AMBIGUOUS_NAME', row, String(candidates.length))
    }

    // ── تشخیص ردیف احتمالی تکراری (رکورد دوقلو با کدهای مکمل) ──
    // فقط برای تطبیق کدی (مرحله ۱ یا ۲)؛ رکورد دیگری با همین نام که کدهایش مکمل رکورد تطبیق‌یافته
    // باشند (یکی کد ملی دارد و دیگری شماره پرسنلی) نشانهٔ ادغام‌نشدن دستی دو ردیف است.
    if (match && matchedByCode && !isDeleted(match)) {
      const mk = nameKey(match.firstName, match.lastName)
      const namesakes = byName.get(mk)
      if (namesakes) {
        for (const [otherId, other] of namesakes) {
          if (otherId === match.id) continue
          if (
            (!match.nationalCode && other.nationalCode && !other.personnelCode) ||
            (!match.personnelCode && other.personnelCode && !other.nationalCode)
          ) {
            report('POSSIBLE_DUPLICATE', row, other.id)
            break
          }
        }
      }
    }

    if (match && isDeleted(match)) {
      report('DELETED_RECORD', row)
      continue
    }

    if (!row.firstName || !row.lastName) {
      report('NAME_INVALID', row, row.rawName)
      // رکورد پیدا‌شده با ردیف خطادار REMOVED نشود — داده ناقص است، نه غیبت فرد از لیست
      if (match) seenIds.add(match.id)
      continue
    }

    if (match) {
      const current = records.get(match.id)!
      seenIds.add(current.id)

      if (
        current.rosterStatus === 'LISTED' &&
        isMemberListType(current.rosterListType) &&
        LIST_PRIORITY[current.rosterListType] > LIST_PRIORITY[listType]
      ) {
        report('OVERLAP', row, current.rosterListType)
        continue
      }

      const data: RosterWritableData = {}
      if (current.firstName !== row.firstName || current.lastName !== row.lastName) {
        if (current.identityVerifiedAt == null) {
          data.firstName = row.firstName
          data.lastName = row.lastName
        } else {
          report('NAME_NOT_UPDATED_VERIFIED', row, `${current.firstName} ${current.lastName}`)
        }
      }
      if (!current.personnelCode && row.personnelCode) {
        if (byPersonnel.has(row.personnelCode)) report('CODE_NOT_FILLED', row, row.personnelCode)
        else data.personnelCode = row.personnelCode
      }
      if (!current.nationalCode && row.nationalCode) {
        if (byNational.has(row.nationalCode)) report('CODE_NOT_FILLED', row, row.nationalCode)
        else data.nationalCode = row.nationalCode
      }
      data.employmentType = EMPLOYMENT_TYPE_FOR_LIST[listType]
      if (row.position) data.position = row.position
      if (listType === 'CONTRACTOR') {
        data.contractorName = row.contractorName
        data.contractorContractNo = row.contractorContractNo
      }
      data.rosterStatus = 'LISTED'
      data.rosterListType = listType
      data.rosterListDate = listDate

      updates.push({ id: current.id, rowNumber: row.rowNumber, data })
      const updated = { ...current, ...data }
      records.set(current.id, updated)
      index(updated, current)
      continue
    }

    const tempId = `new:${sheetName}:${row.rowNumber}`
    const data: PlannedCreate['data'] = {
      firstName: row.firstName,
      lastName: row.lastName,
      personnelCode: row.personnelCode,
      nationalCode: row.nationalCode,
      position: row.position,
      employmentType: EMPLOYMENT_TYPE_FOR_LIST[listType],
      contractorName: listType === 'CONTRACTOR' ? row.contractorName : null,
      contractorContractNo: listType === 'CONTRACTOR' ? row.contractorContractNo : null,
      rosterStatus: 'LISTED',
      rosterListType: listType,
      rosterListDate: listDate,
    }
    creates.push({ tempId, rowNumber: row.rowNumber, data })
    const created = newRecord(tempId, data)
    records.set(tempId, created)
    seenIds.add(tempId)
    index(created)
  }

  const removed = [...records.values()].filter(
    (p) => !isDeleted(p) && p.rosterStatus === 'LISTED' && p.rosterListType === listType && !seenIds.has(p.id),
  )
  for (const p of removed) {
    entries.push({
      sheetName,
      row: null,
      kind: 'REMOVED',
      severity: REPORT_SEVERITY.REMOVED,
      personnelCode: p.personnelCode,
      nationalCode: p.nationalCode,
      name: `${p.firstName} ${p.lastName}`,
    })
  }

  return {
    sheetName,
    listType,
    listDate,
    creates,
    updates,
    removedIds: removed.map((p) => p.id),
    listedBefore,
    entries,
    counts: {
      totalRows: rows.length,
      createdCount: creates.length,
      updatedCount: updates.length,
      removedCount: removed.length,
      unmatchedCount: 0,
      ...countSeverities(entries),
    },
  }
}

function newRecord(id: string, data: PlannedCreate['data']): ExistingPersonnel {
  return {
    id,
    personnelCode: data.personnelCode ?? null,
    nationalCode: data.nationalCode ?? null,
    firstName: data.firstName,
    lastName: data.lastName,
    position: data.position ?? null,
    employmentType: data.employmentType ?? null,
    contractorName: data.contractorName ?? null,
    contractorContractNo: data.contractorContractNo ?? null,
    rosterStatus: data.rosterStatus ?? 'LISTED',
    rosterListType: data.rosterListType ?? null,
    rosterListDate: data.rosterListDate ?? null,
    attendanceStatus: 'PRESENT',
    attendanceListDate: null,
    identityVerifiedAt: null,
    deletedAt: null,
  }
}

/** اعمال برنامه روی تصویر درون‌حافظه — برای زنجیرهٔ پیش‌نمایش چند برگه (غیبت بعد از لیست‌ها) */
export function applyListPlan(existing: ExistingPersonnel[], plan: ListSheetPlan): ExistingPersonnel[] {
  const updates = new Map(plan.updates.map((u) => [u.id, u.data]))
  const removed = new Set(plan.removedIds)
  const next = existing.map((p) => {
    let record = p
    const data = updates.get(p.id)
    if (data) record = { ...record, ...data }
    if (removed.has(p.id)) record = { ...record, rosterStatus: 'REMOVED' }
    return record
  })
  for (const c of plan.creates) next.push(newRecord(c.tempId, c.data))
  return next
}
