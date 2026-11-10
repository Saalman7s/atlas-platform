import { describe, expect, it } from 'vitest'
import { expiryFromShelfLife } from './shelf-life'

describe('expiryFromShelfLife', () => {
  it('shelfLifeDays=null ⟹ null', () => {
    expect(expiryFromShelfLife({ producedAt: new Date('2026-01-01T00:00:00.000Z'), shelfLifeDays: null })).toBeNull()
  })

  it('producedAt + shelfLifeDays روز', () => {
    const result = expiryFromShelfLife({
      producedAt: new Date('2026-01-01T00:00:00.000Z'),
      shelfLifeDays: 10,
    })
    expect(result).toEqual(new Date('2026-01-11T00:00:00.000Z'))
  })

  it('مقدار منفی رد می‌شود', () => {
    expect(() =>
      expiryFromShelfLife({ producedAt: new Date('2026-01-01T00:00:00.000Z'), shelfLifeDays: -1 }),
    ).toThrow()
  })
})
