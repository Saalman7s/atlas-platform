import { describe, expect, it } from 'vitest'

import { nextEntryNumber } from './numbering'

describe('nextEntryNumber', () => {
  it('بیشینه + ۱ می‌دهد، نه count+1 — دقیقاً باگی که count+1 می‌دهد', () => {
    expect(nextEntryNumber(['1', '2', '10'])).toBe('11')
  })

  it('برای فهرست خالی از ۱ شروع می‌کند', () => {
    expect(nextEntryNumber([])).toBe('1')
  })

  it('رشته‌های غیرعددی نادیده گرفته می‌شوند، نه اینکه خطا بدهند', () => {
    expect(nextEntryNumber(['1', 'ALEF-2', '3'])).toBe('4')
  })

  it('اگر همه غیرعددی باشند از ۱ شروع می‌کند', () => {
    expect(nextEntryNumber(['ALEF-1', 'ALEF-2'])).toBe('1')
  })

  it('ترتیب ورودی مهم نیست، بیشینهٔ واقعی پیدا می‌شود', () => {
    expect(nextEntryNumber(['10', '2', '1'])).toBe('11')
  })
})
