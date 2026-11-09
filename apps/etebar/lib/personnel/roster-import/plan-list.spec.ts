import { describe, expect, it } from 'vitest'
import { applyListPlan, planListSheet } from './plan-list'
import { exceedsRemovalThreshold } from './plan-workbook'
import { person, row } from './test-helpers'
import { ROSTER_WRITABLE_KEYS, type ExistingPersonnel, type MemberListType, type ParsedRosterRow } from './types'

const plan = (listType: MemberListType, rows: ParsedRosterRow[], existing: ExistingPersonnel[]) =>
  planListSheet({ sheetName: 'برگه', listType, listDate: '1405/06/11', rows, existing })

const kinds = (p: ReturnType<typeof plan>) => p.entries.map((e) => e.kind)

describe('planListSheet — تطبیق سه‌مرحله‌ای', () => {
  it('۱. کد ملی مقدم بر شماره پرسنلی است', () => {
    const existing = [
      person({ id: 'a', nationalCode: '0020000014', personnelCode: null }),
      person({ id: 'b', nationalCode: null, personnelCode: '900001' }),
    ]
    const p = plan('PERMANENT', [row({ nationalCode: '0020000014', personnelCode: '900002', firstName: 'علی', lastName: 'آزمایشی' })], existing)
    expect(p.updates.map((u) => u.id)).toEqual(['a'])
    expect(p.updates[0].data.personnelCode).toBe('900002') // کد خالی رکورد پر شد
  })

  it('۲. شماره پرسنلی وقتی کد ملی ردیف خالی است', () => {
    const existing = [person({ id: 'a', personnelCode: '900008', nationalCode: null })]
    const p = plan('PERMANENT', [row({ personnelCode: '900008', firstName: 'لیلا', lastName: 'بی کد' })], existing)
    expect(p.updates.map((u) => u.id)).toEqual(['a'])
    expect(kinds(p)).toEqual(['MISSING_NATIONAL_CODE'])
  })

  it('۳. نام + نام خانوادگی فقط اگر دقیقاً یک رکورد سازگار (ي/ك عربی برابر)', () => {
    const existing = [person({ id: 'a', firstName: 'علي', lastName: 'پيمانكار' })]
    const p = plan('CONTRACTOR', [row({ nationalCode: '0020000022', firstName: 'علی', lastName: 'پیمانکار' })], existing)
    expect(p.updates.map((u) => u.id)).toEqual(['a'])
    expect(p.updates[0].data).toMatchObject({ nationalCode: '0020000022', firstName: 'علی', lastName: 'پیمانکار' })
  })

  it('نام مشترک با دو رکورد → رکورد جدید + هشدار؛ رکوردی با کد ملی متفاوت سازگار نیست', () => {
    const existing = [
      person({ id: 'a', firstName: 'رضا', lastName: 'آزمون' }),
      person({ id: 'b', firstName: 'رضا', lastName: 'آزمون' }),
      person({ id: 'c', firstName: 'سارا', lastName: 'تستی', nationalCode: '0020000030' }),
    ]
    const p = plan(
      'PERMANENT',
      [
        row({ personnelCode: '900003', firstName: 'رضا', lastName: 'آزمون' }),
        row({ nationalCode: '0020000049', firstName: 'سارا', lastName: 'تستی' }),
      ],
      existing,
    )
    expect(p.updates).toHaveLength(0)
    expect(p.creates).toHaveLength(2)
    expect(kinds(p)).toContain('AMBIGUOUS_NAME')
  })

  it('کد ملی و شماره پرسنلی به دو فرد متفاوت → خطا، بدون تغییر و بدون REMOVED', () => {
    const existing = [
      person({ id: 'a', nationalCode: '0020000014', personnelCode: '900001', rosterStatus: 'LISTED', rosterListType: 'PERMANENT' }),
    ]
    const p = plan('PERMANENT', [row({ nationalCode: '0020000014', personnelCode: '900099', firstName: 'علی', lastName: 'آزمایشی' })], existing)
    expect(kinds(p)).toEqual(['CODE_CONFLICT'])
    expect(p.updates).toHaveLength(0)
    expect(p.removedIds).toEqual([])
    expect(p.counts.errorCount).toBe(1)
  })

  it('کد متعلق به پرسنل حذف‌شده → خطا (unique constraint اجازهٔ ساخت نمی‌دهد)', () => {
    const existing = [person({ id: 'a', nationalCode: '0020000014', deletedAt: new Date() })]
    const p = plan('PERMANENT', [row({ nationalCode: '0020000014', firstName: 'علی', lastName: 'آزمایشی' })], existing)
    expect(kinds(p)).toEqual(['DELETED_RECORD'])
    expect(p.creates).toHaveLength(0)
  })

  it('ردیف تکراری در فایل', () => {
    const p = plan(
      'PERMANENT',
      [
        row({ personnelCode: '900001', firstName: 'علی', lastName: 'آزمایشی' }),
        row({ personnelCode: '900001', firstName: 'علی', lastName: 'آزمایشی' }),
      ],
      [],
    )
    expect(p.creates).toHaveLength(1)
    expect(kinds(p)).toContain('DUPLICATE_IN_FILE')
  })
})

describe('planListSheet — ساخت و به‌روزرسانی', () => {
  it('رکورد جدید با وضعیت لیست و نوع استخدام نگاشت‌شده', () => {
    const p = plan('DIRECT_CONTRACT', [row({ personnelCode: '910001', nationalCode: '0020000030', firstName: 'مجید', lastName: 'کارگر' })], [])
    expect(p.creates[0].data).toMatchObject({
      personnelCode: '910001',
      nationalCode: '0020000030',
      employmentType: 'CONTRACT',
      rosterStatus: 'LISTED',
      rosterListType: 'DIRECT_CONTRACT',
      rosterListDate: '1405/06/11',
    })
    expect(p.counts).toMatchObject({ totalRows: 1, createdCount: 1, updatedCount: 0 })
  })

  it('کد ملی نامعتبر: ردیف ساخته می‌شود با کد ملی null و در گزارش خطا', () => {
    const p = plan(
      'CONTRACTOR',
      [row({ rawNationalCode: '0020000999', nationalCodeInvalid: true, firstName: 'حامد', lastName: 'بی اعتبار' })],
      [],
    )
    expect(p.creates[0].data.nationalCode).toBeNull()
    expect(p.entries[0]).toMatchObject({ kind: 'INVALID_NATIONAL_CODE', severity: 'error', value: '0020000999' })
  })

  it('نام بدون «/» → خطا؛ رکورد پیدا‌شده REMOVED نمی‌شود و ساخته هم نمی‌شود', () => {
    const existing = [person({ id: 'a', personnelCode: '900011', rosterStatus: 'LISTED', rosterListType: 'PERMANENT' })]
    const p = plan('PERMANENT', [row({ personnelCode: '900011', rawName: 'بدون اسلش' }), row({ personnelCode: '900012', rawName: 'بدون اسلش' })], existing)
    expect(kinds(p)).toEqual(['MISSING_NATIONAL_CODE', 'NAME_INVALID', 'MISSING_NATIONAL_CODE', 'NAME_INVALID'])
    expect(p.creates).toHaveLength(0)
    expect(p.updates).toHaveLength(0)
    expect(p.removedIds).toEqual([])
  })

  it('نام رکورد احراز‌شده بازنویسی نمی‌شود (هشدار)؛ نام رکورد احراز‌نشده نرمال می‌شود', () => {
    const existing = [
      person({ id: 'v', personnelCode: '900001', firstName: 'علي', lastName: 'قدیمی', identityVerifiedAt: new Date() }),
      person({ id: 'u', personnelCode: '900002', firstName: 'مريم', lastName: 'نمونه' }),
    ]
    const p = plan(
      'PERMANENT',
      [
        row({ personnelCode: '900001', firstName: 'علی', lastName: 'جدید' }),
        row({ personnelCode: '900002', firstName: 'مریم', lastName: 'نمونه' }),
      ],
      existing,
    )
    const byId = Object.fromEntries(p.updates.map((u) => [u.id, u.data]))
    expect(byId.v.firstName).toBeUndefined()
    expect(byId.v.lastName).toBeUndefined()
    expect(byId.u).toMatchObject({ firstName: 'مریم', lastName: 'نمونه' })
    expect(kinds(p)).toContain('NAME_NOT_UPDATED_VERIFIED')
  })

  it('کد پرسنلی خالی رکورد با کدی که مال رکورد دیگری است پر نمی‌شود', () => {
    const existing = [
      person({ id: 'a', nationalCode: '0020000014' }),
      person({ id: 'b', personnelCode: '900001', nationalCode: '0020000022' }),
    ]
    const p = plan('PERMANENT', [row({ nationalCode: '0020000014', personnelCode: '900001', firstName: 'نام', lastName: 'خانوادگی' })], existing)
    expect(p.updates[0].id).toBe('a')
    expect(p.updates[0].data.personnelCode).toBeUndefined()
    expect(kinds(p)).toEqual(['CODE_NOT_FILLED'])
  })

  it('هرگز mobile، birthDate، userId یا snapshot احراز هویت نوشته نمی‌شود', () => {
    const full = {
      ...person({ id: 'a', personnelCode: '900001', firstName: 'قدیم', lastName: 'نام' }),
      mobile: '09120000000',
      birthDate: new Date('1990-03-21'),
      userId: 'user-1',
      identityVerifiedNationalCode: '0020000014',
      identityVerifiedBirthDate: '1369/01/01',
      mobileVerifiedAt: new Date(),
      mobileVerifiedNumber: '09120000000',
      mobileVerifiedNationalCode: '0020000014',
      identityReviewStatus: 'NONE',
      attendanceStatus: 'ABSENT' as const,
    }
    const p = plan(
      'CONTRACTOR',
      [row({ personnelCode: '900001', nationalCode: '0020000014', firstName: 'جدید', lastName: 'نام', position: 'راننده', contractorName: 'پیمان', contractorContractNo: '47001' })],
      [full],
    )
    for (const u of p.updates) {
      for (const key of Object.keys(u.data)) expect(ROSTER_WRITABLE_KEYS).toContain(key)
    }
    for (const c of p.creates) {
      for (const key of Object.keys(c.data)) expect(ROSTER_WRITABLE_KEYS).toContain(key)
    }
    const [after] = applyListPlan([full], p) as (typeof full)[]
    expect(after).toMatchObject({
      mobile: full.mobile,
      birthDate: full.birthDate,
      userId: full.userId,
      identityVerifiedNationalCode: full.identityVerifiedNationalCode,
      identityVerifiedBirthDate: full.identityVerifiedBirthDate,
      mobileVerifiedNumber: full.mobileVerifiedNumber,
      mobileVerifiedNationalCode: full.mobileVerifiedNationalCode,
      attendanceStatus: 'ABSENT', // ورود لیست به حضور دست نمی‌زند
      firstName: 'جدید',
      employmentType: 'THIRD_PARTY',
      contractorName: 'پیمان',
    })
  })
})

describe('planListSheet — POSSIBLE_DUPLICATE (رکورد دوقلو با کدهای مکمل)', () => {
  it('الف. ردیف با شماره پرسنلی تطبیق می‌خورد و رکورد دیگری با همین نام و کد ملی (بدون پرسنلی) وجود دارد → POSSIBLE_DUPLICATE + به‌روزرسانی اعمال می‌شود', () => {
    const existing = [
      // رکورد «دوقلو B»: شماره پرسنلی دارد، کد ملی ندارد
      person({ id: 'twin-b', firstName: 'علی', lastName: 'صادقی', personnelCode: '800001', nationalCode: null }),
      // رکورد «اصلی A»: کد ملی دارد، شماره پرسنلی ندارد
      person({ id: 'real-a', firstName: 'علی', lastName: 'صادقی', nationalCode: '0020000091', personnelCode: null }),
    ]
    const p = plan('PERMANENT', [row({ personnelCode: '800001', firstName: 'علی', lastName: 'صادقی' })], existing)
    // تطبیق روی twin-b انجام شده و به‌روزرسانی هم هست
    expect(p.updates.map((u) => u.id)).toContain('twin-b')
    // هشدار POSSIBLE_DUPLICATE هم گزارش شده
    expect(kinds(p)).toContain('POSSIBLE_DUPLICATE')
    const dupEntry = p.entries.find((e) => e.kind === 'POSSIBLE_DUPLICATE')
    expect(dupEntry?.value).toBe('real-a')
    expect(dupEntry?.severity).toBe('warning')
  })

  it('ب. هم‌نامانی با دو کد ملی متفاوت → POSSIBLE_DUPLICATE گزارش نمی‌شود', () => {
    const existing = [
      person({ id: 'x', firstName: 'مریم', lastName: 'احمدی', nationalCode: '0020000011', personnelCode: null }),
      person({ id: 'y', firstName: 'مریم', lastName: 'احمدی', nationalCode: '0020000022', personnelCode: null }),
    ]
    // تطبیق با کد ملی روی x؛ y کد ملی دارد پس مکمل نیست
    const p = plan('PERMANENT', [row({ nationalCode: '0020000011', firstName: 'مریم', lastName: 'احمدی' })], existing)
    expect(kinds(p)).not.toContain('POSSIBLE_DUPLICATE')
  })

  it('ج. رکورد مکمل حذف‌شده باشد → POSSIBLE_DUPLICATE گزارش نمی‌شود', () => {
    const existing = [
      person({ id: 'twin-b', firstName: 'رضا', lastName: 'کریمی', personnelCode: '800002', nationalCode: null }),
      // رکورد مکمل حذف شده است
      person({ id: 'real-a', firstName: 'رضا', lastName: 'کریمی', nationalCode: '0020000033', personnelCode: null, deletedAt: new Date() }),
    ]
    const p = plan('PERMANENT', [row({ personnelCode: '800002', firstName: 'رضا', lastName: 'کریمی' })], existing)
    expect(kinds(p)).not.toContain('POSSIBLE_DUPLICATE')
  })
})

describe('planListSheet — snapshot و REMOVED', () => {
  const listed = (id: string, code: string, type: MemberListType = 'PERMANENT') =>
    person({ id, personnelCode: code, firstName: id, lastName: 'x', rosterStatus: 'LISTED', rosterListType: type })

  it('LISTED همین نوع که در برگه نیست → REMOVED؛ نوع دیگر و حذف‌شده دست نمی‌خورند', () => {
    const existing = [
      listed('a', '1'),
      listed('b', '2'),
      listed('c', '3', 'CONTRACTOR'),
      { ...listed('d', '4'), deletedAt: new Date() },
      person({ id: 'e', personnelCode: '5', rosterStatus: 'NOT_LISTED' }),
    ]
    const p = plan('PERMANENT', [row({ personnelCode: '1', firstName: 'a', lastName: 'x' })], existing)
    expect(p.removedIds).toEqual(['b'])
    expect(p.listedBefore).toBe(2)
    expect(p.entries.find((e) => e.kind === 'REMOVED')).toMatchObject({ row: null, personnelCode: '2', severity: 'info' })
    const after = applyListPlan(existing, p)
    expect(after.find((r) => r.id === 'b')?.rosterStatus).toBe('REMOVED')
    expect(after).toHaveLength(existing.length) // حذف نمی‌شود
  })

  it('رکورد REMOVED که دوباره در لیست آمد → LISTED', () => {
    const existing = [person({ id: 'a', personnelCode: '1', firstName: 'a', lastName: 'x', rosterStatus: 'REMOVED', rosterListType: 'PERMANENT' })]
    const p = plan('PERMANENT', [row({ personnelCode: '1', firstName: 'a', lastName: 'x' })], existing)
    expect(p.updates[0].data.rosterStatus).toBe('LISTED')
  })

  it('هشدار قرمز وقتی حذف‌شده‌ها > ۱۰٪', () => {
    expect(exceedsRemovalThreshold({ listedBefore: 10, removedIds: ['a'] })).toBe(false)
    expect(exceedsRemovalThreshold({ listedBefore: 10, removedIds: ['a', 'b'] })).toBe(true)
    expect(exceedsRemovalThreshold({ listedBefore: 0, removedIds: [] })).toBe(false)
  })
})

describe('planListSheet — اولویت هم‌پوشانی PERMANENT > DIRECT_CONTRACT > CONTRACTOR', () => {
  const overlapPerson = (type: MemberListType) =>
    person({ id: 'o', nationalCode: '0020000014', personnelCode: '900009', firstName: 'یوسف', lastName: 'مثالی', rosterStatus: 'LISTED', rosterListType: type, employmentType: 'PERMANENT' })

  it('لیست پایین‌تر رکورد LISTED در لیست بالاتر را تغییر نمی‌دهد و REMOVED هم نمی‌کند', () => {
    const existing = [overlapPerson('PERMANENT'), person({ id: 'k', nationalCode: '0020000022', rosterStatus: 'LISTED', rosterListType: 'CONTRACTOR' })]
    const p = plan('CONTRACTOR', [row({ nationalCode: '0020000014', firstName: 'یوسف', lastName: 'مثالی' })], existing)
    expect(p.updates).toHaveLength(0)
    expect(p.entries[0]).toMatchObject({ kind: 'OVERLAP', severity: 'warning', value: 'PERMANENT' })
    expect(p.removedIds).toEqual(['k'])
  })

  it('DIRECT_CONTRACT هم بر CONTRACTOR مقدم است', () => {
    const p = plan('CONTRACTOR', [row({ nationalCode: '0020000014', firstName: 'یوسف', lastName: 'مثالی' })], [overlapPerson('DIRECT_CONTRACT')])
    expect(kinds(p)).toEqual(['OVERLAP'])
  })

  it('لیست بالاتر رکورد LISTED در لیست پایین‌تر را به نوع خودش منتقل می‌کند', () => {
    const p = plan('PERMANENT', [row({ nationalCode: '0020000014', personnelCode: '900009', firstName: 'یوسف', lastName: 'مثالی' })], [overlapPerson('CONTRACTOR')])
    expect(p.updates[0].data).toMatchObject({ rosterListType: 'PERMANENT', employmentType: 'PERMANENT', rosterStatus: 'LISTED' })
  })

  it('رکورد REMOVED از لیست بالاتر، هم‌پوشان نیست', () => {
    const removed = { ...overlapPerson('PERMANENT'), rosterStatus: 'REMOVED' as const }
    const p = plan('CONTRACTOR', [row({ nationalCode: '0020000014', firstName: 'یوسف', lastName: 'مثالی' })], [removed])
    expect(p.updates[0].data.rosterListType).toBe('CONTRACTOR')
  })
})
