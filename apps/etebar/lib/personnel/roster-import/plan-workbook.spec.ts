import { readFileSync } from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'
import { detectColumnMapping, detectListDate, detectListType, findHeaderRow } from './detect'
import { applySheetPlan, orderActiveSheets, planWorkbook, validateSheetConfigs, type SheetPlan } from './plan-workbook'
import { readWorkbook } from './read-workbook'
import { person } from './test-helpers'
import type { ExistingPersonnel, RawSheet, RosterSheetConfig } from './types'

const FIXTURES = path.resolve(__dirname, '../../../scripts/fixtures/roster')

async function load(fileName: string) {
  const sheets = await readWorkbook(readFileSync(path.join(FIXTURES, fileName)))
  const configs: RosterSheetConfig[] = sheets.map((s) => {
    const listType = detectListType(s.name)
    const headerRowIndex = findHeaderRow(s.rows)
    return {
      sheetName: s.name,
      listType,
      listDate: detectListDate(s.name, fileName) ?? '',
      headerRowIndex,
      mapping: detectColumnMapping(s.rows, headerRowIndex, listType),
    }
  })
  return { sheets, configs }
}

/** اجرای پشت‌سرهم برنامه‌ها روی تصویر — شبیه‌سازی commit چند فایل پشت هم */
function run(configs: RosterSheetConfig[], sheets: RawSheet[], existing: ExistingPersonnel[]) {
  const plans = planWorkbook(configs, sheets, existing)
  const after = plans.reduce(applySheetPlan, existing)
  return { plans, after }
}

const listPlan = (plans: SheetPlan[], type: string) => plans.find((p) => p.kind === 'list' && p.listType === type) as Extract<SheetPlan, { kind: 'list' }>
const attendancePlan = (plans: SheetPlan[]) => plans.find((p) => p.kind === 'attendance') as Extract<SheetPlan, { kind: 'attendance' }>

describe('فایل ساختگی «گزارش کارکنان» سه‌برگه (سناریو ۱ جدول ۸.۴)', () => {
  it('تشخیص نوع، تاریخ و ستون‌ها از نام برگه‌های با فاصلهٔ انتهایی', async () => {
    const { configs } = await load('staff-report-14050611.xlsx')
    expect(configs.map((c) => [c.sheetName, c.listType, c.listDate])).toEqual([
      ['کارکنان رسمی 14050611', 'PERMANENT', '1405/06/11'],
      ['کارکنان قرارداد مستقیم کارگری ', 'DIRECT_CONTRACT', '1405/06/11'],
      ['غیبت ', 'ATTENDANCE', '1405/06/11'],
    ])
    expect(configs[2].mapping).toEqual({ personnelCode: 1, fullName: 2, attendance: 3 })
    expect(validateSheetConfigs(configs, configs.map((c) => c.sheetName))).toEqual([])
  })

  it('غیبت آخر اجرا می‌شود و رکوردهای تازه‌ساختهٔ همان فایل علامت می‌خورند', async () => {
    const { sheets, configs } = await load('staff-report-14050611.xlsx')
    const reversed = [...configs].reverse()
    expect(orderActiveSheets(reversed).map((c) => c.listType)).toEqual(['PERMANENT', 'DIRECT_CONTRACT', 'ATTENDANCE'])

    const { plans, after } = run(reversed, sheets, [])
    const permanent = listPlan(plans, 'PERMANENT')
    expect(permanent.counts).toMatchObject({ totalRows: 10, createdCount: 10, removedCount: 0 })
    expect(permanent.entries.map((e) => e.kind)).toEqual(['MISSING_NATIONAL_CODE'])
    expect(listPlan(plans, 'DIRECT_CONTRACT').counts.createdCount).toBe(3)

    const att = attendancePlan(plans)
    expect(att.absentIds).toHaveLength(2)
    expect(att.onMissionIds).toHaveLength(1)
    expect(att.counts.unmatchedCount).toBe(2)

    const byCode = Object.fromEntries(after.map((p) => [p.personnelCode, p]))
    expect(byCode['900002']).toMatchObject({ attendanceStatus: 'ABSENT', firstName: 'مریم', lastName: 'نمونه پور' })
    expect(byCode['900007'].attendanceStatus).toBe('ABSENT')
    expect(byCode['900005'].attendanceStatus).toBe('ON_MISSION')
    expect(byCode['900006']).toMatchObject({ attendanceStatus: 'PRESENT', firstName: 'سارا', lastName: 'تستی' })
    expect(byCode['910001']).toMatchObject({ firstName: 'مجید', lastName: 'کارگر', employmentType: 'CONTRACT' })
    expect(byCode['900008']).toMatchObject({ nationalCode: null, firstName: 'لیلا' })
  })

  it('ورود دوباره بدون یک نفر (سناریو ۲) → فقط همان نفر REMOVED و بدون ساخت تکراری', async () => {
    const first = await load('staff-report-14050611.xlsx')
    const { after: afterFirst } = run(first.configs, first.sheets, [])
    const idsFirst = afterFirst.map((p, i) => ({ ...p, id: `db-${i}` }))

    const second = await load('staff-report-14050612-minus-one.xlsx')
    const { plans, after } = run(second.configs, second.sheets, idsFirst)
    const permanent = listPlan(plans, 'PERMANENT')
    expect(permanent.counts).toMatchObject({ createdCount: 0, updatedCount: 9, removedCount: 1 })
    expect(after.find((p) => p.personnelCode === '900010')).toMatchObject({ rosterStatus: 'REMOVED', rosterListDate: '1405/06/11' })
    expect(after.filter((p) => p.rosterStatus === 'LISTED' && p.rosterListType === 'PERMANENT').every((p) => p.rosterListDate === '1405/06/12')).toBe(true)
    expect(after).toHaveLength(idsFirst.length)
  })
})

describe('فایل ساختگی «لیست شاغلین» پیمانکاری (سناریو ۳)', () => {
  it('هم‌پوشان با رسمی نوعش حفظ می‌شود؛ کد ملی نامعتبر و ردیف بی‌نام در گزارش', async () => {
    const staff = await load('staff-report-14050611.xlsx')
    const { after: afterStaff } = run(staff.configs, staff.sheets, [])

    const contractors = await load('contractors-14050609.xlsx')
    expect(contractors.configs[0]).toMatchObject({ listType: 'CONTRACTOR', listDate: '1405/06/09' })
    const { plans, after } = run(contractors.configs, contractors.sheets, afterStaff)
    const plan = listPlan(plans, 'CONTRACTOR')

    expect(plan.entries.map((e) => e.kind).sort()).toEqual(['INVALID_NATIONAL_CODE', 'NAME_INVALID', 'OVERLAP'])
    expect(plan.counts).toMatchObject({ totalRows: 6, createdCount: 4, updatedCount: 0, errorCount: 2, warningCount: 1 })

    const overlap = after.find((p) => p.personnelCode === '900009')
    expect(overlap).toMatchObject({ rosterListType: 'PERMANENT', employmentType: 'PERMANENT', contractorName: null })
    expect(after.find((p) => p.lastName === 'بی اعتبار')).toMatchObject({ nationalCode: null, rosterListType: 'CONTRACTOR' })
    expect(after.find((p) => p.firstName === 'زینب')).toMatchObject({ contractorName: 'شرکت خدمات فرضی البرز', contractorContractNo: '047003', employmentType: 'THIRD_PARTY' })
  })
})

describe('validateSheetConfigs', () => {
  const base: RosterSheetConfig = { sheetName: 'a', listType: 'PERMANENT', listDate: '1405/06/11', headerRowIndex: 0, mapping: { personnelCode: 1, fullName: 2 } }

  it('دو برگه با یک نوع، تاریخ نامعتبر، برگهٔ ناموجود، بدون برگهٔ فعال', () => {
    expect(validateSheetConfigs([base, { ...base, sheetName: 'b' }], ['a', 'b']).map((i) => i.code)).toEqual(['DUPLICATE_LIST_TYPE'])
    expect(validateSheetConfigs([{ ...base, listDate: '1404/12/30' }], ['a']).map((i) => i.code)).toEqual(['INVALID_LIST_DATE'])
    expect(validateSheetConfigs([base], ['z']).map((i) => i.code)).toEqual(['SHEET_NOT_FOUND'])
    expect(validateSheetConfigs([{ ...base, listType: null }], ['a']).map((i) => i.code)).toEqual(['NO_ACTIVE_SHEET'])
  })
})

describe('برگهٔ غیبت روی رکوردهای موجود با شماره پرسنلی', () => {
  it('فرد حاضر در لیست قبلی که در لیست غیبت جدید غایب است (سناریو ۱۱)', async () => {
    const { sheets, configs } = await load('attendance-14050615.xlsx')
    const existing = [person({ id: 'p3', personnelCode: '900003', attendanceStatus: 'PRESENT' })]
    const { after } = run(configs, sheets, existing)
    expect(after[0]).toMatchObject({ attendanceStatus: 'ABSENT', attendanceListDate: '1405/06/15' })
  })
})
