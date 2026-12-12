import { describe, it, expect } from 'vitest'
import { attendanceRecipientsOf } from './attendance-bot'

describe('attendanceRecipientsOf', () => {
  it('returns empty array for null/undefined/non-object', () => {
    expect(attendanceRecipientsOf(null)).toEqual([])
    expect(attendanceRecipientsOf(undefined)).toEqual([])
    expect(attendanceRecipientsOf('x')).toEqual([])
    expect(attendanceRecipientsOf(42)).toEqual([])
    expect(attendanceRecipientsOf([])).toEqual([])
  })

  it('returns empty array when attendanceRecipients missing', () => {
    expect(attendanceRecipientsOf({})).toEqual([])
    expect(attendanceRecipientsOf({ foo: 'bar' })).toEqual([])
  })

  it('returns empty array when attendanceRecipients is not an array', () => {
    expect(attendanceRecipientsOf({ attendanceRecipients: 'abc' })).toEqual([])
    expect(attendanceRecipientsOf({ attendanceRecipients: 123 })).toEqual([])
    expect(attendanceRecipientsOf({ attendanceRecipients: { a: 1 } })).toEqual([])
  })

  it('filters non-string entries', () => {
    expect(attendanceRecipientsOf({ attendanceRecipients: ['a', 1, null, 'b', true] })).toEqual(['a', 'b'])
  })

  it('returns the full list when all strings', () => {
    expect(attendanceRecipientsOf({ attendanceRecipients: ['u1', 'u2', 'u3'] })).toEqual(['u1', 'u2', 'u3'])
  })

  it('returns empty array for empty list', () => {
    expect(attendanceRecipientsOf({ attendanceRecipients: [] })).toEqual([])
  })
})
