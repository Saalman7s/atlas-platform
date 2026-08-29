import { describe, expect, it } from 'vitest'
import {
  endOfTehranDay,
  getTehranThisWeekRange,
  startOfTehranDay,
  tehranDateRangeToUtc,
  tehranDayKey,
} from './date-range'

describe('startOfTehranDay', () => {
  it('نیمه‌شب UTC همان روز را در تهران نگه می‌دارد وقتی هنوز از نیمه‌شب تهران نگذشته', () => {
    // ۱۴۰۵/۰۶/۰۸ ساعت ۰۰:۰۰ UTC = تهران ۰۳:۳۰ صبح همان روز → شروع روز تهران همان تاریخ است
    const d = new Date('2026-08-30T00:00:00.000Z')
    expect(startOfTehranDay(d)).toEqual(new Date('2026-08-29T20:30:00.000Z'))
  })

  it('بند ۲ سند — ۲۳:۰۰ UTC که در تهران ۰۲:۳۰ فرداست باید در «فردا» بیفتد نه «امروز»', () => {
    // ۲۹ اوت ساعت ۲۳:۰۰ UTC = تهران ۳۰ اوت ۰۲:۳۰ صبح → باید جزو روز ۳۰ اوت باشد
    const d = new Date('2026-08-29T23:00:00.000Z')
    const startOfToday = startOfTehranDay(d)
    const wrongStartOfPreviousDay = new Date('2026-08-28T20:30:00.000Z')
    const correctStartOfNextDay = new Date('2026-08-29T20:30:00.000Z')

    expect(startOfToday).toEqual(correctStartOfNextDay)
    expect(startOfToday).not.toEqual(wrongStartOfPreviousDay)
  })

  it('ایده‌پوت است — دوبار اعمال همان نتیجه را می‌دهد', () => {
    const d = new Date('2026-08-30T12:00:00.000Z')
    expect(startOfTehranDay(startOfTehranDay(d))).toEqual(startOfTehranDay(d))
  })
})

describe('endOfTehranDay', () => {
  it('درست قبل از شروع روز بعدی تهران تمام می‌شود', () => {
    const d = new Date('2026-08-30T10:00:00.000Z')
    const end = endOfTehranDay(d)
    const nextDayStart = startOfTehranDay(new Date(d.getTime() + 24 * 60 * 60 * 1000))
    expect(end.getTime()).toBe(nextDayStart.getTime() - 1)
  })
})

describe('tehranDayKey', () => {
  it('ساعت دیرهنگام UTC را به روز تقویمی درست تهران می‌بندد', () => {
    expect(tehranDayKey(new Date('2026-08-29T23:00:00.000Z'))).toBe('2026-08-30')
    expect(tehranDayKey(new Date('2026-08-29T19:00:00.000Z'))).toBe('2026-08-29')
  })
})

describe('getTehranThisWeekRange', () => {
  it('شنبه تا جمعهٔ همان هفته را برمی‌گرداند — نه یکشنبه تا شنبهٔ میلادی', () => {
    // ۱۴۰۵/۰۶/۱۴ سه‌شنبه است (بررسی‌شده با تقویم شمسی)
    const tuesday = new Date('2026-09-01T08:00:00.000Z')
    const { from, to } = getTehranThisWeekRange(tuesday)
    expect(from).toBe('2026-08-29') // شنبه
    expect(to).toBe('2026-09-04') // جمعه
  })

  it('خودِ شنبه ابتدای بازه است', () => {
    const saturdayNoon = new Date('2026-08-29T08:00:00.000Z')
    const { from } = getTehranThisWeekRange(saturdayNoon)
    expect(from).toBe('2026-08-29')
  })
})

describe('tehranDateRangeToUtc', () => {
  it('یک‌روزه: from و to یکسان → کل همان روز تهران را می‌پوشاند', () => {
    const { gte, lte } = tehranDateRangeToUtc('2026-08-30', '2026-08-30')
    expect(gte).toEqual(new Date('2026-08-29T20:30:00.000Z'))
    expect(lte).toEqual(new Date('2026-08-30T20:29:59.999Z'))
  })
})
