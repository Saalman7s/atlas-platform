import { describe, expect, it } from 'vitest'
import { applyAttendancePlan, parseAttendanceMark, planAttendanceSheet } from './plan-attendance'
import { person, row } from './test-helpers'
import type { ExistingPersonnel, ParsedRosterRow } from './types'

const plan = (rows: ParsedRosterRow[], existing: ExistingPersonnel[]) =>
  planAttendanceSheet({ sheetName: 'غیبت ', listDate: '1405/06/11', rows, existing })

describe('parseAttendanceMark', () => {
  it('مقدارهای فایل واقعی (با فاصلهٔ انتهایی) و «مأمور»', () => {
    expect(parseAttendanceMark(null)).toBeNull()
    expect(parseAttendanceMark('  ')).toBeNull()
    expect(parseAttendanceMark('غیبت ')).toBe('ABSENT')
    expect(parseAttendanceMark('مامور')).toBe('ON_MISSION')
    expect(parseAttendanceMark('مأمور')).toBe('ON_MISSION')
    expect(parseAttendanceMark('مرخصی')).toBe('UNKNOWN')
  })
})

describe('planAttendanceSheet', () => {
  const existing = () => [
    person({ id: 'a', personnelCode: '1', attendanceStatus: 'ABSENT' }), // در لیست جدید حاضر
    person({ id: 'b', personnelCode: '2' }), // غایب می‌شود
    person({ id: 'c', personnelCode: '3' }), // مامور
    person({ id: 'd', personnelCode: '4', attendanceStatus: 'ON_MISSION' }), // در برگه نیست → PRESENT
    person({ id: 'e', personnelCode: '5', attendanceStatus: 'ABSENT', deletedAt: new Date() }), // حذف‌شده دست نمی‌خورد
    person({ id: 'f', personnelCode: null, attendanceStatus: 'ABSENT' }), // بدون کد پرسنلی (پیمانکاری) → PRESENT
  ]

  it('reset همه به PRESENT، سپس غیبت → ABSENT و مامور → ON_MISSION', () => {
    const p = plan(
      [
        row({ personnelCode: '1', attendanceRaw: null }),
        row({ personnelCode: '2', attendanceRaw: 'غیبت ' }),
        row({ personnelCode: '3', attendanceRaw: 'مامور' }),
      ],
      existing(),
    )
    expect(p.absentIds).toEqual(['b'])
    expect(p.onMissionIds).toEqual(['c'])
    expect(p.resetCount).toBe(3) // a، d، f
    expect(p.counts).toMatchObject({ totalRows: 3, updatedCount: 5, unmatchedCount: 0, errorCount: 0 })

    const after = Object.fromEntries(applyAttendancePlan(existing(), p).map((r) => [r.id, r]))
    expect(after.a).toMatchObject({ attendanceStatus: 'PRESENT', attendanceListDate: '1405/06/11' })
    expect(after.b.attendanceStatus).toBe('ABSENT')
    expect(after.c.attendanceStatus).toBe('ON_MISSION')
    expect(after.d.attendanceStatus).toBe('PRESENT')
    expect(after.e).toMatchObject({ attendanceStatus: 'ABSENT', attendanceListDate: null })
    expect(after.f).toMatchObject({ attendanceStatus: 'PRESENT', attendanceListDate: '1405/06/11' })
  })

  it('مقدار ناشناخته → خطای ردیف بدون تغییر آن فرد', () => {
    const p = plan([row({ personnelCode: '2', attendanceRaw: 'مرخصی' })], [person({ id: 'b', personnelCode: '2' })])
    expect(p.absentIds).toEqual([])
    expect(p.entries[0]).toMatchObject({ kind: 'UNKNOWN_ATTENDANCE', severity: 'error', value: 'مرخصی' })
    expect(p.counts.errorCount).toBe(1)
  })

  it('شماره پرسنلی بدون رکورد → unmatched (غایب یا حاضر)؛ تطبیق فقط با شماره پرسنلی', () => {
    const p = plan(
      [
        row({ personnelCode: '990001', attendanceRaw: 'غیبت ' }),
        row({ personnelCode: '990002' }),
        row({ personnelCode: null, nationalCode: '0020000014', attendanceRaw: 'غیبت' }),
      ],
      [person({ id: 'x', nationalCode: '0020000014' })],
    )
    expect(p.counts.unmatchedCount).toBe(2)
    expect(p.entries.map((e) => e.kind)).toEqual(['UNMATCHED', 'UNMATCHED', 'MISSING_PERSONNEL_CODE'])
    expect(p.absentIds).toEqual([])
    expect(p.counts.warningCount).toBe(0) // unmatched جدا شمرده می‌شود
  })

  it('شماره پرسنلی تکراری با وضعیت متفاوت → خطا؛ اولی اعمال می‌شود', () => {
    const p = plan(
      [row({ personnelCode: '2', attendanceRaw: 'غیبت' }), row({ personnelCode: '2', attendanceRaw: 'مامور' })],
      [person({ id: 'b', personnelCode: '2' })],
    )
    expect(p.absentIds).toEqual(['b'])
    expect(p.entries.map((e) => e.kind)).toEqual(['DUPLICATE_IN_FILE'])
  })
})
