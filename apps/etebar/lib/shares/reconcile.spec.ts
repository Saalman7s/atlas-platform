import { describe, expect, it } from 'vitest'
import {
  detectShareholderColumns,
  findShareholderHeaderRow,
  parseShareholderRows,
  planReconciliation,
  type ExistingPersonnelForReconcile,
  type ExistingShareForReconcile,
} from './reconcile'

const HEADER = [
  'ردیف',
  'شماره مسلسل',
  'شماره عضویت',
  'نام',
  'نام خانوادگی',
  'کد ملی',
  'محل صدور',
  'نام پدر',
  'ش ش',
  'ت ت',
  'ارزش اسمی',
  'تعداد سهام اولیه',
  'تعداد سهام به همراه سود',
  'محل خدمت',
  'تلفن همراه',
]

// کد ملی معتبر (checksum)
const NC1 = '0030000017'
const NC2 = '0030000025'

function row(overrides: Partial<Record<string, unknown>> = {}) {
  const base = {
    ردیف: 1,
    'شماره مسلسل': 'ت-گ-الف-1',
    'شماره عضویت': 1,
    نام: 'علی',
    'نام خانوادگی': 'آزمایشی',
    'کد ملی': NC1,
    'محل صدور': 'مشهد',
    'نام پدر': 'حسن',
    'ش ش': '1001',
    'ت ت': '59/ 9/ 18',
    'ارزش اسمی': 1_000_000,
    'تعداد سهام اولیه': 10,
    'تعداد سهام به همراه سود': 20,
    'محل خدمت': 'منطقهٔ یک',
    'تلفن همراه': '9120000001',
    ...overrides,
  }
  return HEADER.map((h) => base[h as keyof typeof base])
}

describe('findShareholderHeaderRow + detectShareholderColumns', () => {
  it('سرستون را پیدا و ستون‌ها را نگاشت می‌کند', () => {
    const rows = [HEADER, row()]
    const headerRowIndex = findShareholderHeaderRow(rows)
    expect(headerRowIndex).toBe(0)
    const mapping = detectShareholderColumns(rows, headerRowIndex)
    expect(mapping.nationalCode).toBe(HEADER.indexOf('کد ملی'))
    expect(mapping.membershipNumber).toBe(HEADER.indexOf('شماره عضویت'))
    expect(mapping.totalQuantity).toBe(HEADER.indexOf('تعداد سهام به همراه سود'))
  })
})

describe('parseShareholderRows', () => {
  it('ردیف سالم را کامل نرمال می‌کند', () => {
    const rows = [HEADER, row()]
    const mapping = detectShareholderColumns(rows, 0)
    const parsed = parseShareholderRows(rows, 0, mapping)
    expect(parsed).toHaveLength(1)
    expect(parsed[0]).toMatchObject({
      membershipNumber: 1,
      nationalCode: NC1,
      nationalCodeInvalid: false,
      birthDate: '1359/09/18',
      mobile: '09120000001',
      initialQuantity: 10,
      totalQuantity: 20,
    })
  })

  it('کد ملی نامعتبر → nationalCode=null و nationalCodeInvalid=true', () => {
    const rows = [HEADER, row({ 'کد ملی': '0030000999' })]
    const parsed = parseShareholderRows(rows, 0, detectShareholderColumns(rows, 0))
    expect(parsed[0].nationalCode).toBeNull()
    expect(parsed[0].nationalCodeInvalid).toBe(true)
  })

  it('تاریخ بدشکل → birthDateMalformed=true', () => {
    const rows = [HEADER, row({ 'ت ت': 'نامعلوم' })]
    const parsed = parseShareholderRows(rows, 0, detectShareholderColumns(rows, 0))
    expect(parsed[0].birthDateMalformed).toBe(true)
  })

  it('ردیف کاملاً خالی نادیده گرفته می‌شود', () => {
    const rows = [HEADER, row(), HEADER.map(() => null)]
    const parsed = parseShareholderRows(rows, 0, detectShareholderColumns(rows, 0))
    expect(parsed).toHaveLength(1)
  })
})

describe('planReconciliation', () => {
  const personnel: ExistingPersonnelForReconcile[] = [
    { id: 'p1', nationalCode: NC1, membershipNumber: null, mobile: null, birthDate: null, fatherName: null, idBookletNumber: null, identityVerifiedAt: null },
    { id: 'p2', nationalCode: null, membershipNumber: '00002', mobile: '09120000002', birthDate: new Date('1360/01/01'), fatherName: 'رضا', idBookletNumber: '1002', identityVerifiedAt: new Date() },
  ]

  it('تطبیق با کد ملی → آیتم برنامه با فیلدهای خالی پر می‌شود', () => {
    const rows = [HEADER, row()]
    const parsed = parseShareholderRows(rows, 0, detectShareholderColumns(rows, 0))
    const plan = planReconciliation(parsed, personnel, [])
    expect(plan.items).toHaveLength(1)
    expect(plan.items[0].personnelId).toBe('p1')
    expect(plan.items[0].personnelUpdate.mobile).toBe('09120000001')
    expect(plan.items[0].personnelUpdate.fatherName).toBe('حسن')
    expect(plan.report.filter((r) => r.severity === 'error')).toHaveLength(0)
  })

  it('تطبیق fallback با شمارهٔ عضویت رشته‌ای قدیمی وقتی کد ملی نیست', () => {
    const rows = [HEADER, row({ 'شماره عضویت': 2, 'کد ملی': null })]
    const parsed = parseShareholderRows(rows, 0, detectShareholderColumns(rows, 0))
    const plan = planReconciliation(parsed, personnel, [])
    expect(plan.items[0].personnelId).toBe('p2')
  })

  it('رکورد تأییدشده (identityVerifiedAt) → موبایل/تاریخ تولد فایل بازنویسی نمی‌شود', () => {
    const rows = [HEADER, row({ 'شماره عضویت': 2, 'کد ملی': null, 'تلفن همراه': '9129999999' })]
    const parsed = parseShareholderRows(rows, 0, detectShareholderColumns(rows, 0))
    const plan = planReconciliation(parsed, personnel, [])
    expect(plan.items[0].personnelUpdate.mobile).toBeUndefined()
  })

  it('کد ملی بدون رکورد → NOT_FOUND، آیتم برنامه ساخته نمی‌شود', () => {
    const rows = [HEADER, row({ 'کد ملی': NC2 })]
    const parsed = parseShareholderRows(rows, 0, detectShareholderColumns(rows, 0))
    const plan = planReconciliation(parsed, personnel, [])
    expect(plan.items).toHaveLength(0)
    expect(plan.report[0]).toMatchObject({ kind: 'NOT_FOUND', severity: 'error' })
  })

  it('شمارهٔ عضویت تکراری در فایل → دومی DUPLICATE_MEMBERSHIP_NUMBER', () => {
    const rows = [HEADER, row(), row({ 'کد ملی': NC2, ردیف: 2 })]
    // هر دو ردیف شمارهٔ عضویت ۱ دارند (پیش‌فرض row())
    const parsed = parseShareholderRows(rows, 0, detectShareholderColumns(rows, 0))
    const plan = planReconciliation(parsed, [...personnel, { id: 'p3', nationalCode: NC2, membershipNumber: null, mobile: null, birthDate: null, fatherName: null, idBookletNumber: null, identityVerifiedAt: null }], [])
    expect(plan.items).toHaveLength(1)
    expect(plan.report.some((r) => r.kind === 'DUPLICATE_MEMBERSHIP_NUMBER')).toBe(true)
  })

  it('موجودی DB کمتر از «به همراه سود» فایل → هشدار QUANTITY_LOWER_THAN_FILE', () => {
    const rows = [HEADER, row({ 'تعداد سهام به همراه سود': 25 })]
    const parsed = parseShareholderRows(rows, 0, detectShareholderColumns(rows, 0))
    const shares: ExistingShareForReconcile[] = [{ personnelId: 'p1', membershipNumber: null, quantity: 20 }]
    const plan = planReconciliation(parsed, personnel, shares)
    expect(plan.report.some((r) => r.kind === 'QUANTITY_LOWER_THAN_FILE')).toBe(true)
  })

  it('maxMembershipNumber از بیشینهٔ ستون شمارهٔ عضویت فایل محاسبه می‌شود', () => {
    const rows = [HEADER, row({ 'شماره عضویت': 5 }), row({ 'شماره عضویت': 12, 'کد ملی': NC2 })]
    const parsed = parseShareholderRows(rows, 0, detectShareholderColumns(rows, 0))
    const plan = planReconciliation(parsed, personnel, [])
    expect(plan.maxMembershipNumber).toBe(12)
  })
})
