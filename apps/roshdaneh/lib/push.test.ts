import { describe, it, expect, beforeEach, afterEach } from 'vitest'
import { numberFromEnv } from './push-config'

describe('numberFromEnv', () => {
  const KEY = 'PUSH_TEST_NUM'
  beforeEach(() => { delete process.env[KEY] })
  afterEach(() => { delete process.env[KEY] })

  it('returns fallback when env var is unset', () => {
    expect(numberFromEnv(KEY, 42)).toBe(42)
  })

  it('parses a valid integer', () => {
    process.env[KEY] = '7'
    expect(numberFromEnv(KEY, 42)).toBe(7)
  })

  it('returns fallback for non-numeric value', () => {
    process.env[KEY] = 'abc'
    expect(numberFromEnv(KEY, 42)).toBe(42)
  })

  it('returns fallback for zero or negative', () => {
    process.env[KEY] = '0'
    expect(numberFromEnv(KEY, 42)).toBe(42)
    process.env[KEY] = '-3'
    expect(numberFromEnv(KEY, 42)).toBe(42)
  })

  it('returns fallback for empty string', () => {
    process.env[KEY] = ''
    expect(numberFromEnv(KEY, 42)).toBe(42)
  })
})
