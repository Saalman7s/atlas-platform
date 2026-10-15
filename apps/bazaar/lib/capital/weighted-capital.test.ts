import { describe, expect, it } from 'vitest'
import { computeWeightedCapital, type CapitalMoveForWeight } from './weighted-capital'

// بازهٔ آزمون: ۱ ژانویهٔ ۲۰۲۶ تا ۳۱ ژانویهٔ همان ماه — دقیقاً ۳۰ روز، عدد گرد برای خوانایی.
const day = (n: number) => new Date(Date.UTC(2026, 0, 1 + n))
const RANGE = { from: day(0), to: day(30) }

function move(partial: Partial<CapitalMoveForWeight> & Pick<CapitalMoveForWeight, 'amount' | 'occurredAt'>): CapitalMoveForWeight {
  return { stakeholderId: 's1', kind: 'CONTRIBUTION', ...partial }
}

describe('computeWeightedCapital', () => {
  it('حرکت پیش از range.from دور ریخته نمی‌شود — جزو مانده‌ی آغازین کل بازه می‌شود', () => {
    const moves = [move({ stakeholderId: 'a', amount: 1_000, occurredAt: day(-5) })]
    const weights = computeWeightedCapital(moves, RANGE, { includeRetainedProfit: true })
    // مانده‌ی آغازین ۱۰۰۰، بدون هیچ شکستی تا انتهای بازه (۳۰ روز) → وزن = ۱۰۰۰ × ۳۰
    expect(weights.get('a')).toBe(1_000 * 30)
  })

  it('حرکت وسط بازه مانده را از نقطهٔ occurredAt خودش تغییر می‌دهد', () => {
    const moves = [
      move({ stakeholderId: 'b', amount: 1_000, occurredAt: day(0) }),
      move({ stakeholderId: 'b', amount: 500, occurredAt: day(10) }),
    ]
    const weights = computeWeightedCapital(moves, RANGE, { includeRetainedProfit: true })
    // [۰،۱۰): مانده ۱۰۰۰ × ۱۰ روز = ۱۰۰۰۰ — [۱۰،۳۰]: مانده ۱۵۰۰ × ۲۰ روز = ۳۰۰۰۰
    expect(weights.get('b')).toBe(1_000 * 10 + 1_500 * 20)
  })

  it('۱۰ روز تأخیر در occurredAt همیشه وزن کمتری نسبت به تاریخ واقعی می‌دهد — تلهٔ ۶-۵', () => {
    // شبیه‌سازی: یک حرکت واقعاً روز ۵ رخ داده. اگر کد به‌جای occurredAt از تاریخ ثبتِ ده‌روز
    // دیرتر (روز ۱۵) استفاده کند، وزنش کمتر می‌شود — همان باگ خاموشی که تلهٔ ۶-۵ هشدار می‌دهد.
    const onTime = computeWeightedCapital(
      [move({ stakeholderId: 'c', amount: 1_000, occurredAt: day(5) })],
      RANGE,
      { includeRetainedProfit: true },
    )
    const tenDaysLate = computeWeightedCapital(
      [move({ stakeholderId: 'c', amount: 1_000, occurredAt: day(15) })],
      RANGE,
      { includeRetainedProfit: true },
    )
    expect(onTime.get('c')!).toBeGreaterThan(tenDaysLate.get('c')!)
    expect(onTime.get('c')).toBe(1_000 * 25) // [۵،۳۰] = ۲۵ روز
    expect(tenDaysLate.get('c')).toBe(1_000 * 15) // [۱۵،۳۰] = ۱۵ روز
  })

  it('includeRetainedProfit=false حرکت‌های PROFIT_RETAINED را از وزن کنار می‌گذارد', () => {
    const moves = [
      move({ stakeholderId: 'd', amount: 1_000, occurredAt: day(0), kind: 'CONTRIBUTION' }),
      move({ stakeholderId: 'd', amount: 2_000, occurredAt: day(5), kind: 'PROFIT_RETAINED' }),
    ]
    const withRetained = computeWeightedCapital(moves, RANGE, { includeRetainedProfit: true })
    const withoutRetained = computeWeightedCapital(moves, RANGE, { includeRetainedProfit: false })

    // با شمارش: [۰،۵)=۱۰۰۰×۵=۵۰۰۰ + [۵،۳۰]=۳۰۰۰×۲۵=۷۵۰۰۰ → ۸۰۰۰۰
    expect(withRetained.get('d')).toBe(80_000)
    // بدون شمارش PROFIT_RETAINED: فقط CONTRIBUTION می‌ماند → ۱۰۰۰ × ۳۰ روز کامل
    expect(withoutRetained.get('d')).toBe(30_000)
  })

  it('حرکت دقیقاً روی range.to در وزن این دوره شمرده نمی‌شود — مال مانده‌ی آغازین دورهٔ بعد است', () => {
    const moves = [move({ stakeholderId: 'e', amount: 1_000, occurredAt: day(30) })]
    const weights = computeWeightedCapital(moves, RANGE, { includeRetainedProfit: true })
    expect(weights.get('e')).toBe(0)
  })

  it('ذی‌نفعی بدون هیچ حرکتی اصلاً در نتیجه نیست — صدازننده باید ?? 0 بخواند', () => {
    const weights = computeWeightedCapital([], RANGE, { includeRetainedProfit: true })
    expect(weights.has('ghost')).toBe(false)
    expect(weights.get('ghost') ?? 0).toBe(0)
  })

  it('چند ذی‌نفع مستقل از هم محاسبه می‌شوند', () => {
    const moves = [
      move({ stakeholderId: 'p1', amount: 1_000, occurredAt: day(-1) }),
      move({ stakeholderId: 'p2', amount: 2_000, occurredAt: day(-1) }),
    ]
    const weights = computeWeightedCapital(moves, RANGE, { includeRetainedProfit: true })
    expect(weights.get('p1')).toBe(1_000 * 30)
    expect(weights.get('p2')).toBe(2_000 * 30)
  })
})
