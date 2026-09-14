import { normalizePersianText } from '@atlas/excel-import'
import { isValidJalaliDate, toLatinDigits } from '@atlas/kyc/utils'
import type { RosterColumnMapping, RosterField, RosterListType } from './types'

/** متن سرستون/نام برگه برای مقایسه: حروف عربی → فارسی، بدون فاصله و نیم‌فاصله */
export function compactText(value: unknown): string {
  if (value == null) return ''
  return normalizePersianText(toLatinDigits(String(value))).replace(/[\s\u200c]+/g, '')
}

/**
 * نوع لیست پیش‌فرض از نام برگه (§۷.۱ مرحلهٔ ۱): «غیبت»→ATTENDANCE، «رسمی»→PERMANENT،
 * «قرارداد»→DIRECT_CONTRACT، «جاری»/«شاغلین»→CONTRACTOR. نام برگه‌های واقعی فاصلهٔ انتهایی دارند.
 */
export function detectListType(sheetName: string): RosterListType | null {
  const name = compactText(sheetName)
  if (name.includes('غیبت')) return 'ATTENDANCE'
  if (name.includes('رسمی')) return 'PERMANENT'
  if (name.includes('قرارداد')) return 'DIRECT_CONTRACT'
  if (name.includes('جاری') || name.includes('شاغلین')) return 'CONTRACTOR'
  return null
}

/**
 * تاریخ لیست پیش‌فرض از اولین عدد ۸ رقمی معتبر (`14050611` → `1405/06/11`) در نام‌های داده‌شده
 * به ترتیب (اول نام برگه، بعد نام فایل). نامعتبر/بدون عدد → `null` (wizard دستی می‌گیرد).
 */
export function detectListDate(...names: (string | null | undefined)[]): string | null {
  for (const name of names) {
    if (!name) continue
    const matches = toLatinDigits(name).match(/(?<!\d)\d{8}(?!\d)/g) ?? []
    for (const digits of matches) {
      const date = `${digits.slice(0, 4)}/${digits.slice(4, 6)}/${digits.slice(6, 8)}`
      if (isValidJalaliDate(date)) return date
    }
  }
  return null
}

/** سرستون‌های شناخته‌شده (بعد از `compactText`) — تطبیق دقیق، نه substring («نام» زیررشتهٔ همه است) */
const HEADER_ALIASES: Record<RosterField, readonly string[]> = {
  personnelCode: ['شمارهپرسنلی', 'کدپرسنلی'],
  nationalCode: ['کدملی', 'شمارهملی'],
  fullName: ['نامونامخانوادگی', 'نامخانوادگیونام'],
  firstName: ['نام'],
  lastName: ['نامخانوادگی', 'فامیلی'],
  position: ['عنوانشغلی', 'سمت'],
  contractorName: ['عنوانپیمان'],
  contractorContractNo: ['شمارهپیمان'],
  attendance: ['وضعیت', 'حضور', 'غیبت', 'وضعیتحضور'],
}

function fieldForHeader(header: unknown): RosterField | null {
  const text = compactText(header)
  if (!text) return null
  for (const [field, aliases] of Object.entries(HEADER_ALIASES) as [RosterField, readonly string[]][]) {
    if (aliases.includes(text)) return field
  }
  return null
}

const HEADER_SCAN_ROWS = 10

/**
 * ردیف سرستون = اولین ردیف (از ۱۰ ردیف اول) با دست‌کم دو سرستون شناخته‌شده.
 * الگوریتم `analyzeExcelFile` («ردیف با بیشترین سلول پر») روی برگهٔ غیبت غلط است: ردیف‌های
 * «غیبت/مامور» یک سلول بیشتر از سرستون (که ستون چهارمش بی‌نام است) دارند.
 */
export function findHeaderRow(rows: unknown[][]): number {
  for (let i = 0; i < Math.min(rows.length, HEADER_SCAN_ROWS); i++) {
    const known = (rows[i] ?? []).filter((cell) => fieldForHeader(cell) !== null).length
    if (known >= 2) return i
  }
  return 0
}

function isBlank(value: unknown): boolean {
  return value == null || String(value).trim() === ''
}

/**
 * نگاشت پیش‌فرض ستون‌ها از سرستون‌ها. در برگهٔ غیبت اگر ستون «وضعیت» نام نداشت، اولین ستون
 * بی‌نام که در داده مقدار دارد «وضعیت» فرض می‌شود. در برگه‌های لیست ستون‌های بی‌نام نادیده‌اند
 * (ستون پنجم بی‌نام برگهٔ رسمی واقعی).
 */
export function detectColumnMapping(
  rows: unknown[][],
  headerRowIndex: number,
  listType: RosterListType | null,
): RosterColumnMapping {
  const header = rows[headerRowIndex] ?? []
  const width = Math.max(header.length, ...rows.slice(headerRowIndex + 1).map((r) => r.length), 0)
  const mapping: RosterColumnMapping = {}

  for (let col = 0; col < width; col++) {
    const field = fieldForHeader(header[col])
    if (field && mapping[field] === undefined) mapping[field] = col
  }

  // «نام و نام خانوادگی» ترکیبی مقدم است؛ اگر هست، نام/خانوادگی جدا بی‌معنی‌اند
  if (mapping.fullName !== undefined) {
    delete mapping.firstName
    delete mapping.lastName
  }

  if (listType === 'ATTENDANCE') {
    if (mapping.attendance === undefined) {
      for (let col = 0; col < width; col++) {
        if (!isBlank(header[col])) continue
        const hasData = rows.slice(headerRowIndex + 1).some((r) => !isBlank(r[col]))
        if (hasData) {
          mapping.attendance = col
          break
        }
      }
    }
  } else {
    delete mapping.attendance
  }

  return mapping
}

export type MappingProblem = 'NAME_COLUMN_REQUIRED' | 'IDENTIFIER_COLUMN_REQUIRED' | 'PERSONNEL_CODE_COLUMN_REQUIRED' | 'ATTENDANCE_COLUMN_REQUIRED'

/** ستون‌های لازم هر نوع برگه؛ آرایهٔ خالی = نگاشت کافی است */
export function validateMapping(listType: RosterListType, mapping: RosterColumnMapping): MappingProblem[] {
  if (listType === 'ATTENDANCE') {
    const problems: MappingProblem[] = []
    if (mapping.personnelCode === undefined) problems.push('PERSONNEL_CODE_COLUMN_REQUIRED')
    if (mapping.attendance === undefined) problems.push('ATTENDANCE_COLUMN_REQUIRED')
    return problems
  }
  const problems: MappingProblem[] = []
  const hasName = mapping.fullName !== undefined || (mapping.firstName !== undefined && mapping.lastName !== undefined)
  if (!hasName) problems.push('NAME_COLUMN_REQUIRED')
  if (mapping.personnelCode === undefined && mapping.nationalCode === undefined) problems.push('IDENTIFIER_COLUMN_REQUIRED')
  return problems
}
