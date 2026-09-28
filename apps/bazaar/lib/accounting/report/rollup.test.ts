// فاز ۲۴ گام ۳ / کارت ۲۶ — تست rollupToLevel (ت۴۱).
import { describe, expect, it } from 'vitest'

import { rollupToLevel } from './rollup'
import type { RawAggregateRow } from './types'

function makeRow(partial: {
  accountId: string
  code: string
  level: RawAggregateRow['level']
  parentId: string | null
  nature?: RawAggregateRow['nature']
  turnoverDebit?: bigint
  turnoverCredit?: bigint
  openingDebit?: bigint
  openingCredit?: bigint
}): RawAggregateRow {
  return {
    accountId: partial.accountId,
    code: partial.code,
    name: partial.code,
    level: partial.level,
    parentId: partial.parentId,
    nature: partial.nature ?? 'NONE',
    openingDebit: partial.openingDebit ?? BigInt(0),
    openingCredit: partial.openingCredit ?? BigInt(0),
    turnoverDebit: partial.turnoverDebit ?? BigInt(0),
    turnoverCredit: partial.turnoverCredit ?? BigInt(0),
  }
}

// گروه ← کل ← معین ← دو حساب تفصیلی، به‌علاوهٔ ثبت مستقیم روی خودِ معین (مجاز طبق
// validateLineReferences: هم MOIN هم TAFSILI قابل ثبت مستقیم‌اند).
const fixture: RawAggregateRow[] = [
  makeRow({ accountId: 'g1', code: '1', level: 'GROUP', parentId: null }),
  makeRow({ accountId: 'k1', code: '11', level: 'KOL', parentId: 'g1' }),
  makeRow({ accountId: 'm1', code: '1101', level: 'MOIN', parentId: 'k1', turnoverDebit: BigInt(500) }),
  makeRow({ accountId: 't1', code: '1101-0001', level: 'TAFSILI', parentId: 'm1', turnoverDebit: BigInt(1000) }),
  makeRow({ accountId: 't2', code: '1101-0002', level: 'TAFSILI', parentId: 'm1', turnoverCredit: BigInt(1000) }),
]

describe('rollupToLevel', () => {
  it('در سطح معین، ردیف‌های تفصیلی و ثبت مستقیم روی معین را در یک ردیف جمع می‌کند', () => {
    const rolled = rollupToLevel(fixture, 'MOIN')
    const moinRow = rolled.find((r) => r.accountId === 'm1')
    expect(moinRow).toBeDefined()
    expect(moinRow?.turnoverDebit).toBe(BigInt(1500))
    expect(moinRow?.turnoverCredit).toBe(BigInt(1000))
    expect(moinRow?.aboveRequestedLevel).toBe(false)
    // ردیف‌های تفصیلی دیگر نباید مستقل ظاهر شوند — همه در m1 ادغام شده‌اند.
    expect(rolled.some((r) => r.accountId === 't1')).toBe(false)
    expect(rolled.some((r) => r.accountId === 't2')).toBe(false)
  })

  it('در سطح تفصیلی، حسابی که مستقیم روی معین ثبت شده ردیف مستقل با aboveRequestedLevel می‌شود', () => {
    const rolled = rollupToLevel(fixture, 'TAFSILI')

    const moinRow = rolled.find((r) => r.accountId === 'm1')
    expect(moinRow).toBeDefined()
    expect(moinRow?.aboveRequestedLevel).toBe(true)
    expect(moinRow?.turnoverDebit).toBe(BigInt(500))

    const t1Row = rolled.find((r) => r.accountId === 't1')
    expect(t1Row?.aboveRequestedLevel).toBe(false)
    expect(t1Row?.turnoverDebit).toBe(BigInt(1000))

    const t2Row = rolled.find((r) => r.accountId === 't2')
    expect(t2Row?.aboveRequestedLevel).toBe(false)
    expect(t2Row?.turnoverCredit).toBe(BigInt(1000))
  })

  it('در سطح کل، همه چیز زیر همان کل یک ردیف می‌شود', () => {
    const rolled = rollupToLevel(fixture, 'KOL')
    const kolRow = rolled.find((r) => r.accountId === 'k1')
    expect(kolRow).toBeDefined()
    expect(kolRow?.turnoverDebit).toBe(BigInt(1500))
    expect(kolRow?.turnoverCredit).toBe(BigInt(1000))
    expect(kolRow?.aboveRequestedLevel).toBe(false)
  })

  it('حلقهٔ خراب در parentId گزارش را متوقف نمی‌کند (بی‌نهایت نمی‌رود)', () => {
    const cyclic: RawAggregateRow[] = [
      makeRow({ accountId: 'a', code: '1101-0001', level: 'TAFSILI', parentId: 'b', turnoverDebit: BigInt(10) }),
      makeRow({ accountId: 'b', code: '1101-0002', level: 'TAFSILI', parentId: 'a' }),
    ]
    expect(() => rollupToLevel(cyclic, 'MOIN')).not.toThrow()
  })
})
