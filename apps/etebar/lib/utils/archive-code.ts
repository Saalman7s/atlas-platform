import { db } from '@/lib/db'
import { getJalaliMonth, getJalaliYear } from '@atlas/persian-date'

/**
 * کدهای موضوع بایگانی — فرمت فشرده YYYYMMSSNNNNN (۱۳ رقم)
 */
export const ARCHIVE_SUBJECTS = {
  CREDIT_REQUEST: '01',
  PURCHASE_REQUEST: '02',
  INTRODUCTION: '03',
  INSTALLMENT: '04',
  PROMOTION: '05',
  CONTRACT: '06',
} as const

export type ArchiveSubject = (typeof ARCHIVE_SUBJECTS)[keyof typeof ARCHIVE_SUBJECTS]

const ARCHIVE_CODE_PATTERN = /^\d{13}$/
const MAX_SERIAL = 99999

function buildPrefix(subject: ArchiveSubject, date: Date = new Date()): string {
  const year = getJalaliYear(date)
  const month = getJalaliMonth(date).toString().padStart(2, '0')
  return `${year}${month}${subject}`
}

async function findLastSerial(
  organizationId: string,
  prefix: string,
  subject: ArchiveSubject,
): Promise<number> {
  if (subject === ARCHIVE_SUBJECTS.INTRODUCTION) {
    const last = await db.introduction.findFirst({
      where: {
        organizationId,
        introNumber: { startsWith: prefix },
      },
      orderBy: { introNumber: 'desc' },
      select: { introNumber: true },
    })
    if (last?.introNumber) {
      const serial = parseInt(last.introNumber.slice(prefix.length), 10)
      if (!Number.isNaN(serial)) return serial
    }
    return 0
  }

  // سایر موضوعات در session‌های بعدی به جدول/فیلد مربوطه وصل می‌شوند
  return 0
}

/**
 * تولید شماره بایگانی یونیک
 * فرمت: YYYY (4) + MM (2) + SS (2) + NNNNN (5) — مثال: 1405010300003
 */
export async function generateArchiveCode(
  organizationId: string,
  subject: ArchiveSubject,
  date: Date = new Date(),
): Promise<string> {
  const prefix = buildPrefix(subject, date)
  const lastSerial = await findLastSerial(organizationId, prefix, subject)
  const nextSerial = lastSerial + 1

  if (nextSerial > MAX_SERIAL) {
    throw new Error('تعداد اسناد در این موضوع و ماه به حداکثر رسیده است')
  }

  return `${prefix}${nextSerial.toString().padStart(5, '0')}`
}

export function validateArchiveCode(code: string): boolean {
  return ARCHIVE_CODE_PATTERN.test(code)
}

export function parseArchiveCode(code: string): {
  year: number
  month: number
  subject: string
  serial: number
} | null {
  if (!validateArchiveCode(code)) return null

  return {
    year: parseInt(code.slice(0, 4), 10),
    month: parseInt(code.slice(4, 6), 10),
    subject: code.slice(6, 8),
    serial: parseInt(code.slice(8, 13), 10),
  }
}
