import { describe, expect, it } from 'vitest'
import { personNameMatches, splitCombinedName } from './name-match'

describe('personNameMatches', () => {
  it('ي عربی را با ی فارسی یکسان می‌داند', () => {
    expect(personNameMatches('علي رضایی', 'علی رضایی')).toBe(true)
  })

  it('ك عربی را با ک فارسی یکسان می‌داند', () => {
    expect(personNameMatches('اكبر محمدی', 'اکبر محمدی')).toBe(true)
  })

  it('نیم‌فاصله و فاصلهٔ داخلی نام را نادیده می‌گیرد', () => {
    expect(personNameMatches('آخوند صنوبری', 'آخوندصنوبری')).toBe(true)
    expect(personNameMatches('آخوند‌صنوبری', 'آخوند صنوبری')).toBe(true)
  })

  it('ترتیب نام و نام‌خانوادگی را بی‌اهمیت می‌داند', () => {
    expect(personNameMatches('رضا احمدی', 'احمدی رضا')).toBe(true)
  })

  it('substring یا fuzzy match نیست', () => {
    expect(personNameMatches('رضا احمدی', 'رضا احمدی‌نژاد')).toBe(false)
    expect(personNameMatches('رضا', 'رضا احمدی')).toBe(false)
  })

  it('نام واقعاً متفاوت را رد می‌کند', () => {
    expect(personNameMatches('رضا احمدی', 'حسن محمدی')).toBe(false)
  })
})

describe('splitCombinedName', () => {
  it('«خانوادگی / نام» را جدا می‌کند', () => {
    expect(splitCombinedName('فربد / علي اصغر')).toEqual({ lastName: 'فربد', firstName: 'علی اصغر' })
  })

  it('فاصله‌های اضافه اطراف / را نرمال می‌کند', () => {
    expect(splitCombinedName('فربد/علی اصغر')).toEqual({ lastName: 'فربد', firstName: 'علی اصغر' })
  })

  it('بدون / مقدار null برمی‌گرداند', () => {
    expect(splitCombinedName('فربد علی اصغر')).toBeNull()
  })

  it('نیمهٔ خالی را null برمی‌گرداند', () => {
    expect(splitCombinedName('فربد /')).toBeNull()
    expect(splitCombinedName('/ علی اصغر')).toBeNull()
  })
})
