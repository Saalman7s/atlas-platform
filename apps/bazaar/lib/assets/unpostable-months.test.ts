// فاز ۲۱ — تست ماژول unpostable-months (کارت ۳۸)
import { describe, expect, it } from 'vitest'
import { unpostableMonths } from './unpostable-months'

describe('unpostableMonths', () => {
  it('nothing-closed — returns empty', () => {
    expect(
      unpostableMonths({ jalaliYear: 1404, jalaliMonth: 4 }, []),
    ).toEqual([])
  })

  it('start inside a closed quarter — that month and later months in same quarter returned', () => {
    // start = تیر ۱۴۰۴ (ماه ۴)، فصل ۲ (تیر–شهریور) بسته است
    const result = unpostableMonths(
      { jalaliYear: 1404, jalaliMonth: 4 },
      [{ jalaliYear: 1404, quarter: 2 }],
    )
    expect(result).toEqual([
      { jalaliYear: 1404, jalaliMonth: 4 },
      { jalaliYear: 1404, jalaliMonth: 5 },
      { jalaliYear: 1404, jalaliMonth: 6 },
    ])
  })

  it('start after a closed quarter — quarter months excluded', () => {
    // start = مهر ۱۴۰۴ (ماه ۷)، فصل ۲ (تیر–شهریور) بسته است ← قبل از start
    const result = unpostableMonths(
      { jalaliYear: 1404, jalaliMonth: 7 },
      [{ jalaliYear: 1404, quarter: 2 }],
    )
    expect(result).toEqual([])
  })

  it('start in middle of closed quarter — only months from start onwards included', () => {
    // start = شهریور ۱۴۰۴ (ماه ۶)، فصل ۲ بسته (تیر ۴، مرداد ۵، شهریور ۶)
    const result = unpostableMonths(
      { jalaliYear: 1404, jalaliMonth: 6 },
      [{ jalaliYear: 1404, quarter: 2 }],
    )
    expect(result).toEqual([{ jalaliYear: 1404, jalaliMonth: 6 }])
  })

  it('multiple closed quarters — result sorted and no duplicates', () => {
    const result = unpostableMonths(
      { jalaliYear: 1404, jalaliMonth: 1 },
      [
        { jalaliYear: 1404, quarter: 3 }, // مهر–آذر
        { jalaliYear: 1404, quarter: 1 }, // فروردین–خرداد
      ],
    )
    expect(result).toEqual([
      { jalaliYear: 1404, jalaliMonth: 1 },
      { jalaliYear: 1404, jalaliMonth: 2 },
      { jalaliYear: 1404, jalaliMonth: 3 },
      { jalaliYear: 1404, jalaliMonth: 7 },
      { jalaliYear: 1404, jalaliMonth: 8 },
      { jalaliYear: 1404, jalaliMonth: 9 },
    ])
  })

  it('cross-year quarters — year boundary handled correctly', () => {
    // start = دی ۱۴۰۴ (ماه ۱۰)، فصل ۴ (دی–اسفند) سال ۱۴۰۴ بسته
    const result = unpostableMonths(
      { jalaliYear: 1404, jalaliMonth: 10 },
      [{ jalaliYear: 1404, quarter: 4 }],
    )
    expect(result).toEqual([
      { jalaliYear: 1404, jalaliMonth: 10 },
      { jalaliYear: 1404, jalaliMonth: 11 },
      { jalaliYear: 1404, jalaliMonth: 12 },
    ])
  })
})
