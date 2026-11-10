import { describe, expect, it } from 'vitest'
import { allocateFefo, type FefoBatch } from './fefo'

const batch = (overrides: Partial<FefoBatch>): FefoBatch => ({
  batchId: 'b',
  qty: 0,
  expiresAt: null,
  isUnknown: false,
  createdAt: new Date('2026-01-01T00:00:00.000Z'),
  ...overrides,
})

describe('allocateFefo', () => {
  it('پارتی نامعلوم (بی‌انقضا) پیش از پارتی تاریخ‌دار فردا مصرف می‌شود', () => {
    const unknown = batch({ batchId: 'unknown', qty: 5, isUnknown: true, expiresAt: null })
    const dated = batch({ batchId: 'dated', qty: 5, expiresAt: new Date('2026-01-02T00:00:00.000Z') })

    const result = allocateFefo({ requestedQty: 3, batches: [dated, unknown] })

    expect(result).toEqual({ allocations: [{ batchId: 'unknown', qty: 3 }], shortage: 0 })
  })

  it('دو پارتی با انقضای یکسان با createdAt قطعی می‌شوند', () => {
    const older = batch({
      batchId: 'older',
      qty: 2,
      expiresAt: new Date('2026-03-01T00:00:00.000Z'),
      createdAt: new Date('2026-01-01T00:00:00.000Z'),
    })
    const newer = batch({
      batchId: 'newer',
      qty: 2,
      expiresAt: new Date('2026-03-01T00:00:00.000Z'),
      createdAt: new Date('2026-01-02T00:00:00.000Z'),
    })

    const result = allocateFefo({ requestedQty: 3, batches: [newer, older] })

    expect(result).toEqual({
      allocations: [
        { batchId: 'older', qty: 2 },
        { batchId: 'newer', qty: 1 },
      ],
      shortage: 0,
    })
  })

  it('درخواست بیشتر از کل موجودی ⟹ shortage درست و بدون تخصیص منفی', () => {
    const a = batch({ batchId: 'a', qty: 2, expiresAt: new Date('2026-01-05T00:00:00.000Z') })
    const b = batch({ batchId: 'b', qty: 3, expiresAt: new Date('2026-01-06T00:00:00.000Z') })

    const result = allocateFefo({ requestedQty: 10, batches: [a, b] })

    expect(result.shortage).toBe(5)
    expect(result.allocations.every((x) => x.qty > 0)).toBe(true)
    expect(result.allocations.reduce((sum, x) => sum + x.qty, 0)).toBe(5)
  })

  it('پارتی بی‌انقضای معمولی (غیرنامعلوم) آخرین مصرف می‌شود', () => {
    const noExpiry = batch({ batchId: 'no-expiry', qty: 5, expiresAt: null, isUnknown: false })
    const dated = batch({ batchId: 'dated', qty: 5, expiresAt: new Date('2026-01-02T00:00:00.000Z') })

    const result = allocateFefo({ requestedQty: 3, batches: [noExpiry, dated] })

    expect(result).toEqual({ allocations: [{ batchId: 'dated', qty: 3 }], shortage: 0 })
  })
})
