import { describe, it, expect } from 'vitest'
import { RETRY_DELAYS_MS, retryDelayForAttempt } from './push-retry'

describe('retryDelayForAttempt', () => {
  it('returns first delay for attempt 1', () => {
    expect(retryDelayForAttempt(1)).toBe(RETRY_DELAYS_MS[0])
  })

  it('maps attempt to the correct delay', () => {
    RETRY_DELAYS_MS.forEach((delay, idx) => {
      expect(retryDelayForAttempt(idx + 1)).toBe(delay)
    })
  })

  it('clamps to last delay for attempts beyond list length', () => {
    expect(retryDelayForAttempt(100)).toBe(RETRY_DELAYS_MS[RETRY_DELAYS_MS.length - 1])
  })

  it('clamps attempt 0 / negative to first delay', () => {
    expect(retryDelayForAttempt(0)).toBe(RETRY_DELAYS_MS[0])
    expect(retryDelayForAttempt(-5)).toBe(RETRY_DELAYS_MS[0])
  })

  it('has 5 retry delays', () => {
    expect(RETRY_DELAYS_MS.length).toBe(5)
  })
})
