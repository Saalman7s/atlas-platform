// تست‌های خالص (pure) برای ماژول off-roster-registration — بدون دیتابیس
import { describe, expect, it, vi } from 'vitest'

const findMany = vi.fn()
vi.mock('@/lib/db', () => ({ db: { systemSetting: { findMany } } }))

const { getOffRosterSettings, isOffRosterAllowed, offRosterApprovalMode } = await import('./off-roster-registration')

describe('isOffRosterAllowed', () => {
  it('مقدار خالی (کلید نیست) → false', () => {
    expect(isOffRosterAllowed({})).toBe(false)
  })

  it(`مقدار 'false' → false`, () => {
    expect(isOffRosterAllowed({ 'registration.allowOffRoster': 'false' })).toBe(false)
  })

  it(`مقدار 'true' → true`, () => {
    expect(isOffRosterAllowed({ 'registration.allowOffRoster': 'true' })).toBe(true)
  })

  it('مقدار نامعتبر (نه true نه false) → false', () => {
    expect(isOffRosterAllowed({ 'registration.allowOffRoster': 'yes' })).toBe(false)
  })
})

describe('offRosterApprovalMode', () => {
  it(`مقدار خالی (کلید نیست) → پیش‌فرض 'ADMIN'`, () => {
    expect(offRosterApprovalMode({})).toBe('ADMIN')
  })

  it(`مقدار 'NONE' → 'NONE'`, () => {
    expect(offRosterApprovalMode({ 'registration.offRosterApproval': 'NONE' })).toBe('NONE')
  })

  it(`مقدار 'ADMIN' → 'ADMIN'`, () => {
    expect(offRosterApprovalMode({ 'registration.offRosterApproval': 'ADMIN' })).toBe('ADMIN')
  })

  it(`مقدار ناشناخته → پیش‌فرض 'ADMIN'`, () => {
    expect(offRosterApprovalMode({ 'registration.offRosterApproval': 'something-else' })).toBe('ADMIN')
  })
})

describe('getOffRosterSettings', () => {
  it('ردیف‌های خالی از دیتابیس → همان پیش‌فرض‌ها', async () => {
    findMany.mockResolvedValueOnce([])
    const settings = await getOffRosterSettings()
    expect(settings).toEqual({
      'registration.allowOffRoster': 'false',
      'registration.offRosterApproval': 'ADMIN',
    })
  })

  it('ردیف دیتابیس روی پیش‌فرض override می‌کند', async () => {
    findMany.mockResolvedValueOnce([
      { key: 'registration.allowOffRoster', value: 'true' },
    ])
    const settings = await getOffRosterSettings()
    expect(settings['registration.allowOffRoster']).toBe('true')
    expect(settings['registration.offRosterApproval']).toBe('ADMIN')
  })
})
