import { describe, expect, it } from 'vitest'
import { isSellableSerial, splitSerials } from './serial'

describe('splitSerials', () => {
  it('تخصیص N واحدی از یک batchId به N ردیف با qty=1 می‌شکند', () => {
    expect(splitSerials([{ batchId: 'x', qty: 3 }])).toEqual([
      { batchId: 'x', qty: 1 },
      { batchId: 'x', qty: 1 },
      { batchId: 'x', qty: 1 },
    ])
  })

  it('چند تخصیص را به ترتیب می‌شکند', () => {
    expect(splitSerials([{ batchId: 'a', qty: 1 }, { batchId: 'b', qty: 2 }])).toEqual([
      { batchId: 'a', qty: 1 },
      { batchId: 'b', qty: 1 },
      { batchId: 'b', qty: 1 },
    ])
  })

  it('qty صفر هیچ ردیفی نمی‌سازد', () => {
    expect(splitSerials([{ batchId: 'z', qty: 0 }])).toEqual([])
  })
})

describe('isSellableSerial', () => {
  it('qty=0 قابل فروش نیست', () => {
    expect(isSellableSerial({ qty: 0 })).toBe(false)
  })

  it('qty=1 قابل فروش است', () => {
    expect(isSellableSerial({ qty: 1 })).toBe(true)
  })
})
