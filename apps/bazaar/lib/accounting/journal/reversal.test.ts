import { describe, expect, it } from 'vitest'

import { buildReversalLines } from './reversal'

describe('buildReversalLines', () => {
  it('بدهکار و بستانکار هر ردیف جابه‌جا می‌شود', () => {
    const result = buildReversalLines([
      {
        accountId: 'acc-1',
        costCenterId: null,
        debit: BigInt(100),
        credit: BigInt(0),
        description: null,
        currencyCode: null,
        exchangeRate: null,
        foreignAmount: null,
        subsidiaries: [],
      },
      {
        accountId: 'acc-2',
        costCenterId: null,
        debit: BigInt(0),
        credit: BigInt(100),
        description: null,
        currencyCode: null,
        exchangeRate: null,
        foreignAmount: null,
        subsidiaries: [],
      },
    ])

    expect(result[0]?.debit).toBe(BigInt(0))
    expect(result[0]?.credit).toBe(BigInt(100))
    expect(result[1]?.debit).toBe(BigInt(100))
    expect(result[1]?.credit).toBe(BigInt(0))
  })

  it('accountId/costCenterId/ارز عیناً منتقل می‌شوند', () => {
    const result = buildReversalLines([
      {
        accountId: 'acc-1',
        costCenterId: 'cc-1',
        debit: BigInt(100),
        credit: BigInt(0),
        description: 'توضیح',
        currencyCode: 'USD',
        exchangeRate: '58000.5',
        foreignAmount: '10.5',
        subsidiaries: [],
      },
    ])

    expect(result[0]).toMatchObject({
      accountId: 'acc-1',
      costCenterId: 'cc-1',
      description: 'توضیح',
      currencyCode: 'USD',
      exchangeRate: '58000.5',
      foreignAmount: '10.5',
    })
  })

  it('تفصیلی‌ها عیناً منتقل می‌شوند', () => {
    const result = buildReversalLines([
      {
        accountId: 'acc-1',
        costCenterId: null,
        debit: BigInt(100),
        credit: BigInt(0),
        description: null,
        currencyCode: null,
        exchangeRate: null,
        foreignAmount: null,
        subsidiaries: [{ subsidiaryTypeId: 'type-1', subsidiaryAccountId: 'sub-1' }],
      },
    ])

    expect(result[0]?.subsidiaries).toEqual([{ subsidiaryTypeId: 'type-1', subsidiaryAccountId: 'sub-1' }])
  })

  it('lineNumber از ۱ بازشماری می‌شود، صرف‌نظر از ترتیب ورودی', () => {
    const result = buildReversalLines([
      { accountId: 'a', costCenterId: null, debit: BigInt(1), credit: BigInt(0), description: null, currencyCode: null, exchangeRate: null, foreignAmount: null, subsidiaries: [] },
      { accountId: 'b', costCenterId: null, debit: BigInt(0), credit: BigInt(1), description: null, currencyCode: null, exchangeRate: null, foreignAmount: null, subsidiaries: [] },
      { accountId: 'c', costCenterId: null, debit: BigInt(1), credit: BigInt(0), description: null, currencyCode: null, exchangeRate: null, foreignAmount: null, subsidiaries: [] },
    ])

    expect(result.map((line) => line.lineNumber)).toEqual([1, 2, 3])
  })

  it('هیچ id ای تولید نمی‌کند', () => {
    const result = buildReversalLines([
      { accountId: 'a', costCenterId: null, debit: BigInt(1), credit: BigInt(0), description: null, currencyCode: null, exchangeRate: null, foreignAmount: null, subsidiaries: [] },
    ])
    expect(result[0]).not.toHaveProperty('id')
  })
})
