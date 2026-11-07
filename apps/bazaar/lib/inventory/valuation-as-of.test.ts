// فاز ۱۷ گام ۵ — کارت ۱۶: تست تابع خالص تبدیل روز→لحظهٔ ارزش‌گذاری.
import { toGregorian } from '@atlas/persian-date'
import { describe, expect, it } from 'vitest'
import { jalaliQuarterRange } from '@/lib/periods/jalali-quarter'
import { startOfTehranDay, endOfTehranDay } from '@/lib/reports/date-range'
import { resolveValuationAsOf } from './valuation-as-of'

// همان کالیبر توسط toGregorian که jalali-quarter.ts خودش استفاده می‌کند — تا این تست
// به هیچ تاریخ میلادی دستی وابسته نباشد.
function gregorianDateOf(jYear: number, jMonth: number, jDay: number): Date {
  const g = toGregorian(jYear, jMonth, jDay)
  return new Date(Date.UTC(g.year, g.month - 1, g.day))
}

describe('resolveValuationAsOf', () => {
  const someDay = gregorianDateOf(1405, 1, 15)

  it('OPENING_SEED برمی‌گردد به اولین لحظهٔ همان روز تهرانی (startOfTehranDay)', () => {
    expect(resolveValuationAsOf(someDay, 'OPENING_SEED').getTime()).toBe(startOfTehranDay(someDay).getTime())
  })

  it('PERIOD_END برمی‌گردد به آخرین لحظهٔ همان روز تهرانی (endOfTehranDay)', () => {
    expect(resolveValuationAsOf(someDay, 'PERIOD_END').getTime()).toBe(endOfTehranDay(someDay).getTime())
  })

  it('MONTH_END هم مثل PERIOD_END به آخرین لحظهٔ روز می‌رود', () => {
    expect(resolveValuationAsOf(someDay, 'MONTH_END').getTime()).toBe(endOfTehranDay(someDay).getTime())
  })

  it('OPENING_SEED برای اولین روز یک فصل جلالی دقیقاً با jalaliQuarterRange(...).startDate یکی است', () => {
    const range = jalaliQuarterRange(1405, 1)
    const firstDay = gregorianDateOf(1405, 1, 1)
    expect(resolveValuationAsOf(firstDay, 'OPENING_SEED').getTime()).toBe(range.startDate.getTime())
  })

  it('همان تطابق برای فصل دوم هم برقرار است (دور نزدن یک فصل خاص)', () => {
    const range = jalaliQuarterRange(1405, 2)
    const firstDayOfQ2 = gregorianDateOf(1405, 4, 1) // تیر ۱ — اولین روز فصل ۲
    expect(resolveValuationAsOf(firstDayOfQ2, 'OPENING_SEED').getTime()).toBe(range.startDate.getTime())
  })
})
