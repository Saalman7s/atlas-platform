import { describe, expect, it } from 'vitest'
import { openingBatch } from './opening-batch'

describe('openingBatch', () => {
  it('شکل پارتی افتتاحیهٔ «نامعلوم (اولیه)» را با موجودی فعلی برمی‌گرداند', () => {
    expect(openingBatch({ stockQty: 42 })).toEqual({
      batchNo: 'نامعلوم (اولیه)',
      isUnknown: true,
      expiresAt: null,
      qty: 42,
    })
  })
})
