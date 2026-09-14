import { normalizePersianText } from '@atlas/excel-import'
import { isValidNationalCode, normalizeNationalCode, splitCombinedName, toLatinDigits } from '@atlas/kyc/utils'
import type { ParsedRosterRow, RosterColumnMapping, RosterField } from './types'

function cellText(value: unknown): string | null {
  if (value == null) return null
  const trimmed = String(value).trim()
  return trimmed === '' ? null : trimmed
}

/** شناسه‌ها (شماره پرسنلی، شماره پیمان): ارقام لاتین، بدون فاصله؛ `123456.0` متنیِ اکسل → `123456` */
function identifier(value: unknown): string | null {
  const text = cellText(value)
  if (text == null) return null
  const latin = toLatinDigits(text).replace(/\s+/g, '').replace(/\.0+$/, '')
  return latin === '' ? null : latin
}

function persianText(value: unknown): string | null {
  const text = cellText(value)
  if (text == null) return null
  const normalized = normalizePersianText(text)
  return normalized === '' ? null : normalized
}

function pick(row: unknown[], mapping: RosterColumnMapping, field: RosterField): unknown {
  const col = mapping[field]
  return col === undefined ? undefined : row[col]
}

/**
 * ردیف‌های داده (بعد از `headerRowIndex`) → ردیف‌های نرمال‌شده. ردیفی که همهٔ ستون‌های نگاشت‌شده‌اش
 * خالی است (فرمت‌بندی اضافهٔ انتهای برگه) کنار گذاشته می‌شود.
 *
 * - نام‌ها: `normalizePersianText` (ي→ی، ك→ک، فاصلهٔ اضافه)؛ ستون ترکیبی با `splitCombinedName`
 * - کد ملی: `normalizeNationalCode` (padding ۸/۹ رقمی) و فقط اگر checksum معتبر است نگه داشته می‌شود
 */
export function parseSheetRows(rows: unknown[][], headerRowIndex: number, mapping: RosterColumnMapping): ParsedRosterRow[] {
  const mappedColumns = Object.values(mapping).filter((c): c is number => c !== undefined)
  const parsed: ParsedRosterRow[] = []

  for (let i = headerRowIndex + 1; i < rows.length; i++) {
    const row = rows[i] ?? []
    if (mappedColumns.every((col) => cellText(row[col]) == null)) continue

    const rawNationalCode = identifier(pick(row, mapping, 'nationalCode'))
    const nationalCodeValid = rawNationalCode != null && isValidNationalCode(rawNationalCode)

    let firstName: string | null = null
    let lastName: string | null = null
    let rawName: string | null = null
    if (mapping.fullName !== undefined) {
      rawName = cellText(pick(row, mapping, 'fullName'))
      const split = rawName ? splitCombinedName(rawName) : null
      if (split) {
        firstName = split.firstName
        lastName = split.lastName
      }
    } else {
      firstName = persianText(pick(row, mapping, 'firstName'))
      lastName = persianText(pick(row, mapping, 'lastName'))
      rawName = [firstName, lastName].filter(Boolean).join(' ') || null
      if (!firstName || !lastName) {
        firstName = null
        lastName = null
      }
    }

    parsed.push({
      rowNumber: i + 1,
      personnelCode: identifier(pick(row, mapping, 'personnelCode')),
      nationalCode: nationalCodeValid ? normalizeNationalCode(rawNationalCode) : null,
      rawNationalCode,
      nationalCodeInvalid: rawNationalCode != null && !nationalCodeValid,
      firstName,
      lastName,
      rawName: rawName ? normalizePersianText(rawName) : null,
      position: persianText(pick(row, mapping, 'position')),
      contractorName: persianText(pick(row, mapping, 'contractorName')),
      contractorContractNo: identifier(pick(row, mapping, 'contractorContractNo')),
      attendanceRaw: cellText(pick(row, mapping, 'attendance')),
    })
  }

  return parsed
}
