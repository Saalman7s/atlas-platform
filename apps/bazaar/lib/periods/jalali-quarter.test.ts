import { getJalaliMonth, getJalaliYear } from '@atlas/persian-date'
import { describe, expect, it } from 'vitest'
import { jalaliMonthRange, jalaliQuarterOf, jalaliQuarterRange } from './jalali-quarter'

// این فایل باید زیر `npx vitest run lib/periods` و زیر `TZ=UTC npx vitest run lib/periods`
// نتیجهٔ یکسان بدهد — هیچ محاسبه‌ای این‌جا به TZ فرایند تکیه ندارد (AGENTS.md: یک تاریخ
// تقویمی هرگز از toISOString() رد نمی‌شود).

describe('jalaliQuarterOf', () => {
  it.each([
    [1, 1],
    [2, 1],
    [3, 1],
    [4, 2],
    [5, 2],
    [6, 2],
    [7, 3],
    [8, 3],
    [9, 3],
    [10, 4],
    [11, 4],
    [12, 4],
  ])('ماه شمسی %i در فصل %i می‌افتد', (jalaliMonth, expectedQuarter) => {
    // هر عدد اول ماه همان فصل را روی تاریخ میلادی‌اش امتحان می‌کند
    const { startDate } = jalaliMonthRange(1404, jalaliMonth)
    expect(jalaliQuarterOf(startDate)).toEqual({ jalaliYear: 1404, quarter: expectedQuarter })
  })

  it('۰۳:۳۰+ تهران — لحظه‌ای که از نیمه‌شب تهران گذشته جزو روز/ماه/فصل بعدی است', () => {
    // تهران ۱۴۰۴/۰۱/۰۱ ساعت ۰۰:۳۰ = ۲۰۲۵-۰۳-۲۰T۲۱:۰۰Z — باید فصل ۱ سال ۱۴۰۴ باشد
    const justAfterNowruz = new Date('2025-03-20T21:00:00.000Z')
    expect(jalaliQuarterOf(justAfterNowruz)).toEqual({ jalaliYear: 1404, quarter: 1 })
  })

  it('درست قبل از نیمه‌شب تهران هنوز فصل/سال قبلی است', () => {
    // تهران ۱۴۰۳/۱۲/۲۹ ساعت ۲۲:۳۰ = ۲۰۲۵-۰۳-۲۰T۱۹:۰۰Z — هنوز فصل ۴ سال ۱۴۰۳
    const justBeforeNowruz = new Date('2025-03-20T19:00:00.000Z')
    expect(jalaliQuarterOf(justBeforeNowruz)).toEqual({ jalaliYear: 1403, quarter: 4 })
  })
})

describe('jalaliMonthRange', () => {
  it('فروردین ۱۴۰۴: شروع = نیمه‌شب تهرانی ۱۴۰۴/۰۱/۰۱ (۲۰۲۵-۰۳-۲۱ میلادی)', () => {
    const { startDate } = jalaliMonthRange(1404, 1)
    // ۲۰۲۵-۰۳-۲۱T۰۰:۰۰ تهران = ۲۰۲۵-۰۳-۲۰T۲۰:۳۰Z
    expect(startDate).toEqual(new Date('2025-03-20T20:30:00.000Z'))
  })

  it('پایان یک ماه یک میلی‌ثانیه قبل از شروع ماه بعد است', () => {
    const { endDate } = jalaliMonthRange(1404, 1)
    const { startDate: nextStart } = jalaliMonthRange(1404, 2)
    expect(endDate.getTime()).toBe(nextStart.getTime() - 1)
  })

  it('اسفند ۱۴۰۴: پایان بدون جدول روزشمار — روز بعدِ پایان باید فروردین ۱۴۰۵ باشد (leap-safe)', () => {
    const { endDate } = jalaliMonthRange(1404, 12)
    const dayAfterEnd = new Date(endDate.getTime() + 1)
    // این چک مسیر مستقلی (Intl، نه toGregorian/react-date-object) را صحه می‌گذارد که
    // هیچ‌جا عدد ۲۹ یا ۳۰ هاردکد نشده — هرچه تعداد روزهای واقعی اسفند ۱۴۰۴ باشد درست است
    expect(getJalaliYear(dayAfterEnd)).toBe(1405)
    expect(getJalaliMonth(dayAfterEnd)).toBe(1)
  })
})

describe('jalaliQuarterRange', () => {
  it('فصل ۱ سال ۱۴۰۴: مرزهای دقیق (تأییدشده با toGregorian)', () => {
    const { startDate, endDate } = jalaliQuarterRange(1404, 1)
    expect(startDate).toEqual(new Date('2025-03-20T20:30:00.000Z')) // ۱۴۰۴/۰۱/۰۱
    expect(endDate).toEqual(new Date('2025-06-21T20:29:59.999Z')) // یک میلی‌ثانیه قبل از ۱۴۰۴/۰۴/۰۱
  })

  it('یک فصل = سه ماه پشت‌هم، نه هیچ‌کدام به‌تنهایی — شروعِ فصل = شروعِ ماه اولش', () => {
    const { startDate: quarterStart } = jalaliQuarterRange(1404, 2)
    const { startDate: monthStart } = jalaliMonthRange(1404, 4) // تیر — اولین ماه فصل ۲
    expect(quarterStart).toEqual(monthStart)
  })

  it('پایانِ فصل = پایانِ آخرین ماهش', () => {
    const { endDate: quarterEnd } = jalaliQuarterRange(1404, 2)
    const { endDate: monthEnd } = jalaliMonthRange(1404, 6) // شهریور — آخرین ماه فصل ۲
    expect(quarterEnd).toEqual(monthEnd)
  })

  it('🔴 فصل ۴ سال ۱۴۰۴ روی آخرین روز واقعی اسفند تمام می‌شود، بدون هاردکد ۲۹/۳۰', () => {
    const { endDate } = jalaliQuarterRange(1404, 4)
    const dayAfterEnd = new Date(endDate.getTime() + 1)
    expect(getJalaliYear(dayAfterEnd)).toBe(1405)
    expect(getJalaliMonth(dayAfterEnd)).toBe(1)
    // فصل ۴ باید دقیقاً همان‌جا تمام شود که ماه اسفند تمام می‌شود
    const { endDate: esfandEnd } = jalaliMonthRange(1404, 12)
    expect(endDate).toEqual(esfandEnd)
  })

  it('سال بعد از فصل ۴ درست به فصل ۱ سال بعدی می‌رسد', () => {
    const { endDate: q4End } = jalaliQuarterRange(1404, 4)
    const { startDate: nextYearQ1Start } = jalaliQuarterRange(1405, 1)
    expect(q4End.getTime()).toBe(nextYearQ1Start.getTime() - 1)
  })
})
