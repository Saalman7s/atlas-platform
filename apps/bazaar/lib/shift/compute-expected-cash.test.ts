import { describe, expect, it } from 'vitest'
import { computeExpectedCash } from './compute-expected-cash'

describe('computeExpectedCash', () => {
  it('opening cash only', () => {
    expect(computeExpectedCash({ openingCash: 500_000, cashPaymentsTotal: 0, cashRefundsTotal: 0 }))
      .toBe(500_000)
  })

  it('adds cash payments', () => {
    expect(computeExpectedCash({ openingCash: 200_000, cashPaymentsTotal: 300_000, cashRefundsTotal: 0 }))
      .toBe(500_000)
  })

  it('subtracts cash refunds', () => {
    expect(computeExpectedCash({ openingCash: 500_000, cashPaymentsTotal: 200_000, cashRefundsTotal: 50_000 }))
      .toBe(650_000)
  })

  it('floors negative inputs to zero', () => {
    expect(computeExpectedCash({ openingCash: -100, cashPaymentsTotal: -50, cashRefundsTotal: -20 }))
      .toBe(0)
  })

  it('rounds fractional inputs', () => {
    expect(computeExpectedCash({ openingCash: 100.6, cashPaymentsTotal: 200.4, cashRefundsTotal: 0 }))
      .toBe(301)
  })
})
