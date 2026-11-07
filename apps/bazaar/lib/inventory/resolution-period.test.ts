import { describe, expect, it } from 'vitest'
import {
  decideResolutionPeriod,
  openPeriodInPastMessage,
  openPeriodNotStartedMessage,
  type ResolutionPeriodInfo,
} from './resolution-period'

function period(
  jalaliYear: number,
  quarter: number,
  status: 'OPEN' | 'CLOSED',
  startDate: string,
  endDate: string,
): ResolutionPeriodInfo {
  return { id: `${jalaliYear}-${quarter}`, status, jalaliYear, quarter, startDate: new Date(startDate), endDate: new Date(endDate) }
}

describe('decideResolutionPeriod', () => {
  it('«الان» داخل دورهٔ OPEN — current-period بدون نیاز به انتخاب، effectiveAt = همان الان', () => {
    const now = new Date('2026-07-15T10:00:00Z')
    const periods = [period(1405, 2, 'CLOSED', '2026-04-01', '2026-06-30'), period(1405, 3, 'OPEN', '2026-07-01', '2026-09-30')]

    const outcome = decideResolutionPeriod(now, periods, undefined)

    expect(outcome.kind).toBe('current-period')
    if (outcome.kind !== 'current-period') throw new Error('unreachable')
    expect(outcome.effectiveAt).toEqual(now)
    expect(outcome.naturalPeriod?.quarter).toBe(3)
  })

  it('هیچ دوره‌ای برای این بازه ساخته نشده — current-period، naturalPeriod=null (ق۱۲: assertPeriodOpen هم همین‌طور عبور می‌کند)', () => {
    const now = new Date('2026-07-15T10:00:00Z')
    const outcome = decideResolutionPeriod(now, [], undefined)

    expect(outcome).toEqual({ kind: 'current-period', effectiveAt: now, naturalPeriod: null })
  })

  it('«الان» داخل دورهٔ CLOSED و بدون انتخاب ⟹ choice-required — هیچ پیش‌فرضی', () => {
    const now = new Date('2026-05-01T10:00:00Z')
    const periods = [period(1405, 2, 'CLOSED', '2026-04-01', '2026-06-30')]

    const outcome = decideResolutionPeriod(now, periods, undefined)

    expect(outcome).toEqual({ kind: 'choice-required', naturalPeriod: periods[0] })
  })

  it('«الان» داخل دورهٔ CLOSED و انتخاب REOPEN ⟹ reopen-required — بدون هیچ تماسی با بازگشایی', () => {
    const now = new Date('2026-05-01T10:00:00Z')
    const periods = [period(1405, 2, 'CLOSED', '2026-04-01', '2026-06-30')]

    const outcome = decideResolutionPeriod(now, periods, 'REOPEN')

    expect(outcome).toEqual({ kind: 'reopen-required', naturalPeriod: periods[0] })
  })

  it('CURRENT_PERIOD بدون هیچ دورهٔ OPEN دیگر ⟹ no-open-period — نه یک تاریخ ساختگی', () => {
    const now = new Date('2026-05-01T10:00:00Z')
    const closed = period(1405, 2, 'CLOSED', '2026-04-01', '2026-06-30')

    const outcome = decideResolutionPeriod(now, [closed], 'CURRENT_PERIOD')

    expect(outcome).toEqual({ kind: 'no-open-period', naturalPeriod: closed })
  })

  // 🔴 کارت 13b (۰۴، ۱۴۰۵/۰۸/۰۳ — «در این حالت رد شود»): دورهٔ باز هنوز شروع نشده —
  // هرگز به startDate آن clamp نمی‌کنیم، بلکه رد می‌شویم.
  it('CURRENT_PERIOD و دورهٔ OPEN هنوز شروع نشده ⟹ open-period-not-started — بدون clamp به جلو', () => {
    const now = new Date('2026-05-01T10:00:00Z') // داخل دورهٔ CLOSED (بستن زودتر از پایان فصل، ق۱۲)
    const closed = period(1405, 2, 'CLOSED', '2026-04-01', '2026-06-30')
    const open = period(1405, 3, 'OPEN', '2026-07-01', '2026-09-30')

    const outcome = decideResolutionPeriod(now, [closed, open], 'CURRENT_PERIOD')

    expect(outcome).toEqual({ kind: 'open-period-not-started', naturalPeriod: closed, targetPeriod: open })
  })

  it('CURRENT_PERIOD و چند دورهٔ OPEN، جدیدترین هنوز شروع نشده ⟹ open-period-not-started با همان جدیدترین (بیشترین startDate)', () => {
    const now = new Date('2026-05-01T10:00:00Z')
    const closed = period(1405, 2, 'CLOSED', '2026-04-01', '2026-06-30')
    const olderOpen = period(1405, 1, 'OPEN', '2026-01-01', '2026-03-31')
    const newerOpen = period(1405, 3, 'OPEN', '2026-07-01', '2026-09-30')

    const outcome = decideResolutionPeriod(now, [closed, olderOpen, newerOpen], 'CURRENT_PERIOD')

    expect(outcome).toEqual({ kind: 'open-period-not-started', naturalPeriod: closed, targetPeriod: newerOpen })
  })

  // 🔴 کارت 13b، گزارش: شاخهٔ متقارن — دورهٔ قدیمی‌تری بازگشایی شده درحالی‌که دورهٔ
  // بعدی‌اش (طبیعیِ «الان») هنوز CLOSED مانده (`checkReopenPreconditions` این را
  // فقط `warn` می‌کند، رد نمی‌کند — رخ‌دادنی است). هیچ clamp به عقب هم انجام نمی‌شود.
  it('CURRENT_PERIOD و دورهٔ OPEN پیش از «الان» تمام شده ⟹ open-period-in-past — بدون clamp به عقب', () => {
    const now = new Date('2026-10-05T10:00:00Z')
    // دورهٔ طبیعیِ «الان» — بسته، و بازهٔ تقویمی‌اش به‌زور تا همین لحظه کشیده شده تا
    // «الان» داخل آن بیفتد (بستن زودتر از پایان فصل، ق۱۲).
    const closed = period(1405, 2, 'CLOSED', '2026-04-01', '2026-10-31')
    // دورهٔ قدیمی‌تر که بازگشایی شده — پیش از «الان» به پایان رسیده.
    const reopenedOlder = period(1405, 1, 'OPEN', '2026-01-01', '2026-03-31')

    const outcome = decideResolutionPeriod(now, [closed, reopenedOlder], 'CURRENT_PERIOD')

    expect(outcome).toEqual({ kind: 'open-period-in-past', naturalPeriod: closed, targetPeriod: reopenedOlder })
  })
})

describe('openPeriodNotStartedMessage', () => {
  it('نام هر دو دوره را می‌برد و کاربر را به بازگشایی دورهٔ طبیعی راهنمایی می‌کند', () => {
    const natural = { jalaliYear: 1405, quarter: 2 }
    const target = { jalaliYear: 1405, quarter: 3 }

    const message = openPeriodNotStartedMessage(natural, target)

    expect(message).toContain('۱۴۰۵')
    expect(message).toContain('فصل ۲')
    expect(message).toContain('فصل ۳')
    expect(message).toContain('بازگشایی')
  })
})

describe('openPeriodInPastMessage', () => {
  it('نام هر دو دوره را می‌برد', () => {
    const natural = { jalaliYear: 1405, quarter: 2 }
    const target = { jalaliYear: 1405, quarter: 1 }

    const message = openPeriodInPastMessage(natural, target)

    expect(message).toContain('فصل ۲')
    expect(message).toContain('فصل ۱')
  })
})
