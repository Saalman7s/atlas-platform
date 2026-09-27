import { describe, expect, it } from 'vitest'

import { JOURNAL_ENTRY_STATUS_LABELS, canTransition, isDeletable, isEditable } from './status'

describe('canTransition', () => {
  it('گذار رو به جلو بین وضعیت‌های مجاور مجاز است', () => {
    expect(canTransition('DRAFT', 'REVIEWED')).toBe(true)
    expect(canTransition('REVIEWED', 'APPROVED')).toBe(true)
    expect(canTransition('APPROVED', 'FINALIZED')).toBe(true)
  })

  it('گذار رو به عقب بین وضعیت‌های مجاور مجاز است، تا پیش از FINALIZED', () => {
    expect(canTransition('REVIEWED', 'DRAFT')).toBe(true)
    expect(canTransition('APPROVED', 'REVIEWED')).toBe(true)
  })

  it('رد می‌شود: خروج از FINALIZED به هر وضعیتی', () => {
    expect(canTransition('FINALIZED', 'APPROVED')).toBe(false)
    expect(canTransition('FINALIZED', 'REVIEWED')).toBe(false)
    expect(canTransition('FINALIZED', 'DRAFT')).toBe(false)
  })

  it('رد می‌شود: پرش از روی یک وضعیت (غیرمجاور)', () => {
    expect(canTransition('DRAFT', 'APPROVED')).toBe(false)
    expect(canTransition('DRAFT', 'FINALIZED')).toBe(false)
  })

  it('رد می‌شود: ماندن در همان وضعیت', () => {
    expect(canTransition('DRAFT', 'DRAFT')).toBe(false)
  })
})

describe('isEditable', () => {
  it('DRAFT، REVIEWED، APPROVED قابل ویرایشند', () => {
    expect(isEditable('DRAFT')).toBe(true)
    expect(isEditable('REVIEWED')).toBe(true)
    expect(isEditable('APPROVED')).toBe(true)
  })

  it('FINALIZED قابل ویرایش نیست', () => {
    expect(isEditable('FINALIZED')).toBe(false)
  })
})

describe('isDeletable', () => {
  it('فقط DRAFT قابل حذف است', () => {
    expect(isDeletable('DRAFT')).toBe(true)
    expect(isDeletable('REVIEWED')).toBe(false)
    expect(isDeletable('APPROVED')).toBe(false)
    expect(isDeletable('FINALIZED')).toBe(false)
  })
})

describe('JOURNAL_ENTRY_STATUS_LABELS', () => {
  it('چهار وضعیت برچسب فارسی درست دارند', () => {
    expect(JOURNAL_ENTRY_STATUS_LABELS.DRAFT).toBe('پیش‌نویس')
    expect(JOURNAL_ENTRY_STATUS_LABELS.REVIEWED).toBe('بررسی‌شده')
    expect(JOURNAL_ENTRY_STATUS_LABELS.APPROVED).toBe('تأییدشده')
    expect(JOURNAL_ENTRY_STATUS_LABELS.FINALIZED).toBe('قطعی‌شده')
  })
})
