/**
 * هم‌سان‌سازی دادهٔ فعلی production با فایل مرجع سهامداران (SHAREHOLDER_REGISTER.md §۷) —
 * تشخیص ستون + پارس ردیف + برنامه‌ریزی تغییرات، همه خالص (بدون Prisma) طبق الگوی
 * `lib/personnel/roster-import/{detect,parse-rows,plan-list}.ts`. لایهٔ Prisma فقط در
 * `scripts/reconcile-shareholder-register.ts` است.
 */
import { normalizePersianText } from '@atlas/excel-import'
import { toLatinDigits } from '@atlas/kyc/utils'
import {
  normalizeReconcileBirthDate,
  normalizeReconcileMobile,
  normalizeReconcileNationalCode,
  normalizeReconcileNumber,
  normalizeReconcileText,
} from './reconcile-normalize'

export type ShareholderField =
  | 'membershipNumber'
  | 'nationalCode'
  | 'firstName'
  | 'lastName'
  | 'fatherName'
  | 'idIssuePlace'
  | 'idBookletNumber'
  | 'birthDate'
  | 'mobile'
  | 'initialQuantity'
  | 'totalQuantity'
  | 'workPlace'

export type ShareholderColumnMapping = Partial<Record<ShareholderField, number>>

/** سرستون‌های شناخته‌شده — بر اساس جدول تحلیل §۲ سند */
const HEADER_ALIASES: Record<ShareholderField, readonly string[]> = {
  membershipNumber: ['شمارهعضویت'],
  nationalCode: ['کدملی', 'شمارهملی'],
  firstName: ['نام'],
  lastName: ['نامخانوادگی', 'فامیلی'],
  fatherName: ['نامپدر'],
  idIssuePlace: ['محلصدور'],
  idBookletNumber: ['شش', 'شمارهشناسنامه'],
  birthDate: ['تت', 'تاریختولد'],
  mobile: ['تلفنهمراه', 'موبایل', 'شمارهموبایل'],
  initialQuantity: ['تعدادسهاماولیه'],
  totalQuantity: ['تعدادسهامبههمراهسود', 'تعدادسهامبههمراه سود'.replace(/\s/g, '')],
  workPlace: ['محلخدمت'],
}

function compactText(value: unknown): string {
  if (value == null) return ''
  return normalizePersianText(toLatinDigits(String(value))).replace(/[\s‌]+/g, '')
}

function fieldForHeader(header: unknown): ShareholderField | null {
  const text = compactText(header)
  if (!text) return null
  for (const [field, aliases] of Object.entries(HEADER_ALIASES) as [ShareholderField, readonly string[]][]) {
    if (aliases.includes(text)) return field
  }
  return null
}

const HEADER_SCAN_ROWS = 10

/** ردیف سرستون = اولین ردیف (از ۱۰ ردیف اول) با دست‌کم سه سرستون شناخته‌شده */
export function findShareholderHeaderRow(rows: unknown[][]): number {
  for (let i = 0; i < Math.min(rows.length, HEADER_SCAN_ROWS); i++) {
    const known = (rows[i] ?? []).filter((cell) => fieldForHeader(cell) !== null).length
    if (known >= 3) return i
  }
  return 0
}

export function detectShareholderColumns(rows: unknown[][], headerRowIndex: number): ShareholderColumnMapping {
  const header = rows[headerRowIndex] ?? []
  const mapping: ShareholderColumnMapping = {}
  for (let col = 0; col < header.length; col++) {
    const field = fieldForHeader(header[col])
    if (field && mapping[field] === undefined) mapping[field] = col
  }
  return mapping
}

export interface ShareholderFileRow {
  rowNumber: number
  membershipNumber: number | null
  nationalCode: string | null
  nationalCodeInvalid: boolean
  firstName: string | null
  lastName: string | null
  fatherName: string | null
  idIssuePlace: string | null
  idBookletNumber: string | null
  birthDate: string | null
  birthDateMalformed: boolean
  mobile: string | null
  initialQuantity: number | null
  totalQuantity: number | null
  workPlace: string | null
}

function pick(row: unknown[], mapping: ShareholderColumnMapping, field: ShareholderField): unknown {
  const col = mapping[field]
  return col === undefined ? undefined : row[col]
}

export function parseShareholderRows(rows: unknown[][], headerRowIndex: number, mapping: ShareholderColumnMapping): ShareholderFileRow[] {
  const mappedColumns = Object.values(mapping).filter((c): c is number => c !== undefined)
  const parsed: ShareholderFileRow[] = []

  for (let i = headerRowIndex + 1; i < rows.length; i++) {
    const row = rows[i] ?? []
    if (mappedColumns.every((col) => row[col] == null || String(row[col]).trim() === '')) continue

    const { nationalCode, invalid } = normalizeReconcileNationalCode(pick(row, mapping, 'nationalCode'))
    const { birthDate, malformed } = normalizeReconcileBirthDate(pick(row, mapping, 'birthDate'))

    parsed.push({
      rowNumber: i + 1,
      membershipNumber: normalizeReconcileNumber(pick(row, mapping, 'membershipNumber')),
      nationalCode,
      nationalCodeInvalid: invalid,
      firstName: normalizeReconcileText(pick(row, mapping, 'firstName')),
      lastName: normalizeReconcileText(pick(row, mapping, 'lastName')),
      fatherName: normalizeReconcileText(pick(row, mapping, 'fatherName')),
      idIssuePlace: normalizeReconcileText(pick(row, mapping, 'idIssuePlace')),
      idBookletNumber: normalizeReconcileText(pick(row, mapping, 'idBookletNumber')),
      birthDate,
      birthDateMalformed: malformed,
      mobile: normalizeReconcileMobile(pick(row, mapping, 'mobile')),
      initialQuantity: normalizeReconcileNumber(pick(row, mapping, 'initialQuantity')),
      totalQuantity: normalizeReconcileNumber(pick(row, mapping, 'totalQuantity')),
      workPlace: normalizeReconcileText(pick(row, mapping, 'workPlace')),
    })
  }

  return parsed
}

// ---------------------------------------------------------------------------
// برنامه‌ریزی تغییرات (§۷ گام‌های ۲ تا ۶)
// ---------------------------------------------------------------------------

export interface ExistingPersonnelForReconcile {
  id: string
  nationalCode: string | null
  /** فیلد رشته‌ای منسوخ ورود دسته‌ای قبلی — fallback تطبیق وقتی کد ملی نیست/نامعتبر است */
  membershipNumber: string | null
  mobile: string | null
  birthDate: Date | string | null
  fatherName: string | null
  idBookletNumber: string | null
  identityVerifiedAt: Date | string | null
}

export interface ExistingShareForReconcile {
  personnelId: string
  membershipNumber: number | null
  quantity: number
}

export type ReconcileIssueKind =
  | 'NOT_FOUND'
  | 'INVALID_NATIONAL_CODE'
  | 'MALFORMED_BIRTH_DATE'
  | 'QUANTITY_LOWER_THAN_FILE'
  | 'MOBILE_DIFFERS_FROM_DB'
  | 'BIRTH_DATE_DIFFERS_FROM_DB'
  | 'DUPLICATE_MEMBERSHIP_NUMBER'
  | 'MISSING_MEMBERSHIP_NUMBER'

export type ReconcileSeverity = 'error' | 'warning' | 'info'

export interface ReconcileReportEntry {
  row: number
  kind: ReconcileIssueKind
  severity: ReconcileSeverity
  nationalCode: string | null
  membershipNumber: number | null
  detail?: string
}

export interface ReconcilePersonnelUpdate {
  idIssuePlace?: string
  workPlace?: string
  idBookletNumber?: string
  fatherName?: string
  birthDate?: string // جلالی — caller به میلادی تبدیل می‌کند
  mobile?: string
}

export interface ReconcilePlanItem {
  row: ShareholderFileRow
  personnelId: string
  membershipNumber: number
  initialQuantity: number
  workPlace: string | null
  idIssuePlace: string | null
  personnelUpdate: ReconcilePersonnelUpdate
}

export interface ReconcilePlan {
  items: ReconcilePlanItem[]
  report: ReconcileReportEntry[]
  maxMembershipNumber: number
}

/**
 * پارس‌شده‌ترین ردیف را از خودِ فایل می‌گیرد و با وضعیت فعلی دیتابیس (اسنپ‌شات — پرسنل + Share،
 * از caller) می‌سنجد. **هیچ مقدار موجود/تأییدشده را بازنویسی نمی‌کند** (گام ۵ سند): موبایل و
 * تاریخ تولد فقط اگر رکورد خالی باشد نوشته می‌شوند؛ نام پدر/ش‌ش فقط اگر خالی باشند.
 */
export function planReconciliation(
  rows: ShareholderFileRow[],
  existingPersonnel: readonly ExistingPersonnelForReconcile[],
  existingShares: readonly ExistingShareForReconcile[],
): ReconcilePlan {
  const byNationalCode = new Map(existingPersonnel.filter((p) => p.nationalCode).map((p) => [p.nationalCode, p]))
  const byLegacyMembership = new Map(existingPersonnel.filter((p) => p.membershipNumber).map((p) => [p.membershipNumber, p]))
  const shareByPersonnelId = new Map(existingShares.map((s) => [s.personnelId, s]))

  const report: ReconcileReportEntry[] = []
  const items: ReconcilePlanItem[] = []
  const seenMembershipNumbers = new Set<number>()
  let maxMembershipNumber = 0

  for (const row of rows) {
    if (row.membershipNumber != null) maxMembershipNumber = Math.max(maxMembershipNumber, row.membershipNumber)

    if (row.nationalCodeInvalid) {
      report.push({ row: row.rowNumber, severity: 'error', kind: 'INVALID_NATIONAL_CODE', nationalCode: null, membershipNumber: row.membershipNumber })
    }
    if (row.birthDateMalformed) {
      report.push({ row: row.rowNumber, severity: 'warning', kind: 'MALFORMED_BIRTH_DATE', nationalCode: row.nationalCode, membershipNumber: row.membershipNumber })
    }
    if (row.membershipNumber == null) {
      report.push({ row: row.rowNumber, severity: 'error', kind: 'MISSING_MEMBERSHIP_NUMBER', nationalCode: row.nationalCode, membershipNumber: null })
      continue
    }
    if (seenMembershipNumbers.has(row.membershipNumber)) {
      report.push({ row: row.rowNumber, severity: 'error', kind: 'DUPLICATE_MEMBERSHIP_NUMBER', nationalCode: row.nationalCode, membershipNumber: row.membershipNumber })
      continue
    }
    seenMembershipNumbers.add(row.membershipNumber)

    const legacyKey = row.membershipNumber != null ? String(row.membershipNumber).padStart(5, '0') : null
    const personnel =
      (row.nationalCode ? byNationalCode.get(row.nationalCode) : undefined) ??
      (legacyKey ? byLegacyMembership.get(legacyKey) ?? byLegacyMembership.get(String(row.membershipNumber)) : undefined)

    if (!personnel) {
      report.push({ row: row.rowNumber, severity: 'error', kind: 'NOT_FOUND', nationalCode: row.nationalCode, membershipNumber: row.membershipNumber })
      continue
    }

    const share = shareByPersonnelId.get(personnel.id)
    if (row.totalQuantity != null && share && share.quantity < row.totalQuantity) {
      report.push({
        row: row.rowNumber,
        severity: 'warning',
        kind: 'QUANTITY_LOWER_THAN_FILE',
        nationalCode: row.nationalCode,
        membershipNumber: row.membershipNumber,
        detail: `DB=${share.quantity} فایل=${row.totalQuantity}`,
      })
    }

    if (row.mobile && personnel.mobile && personnel.mobile !== row.mobile) {
      report.push({
        row: row.rowNumber,
        severity: 'info',
        kind: 'MOBILE_DIFFERS_FROM_DB',
        nationalCode: row.nationalCode,
        membershipNumber: row.membershipNumber,
        detail: `DB=${personnel.mobile} فایل=${row.mobile}`,
      })
    }

    // گام ۵: فقط اگر خالی — هرگز مقدار موجود/تأییدشده بازنویسی نمی‌شود
    const personnelUpdate: ReconcilePersonnelUpdate = {}
    if (row.idBookletNumber && !personnel.idBookletNumber) personnelUpdate.idBookletNumber = row.idBookletNumber
    if (row.fatherName && !personnel.fatherName) personnelUpdate.fatherName = row.fatherName
    if (row.mobile && !personnel.mobile && !personnel.identityVerifiedAt) personnelUpdate.mobile = row.mobile
    if (row.birthDate && !personnel.birthDate && !personnel.identityVerifiedAt) personnelUpdate.birthDate = row.birthDate

    items.push({
      row,
      personnelId: personnel.id,
      membershipNumber: row.membershipNumber,
      initialQuantity: row.initialQuantity ?? row.totalQuantity ?? 0,
      workPlace: row.workPlace,
      idIssuePlace: row.idIssuePlace,
      personnelUpdate,
    })
  }

  return { items, report, maxMembershipNumber }
}
