import { describe, expect, it } from 'vitest'
import { crossPeriodNoteSuffix, decideResolutionPeriod, type ResolutionPeriodInfo } from './resolution-period'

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
    expect(outcome.targetPeriod).toBeNull()
    expect(outcome.naturalPeriod?.quarter).toBe(3)
  })

  it('هیچ دوره‌ای برای این بازه ساخته نشده — current-period، naturalPeriod=null (ق۱۲: assertPeriodOpen هم همین‌طور عبور می‌کند)', () => {
    const now = new Date('2026-07-15T10:00:00Z')
    const outcome = decideResolutionPeriod(now, [], undefined)

    expect(outcome).toEqual({ kind: 'current-period', effectiveAt: now, naturalPeriod: null, targetPeriod: null })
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

  it('«الان» داخل دورهٔ CLOSED و انتخاب CURRENT_PERIOD، با یک دورهٔ OPEN دیگر ⟹ effectiveAt داخل بازهٔ آن دوره', () => {
    const now = new Date('2026-05-01T10:00:00Z') // داخل دورهٔ CLOSED (بستن زودتر از پایان فصل، ق۱۲)
    const closed = period(1405, 2, 'CLOSED', '2026-04-01', '2026-06-30')
    const open = period(1405, 3, 'OPEN', '2026-07-01', '2026-09-30')

    const outcome = decideResolutionPeriod(now, [closed, open], 'CURRENT_PERIOD')

    expect(outcome.kind).toBe('current-period')
    if (outcome.kind !== 'current-period') throw new Error('unreachable')
    expect(outcome.naturalPeriod).toEqual(closed)
    expect(outcome.targetPeriod).toEqual(open)
    // «الان» قبل از شروع دورهٔ باز است — effectiveAt به startDate همان دوره محدود می‌شود.
    expect(outcome.effectiveAt).toEqual(open.startDate)
  })

  it('CURRENT_PERIOD وقتی دورهٔ OPEN واقعاً «الان» را هم می‌پوشاند ⟹ effectiveAt = همان الان (بدون clamp غیرلازم)', () => {
    const now = new Date('2026-07-15T10:00:00Z')
    const closed = period(1405, 2, 'CLOSED', '2026-04-01', '2026-06-30')
    const open = period(1405, 3, 'OPEN', '2026-07-01', '2026-09-30')

    // سناریوی مصنوعی: دورهٔ CLOSED جداگانه‌ای برای بازهٔ دیگری موجود است (مثلاً یک فصل
    // گذشتهٔ بسته‌شدهٔ عادی) و «الان» در آن نمی‌افتد — پس اصلاً انتخاب لازم نبود.
    const outcome = decideResolutionPeriod(now, [closed, open], undefined)

    expect(outcome.kind).toBe('current-period')
    if (outcome.kind !== 'current-period') throw new Error('unreachable')
    expect(outcome.effectiveAt).toEqual(now)
    expect(outcome.targetPeriod).toBeNull()
  })

  it('CURRENT_PERIOD و چند دورهٔ OPEN ⟹ جدیدترین (بیشترین startDate) انتخاب می‌شود', () => {
    const now = new Date('2026-05-01T10:00:00Z')
    const closed = period(1405, 2, 'CLOSED', '2026-04-01', '2026-06-30')
    const olderOpen = period(1405, 1, 'OPEN', '2026-01-01', '2026-03-31')
    const newerOpen = period(1405, 3, 'OPEN', '2026-07-01', '2026-09-30')

    const outcome = decideResolutionPeriod(now, [closed, olderOpen, newerOpen], 'CURRENT_PERIOD')

    expect(outcome.kind).toBe('current-period')
    if (outcome.kind !== 'current-period') throw new Error('unreachable')
    expect(outcome.targetPeriod).toEqual(newerOpen)
  })

  it('CURRENT_PERIOD بدون هیچ دورهٔ OPEN دیگر ⟹ no-open-period — نه یک تاریخ ساختگی', () => {
    const now = new Date('2026-05-01T10:00:00Z')
    const closed = period(1405, 2, 'CLOSED', '2026-04-01', '2026-06-30')

    const outcome = decideResolutionPeriod(now, [closed], 'CURRENT_PERIOD')

    expect(outcome).toEqual({ kind: 'no-open-period', naturalPeriod: closed })
  })

  it('effectiveAt وقتی «الان» بعد از پایان دورهٔ OPEN است هم به بازهٔ آن محدود می‌شود (clamp به endDate)', () => {
    // سناریوی مصنوعی صرف برای سنجیدن clamp در هر دو جهت — در عمل بازه‌ها هم‌پوشان نیستند.
    const now = new Date('2026-10-05T10:00:00Z')
    const closed = period(1405, 2, 'CLOSED', '2026-04-01', '2026-06-30')
    const open = period(1405, 3, 'OPEN', '2026-07-01', '2026-09-30')

    // «الان» را به‌زور داخل closed قرار می‌دهیم با بزرگ‌کردن بازهٔ closed تا همین لحظه.
    const widenedClosed: ResolutionPeriodInfo = { ...closed, endDate: new Date('2026-10-31') }

    const outcome = decideResolutionPeriod(now, [widenedClosed, open], 'CURRENT_PERIOD')
    expect(outcome.kind).toBe('current-period')
    if (outcome.kind !== 'current-period') throw new Error('unreachable')
    expect(outcome.effectiveAt).toEqual(open.endDate)
  })
})

describe('crossPeriodNoteSuffix', () => {
  it('دقیقاً مثال خودِ کارت: «مغایرت دورهٔ ۱۴۰۵ فصل ۲، اصلاح در دورهٔ ۱۴۰۵ فصل ۳»', () => {
    const natural = { jalaliYear: 1405, quarter: 2 }
    const target = { jalaliYear: 1405, quarter: 3 }

    expect(crossPeriodNoteSuffix(natural, target)).toBe('مغایرت دورهٔ ۱۴۰۵ فصل ۲، اصلاح در دورهٔ ۱۴۰۵ فصل ۳')
  })
})
