import { describe, expect, it } from 'vitest'
import { classifyInquiryStatus } from './zibal-reconcile-policy'

const LIFETIME = 30 * 60 * 1000

describe('classifyInquiryStatus', () => {
  it('status=1 (پرداخت‌شده، تأیید‌شده) ⇒ باید verify و نهایی شود', () => {
    expect(classifyInquiryStatus(1, 0, LIFETIME)).toBe('VERIFY_AND_FINALIZE')
  })

  it('status=2 (پرداخت‌شده، تأیید‌نشده) ⇒ باید verify و نهایی شود', () => {
    expect(classifyInquiryStatus(2, 0, LIFETIME)).toBe('VERIFY_AND_FINALIZE')
  })

  it.each([3, 4, 5, 6, 7, 8, 9, 10, 11, 12])('status=%i (کد نهایی شکست) ⇒ مستقیم FAILED', (status) => {
    expect(classifyInquiryStatus(status, 0, LIFETIME)).toBe('MARK_FAILED')
  })

  it('status=-1 و هنوز به مهلت نرسیده ⇒ صبر کن (تیک بعدی دوباره چک کند)', () => {
    expect(classifyInquiryStatus(-1, LIFETIME - 1, LIFETIME)).toBe('WAIT')
  })

  it('status=-1 و دقیقاً روی مهلت ⇒ منقضی', () => {
    expect(classifyInquiryStatus(-1, LIFETIME, LIFETIME)).toBe('EXPIRE')
  })

  it('status=-1 و بعد از مهلت نشست ⇒ منقضی (دیگر هرگز تکمیل نمی‌شود)', () => {
    expect(classifyInquiryStatus(-1, LIFETIME + 1, LIFETIME)).toBe('EXPIRE')
  })

  it('status نامعلوم (undefined — پاسخ معتبر بدون فیلد status) ⇒ صبر کن، نه FAILED', () => {
    expect(classifyInquiryStatus(undefined, LIFETIME + 1, LIFETIME)).toBe('WAIT')
  })

  it('کد ناشناختهٔ مثبت (مثلاً status=99، تغییر احتمالی آیندهٔ API) ⇒ به‌عنوان شکست نهایی رفتار می‌کند', () => {
    expect(classifyInquiryStatus(99, 0, LIFETIME)).toBe('MARK_FAILED')
  })
})
