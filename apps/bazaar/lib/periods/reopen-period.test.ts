import { describe, expect, it } from 'vitest'
import {
  acknowledgedWarningsMatch,
  buildCompensatingCapitalMoves,
  canonicalizeForBackup,
  clearDepreciationApproval,
  clearDepreciationNoneSubjectSnapshot,
  sha256Hex,
  warningKey,
  type CompensatableCapitalMove,
} from './reopen-period'
import type { ReopenFinding } from './reopen-preconditions'

describe('buildCompensatingCapitalMoves', () => {
  it('PROFIT_RETAINED +۳۰۰ و LOSS_ABSORBED −۵۰ ⟹ دو ردیف جبرانی با −۳۰۰/+۵۰، همان occurredAt، Σ کل = ۰', () => {
    const occurredAt = new Date('2026-05-21T20:30:00.000Z')
    const moves: CompensatableCapitalMove[] = [
      { stakeholderId: 's1', kind: 'PROFIT_RETAINED', amount: 300, occurredAt },
      { stakeholderId: 's1', kind: 'LOSS_ABSORBED', amount: -50, occurredAt },
    ]

    const compensations = buildCompensatingCapitalMoves(moves, 'backup-1')

    expect(compensations).toHaveLength(2)
    expect(compensations.map((c) => c.amount)).toEqual([-300, 50])
    expect(compensations.map((c) => c.kind)).toEqual(['PROFIT_RETAINED', 'LOSS_ABSORBED'])
    expect(compensations.every((c) => c.occurredAt === occurredAt)).toBe(true)
    expect(compensations.every((c) => c.note.includes('backup-1'))).toBe(true)

    const total = [...moves, ...compensations].reduce((sum, m) => sum + m.amount, 0)
    expect(total).toBe(0)
  })

  it('جفت PROFIT_RETAINED +۳۰۰ / PROFIT_PAID −۳۰۰ (ق۸) ⟹ −۳۰۰/+۳۰۰، Σ کل = ۰', () => {
    const occurredAt = new Date('2026-09-22T20:30:00.000Z')
    const moves: CompensatableCapitalMove[] = [
      { stakeholderId: 's1', kind: 'PROFIT_RETAINED', amount: 300, occurredAt },
      { stakeholderId: 's1', kind: 'PROFIT_PAID', amount: -300, occurredAt },
    ]

    const compensations = buildCompensatingCapitalMoves(moves, 'backup-2')

    expect(compensations.map((c) => c.amount)).toEqual([-300, 300])
    const total = [...moves, ...compensations].reduce((sum, m) => sum + m.amount, 0)
    expect(total).toBe(0)
  })

  it('هیچ ردیف ADJUSTMENT نمی‌سازد — kind جبرانی همیشه همان kind اصلی است', () => {
    const occurredAt = new Date('2026-05-21T20:30:00.000Z')
    const compensations = buildCompensatingCapitalMoves(
      [{ stakeholderId: 's1', kind: 'CONTRIBUTION', amount: 100, occurredAt }],
      'backup-3',
    )
    expect(compensations[0]!.kind).toBe('CONTRIBUTION')
  })

  it('ورودی خالی ⟹ خروجی خالی', () => {
    expect(buildCompensatingCapitalMoves([], 'backup-4')).toEqual([])
  })
})

describe('warningKey', () => {
  it('بدون subjectId فقط code', () => {
    expect(warningKey({ code: 'NOT_SUPER_ADMIN' } as ReopenFinding)).toBe('NOT_SUPER_ADMIN')
  })

  it('با subjectId، code:subjectId', () => {
    expect(warningKey({ code: 'LATER_PERIOD_CLOSED', subjectId: '1405-3' } as ReopenFinding)).toBe(
      'LATER_PERIOD_CLOSED:1405-3',
    )
  })
})

describe('acknowledgedWarningsMatch', () => {
  const warnings: ReopenFinding[] = [
    { code: 'LATER_PERIOD_CLOSED', severity: 'warn', subjectId: '1405-3', message: 'م‍' },
    { code: 'DISTRIBUTION_PAID', severity: 'warn', subjectId: 's1', message: 'م‍' },
  ]

  it('مجموعهٔ دقیق ⟹ تایید می‌شود', () => {
    expect(acknowledgedWarningsMatch(warnings, ['LATER_PERIOD_CLOSED:1405-3', 'DISTRIBUTION_PAID:s1'])).toBe(true)
  })

  it('ترتیب فرقی نمی‌کند، فقط مجموعه مهم است', () => {
    expect(acknowledgedWarningsMatch(warnings, ['DISTRIBUTION_PAID:s1', 'LATER_PERIOD_CLOSED:1405-3'])).toBe(true)
  })

  it('کم — یکی تایید نشده ⟹ رد می‌شود', () => {
    expect(acknowledgedWarningsMatch(warnings, ['LATER_PERIOD_CLOSED:1405-3'])).toBe(false)
  })

  it('زیاد — کلیدی که اصلاً هشدار نیست ⟹ رد می‌شود', () => {
    expect(
      acknowledgedWarningsMatch(warnings, [
        'LATER_PERIOD_CLOSED:1405-3',
        'DISTRIBUTION_PAID:s1',
        'DISTRIBUTION_PAID:s2',
      ]),
    ).toBe(false)
  })

  it('قدیمی — کلیدی که دیگر در این فراخوانی وجود ندارد ⟹ رد می‌شود', () => {
    expect(acknowledgedWarningsMatch(warnings, ['LATER_PERIOD_CLOSED:1405-2', 'DISTRIBUTION_PAID:s1'])).toBe(false)
  })

  it('تکراری — یک کلید دوبار تایید شده و دیگری هرگز ⟹ رد می‌شود (باگ قبلی: طول و اندازه هر دو ۲ می‌شد و «کم» تشخیص داده نمی‌شد)', () => {
    expect(acknowledgedWarningsMatch(warnings, ['LATER_PERIOD_CLOSED:1405-3', 'LATER_PERIOD_CLOSED:1405-3'])).toBe(
      false,
    )
  })

  it('تکراری که بعد از حذف تکرار دقیقاً مجموعهٔ درست می‌شد هم رد می‌شود — ورودیِ تکراری خودش رد می‌کند، دیدوپ بی‌صدا نمی‌کنیم', () => {
    expect(
      acknowledgedWarningsMatch(warnings, [
        'LATER_PERIOD_CLOSED:1405-3',
        'DISTRIBUTION_PAID:s1',
        'DISTRIBUTION_PAID:s1',
      ]),
    ).toBe(false)
  })

  it('هیچ هشداری نیست و هیچ تاییدیه‌ای نیامده ⟹ تایید می‌شود', () => {
    expect(acknowledgedWarningsMatch([], [])).toBe(true)
  })

  it('هیچ هشداری نیست ولی تاییدیه‌ای آمده ⟹ رد می‌شود', () => {
    expect(acknowledgedWarningsMatch([], ['SOMETHING'])).toBe(false)
  })
})

describe('canonicalizeForBackup + sha256Hex — قطعیت بکاپ', () => {
  it('ترتیب کلیدهای شیء در هش اثر ندارد', () => {
    const a = canonicalizeForBackup({ b: 1, a: 2, c: new Date('2026-01-01T00:00:00.000Z') })
    const b = canonicalizeForBackup({ c: new Date('2026-01-01T00:00:00.000Z'), a: 2, b: 1 })
    expect(JSON.stringify(a)).toBe(JSON.stringify(b))
    expect(sha256Hex(JSON.stringify(a))).toBe(sha256Hex(JSON.stringify(b)))
  })

  it('Date به ISO تبدیل می‌شود، نه به یک شیء خالی', () => {
    const result = canonicalizeForBackup({ at: new Date('2026-01-01T00:00:00.000Z') }) as { at: string }
    expect(result.at).toBe('2026-01-01T00:00:00.000Z')
  })

  it('ترتیب آرایه دست‌نخورده می‌ماند — فقط کلید شیء مرتب می‌شود', () => {
    const result = canonicalizeForBackup({ list: [3, 1, 2] }) as { list: number[] }
    expect(result.list).toEqual([3, 1, 2])
  })

  it('دو payload با یک محتوا ولی ترتیب متفاوت، یک sha256 می‌دهند', () => {
    const h1 = sha256Hex(JSON.stringify(canonicalizeForBackup({ x: 1, y: 2 })))
    const h2 = sha256Hex(JSON.stringify(canonicalizeForBackup({ y: 2, x: 1 })))
    expect(h1).toBe(h2)
  })

  it('محتوای متفاوت، sha256 متفاوت می‌دهد', () => {
    const h1 = sha256Hex(JSON.stringify(canonicalizeForBackup({ x: 1 })))
    const h2 = sha256Hex(JSON.stringify(canonicalizeForBackup({ x: 2 })))
    expect(h1).not.toBe(h2)
  })
})

// فاز ۲۱ کارت ۳۲ (ق۱۲ بند ۴) — بازگشایی هر دو ستون تأیید استهلاک را پاک می‌کند.
describe('clearDepreciationApproval', () => {
  it('هر دو ستون تأیید استهلاک را null می‌دهد', () => {
    expect(clearDepreciationApproval()).toEqual({
      depreciationApprovedAt: null,
      depreciationApprovedById: null,
    })
  })
})

// فاز ۲۱ کارت ۴۵ (ق۸ + OQ-9) — بازگشایی قید «هیچ دارایی‌ای مشمول استهلاک نیست» را
// به false/0 برمی‌گرداند، عیناً همان منطق clearDepreciationApproval بالا.
describe('clearDepreciationNoneSubjectSnapshot', () => {
  it('هر دو ستون اسنپ‌شات «نه مشمول» را به false/0 برمی‌گرداند', () => {
    expect(clearDepreciationNoneSubjectSnapshot()).toEqual({
      depreciationNoneSubject: false,
      depreciationAssetCount: 0,
    })
  })
})
