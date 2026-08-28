import { describe, expect, it } from 'vitest'
import { computeSponsorSplit, computeSplitWithoutSponsor } from './compute-sponsor-split'

describe('computeSponsorSplit', () => {
  it('فاکتور ۵ میلیون، سقف کاملاً آزاد — اعداد تأییدشدهٔ سعید', () => {
    const r = computeSponsorSplit(5_000_000, 0)
    expect(r.discountAmount).toBe(1_000_000)
    expect(r.sponsorAmount).toBe(2_000_000)
    expect(r.customerAmount).toBe(2_000_000)
  })

  it('فاکتور ۶ میلیون — سقف پله‌ای است نه پرتگاهی', () => {
    const r = computeSponsorSplit(6_000_000, 0)
    expect(r.sponsorAmount).toBe(2_000_000)   // ۴۰٪ فقط روی ۵ میلیون مشمول
    expect(r.customerAmount).toBe(2_800_000)  // ۴۰٪×۵م + ۸۰٪×۱م
    expect(r.discountAmount).toBe(1_200_000)  // ۲۰٪ روی کل ۶ میلیون
  })

  it('سقف بین چند فاکتور همان شخص مصرف می‌شود', () => {
    const r = computeSponsorSplit(4_000_000, 2_000_000)
    expect(r.eligibleAmount).toBe(3_000_000)
    expect(r.sponsorAmount).toBe(1_200_000)
    expect(r.customerAmount).toBe(2_000_000)
    expect(r.remainingCeiling).toBe(0)
  })

  it('سقف تمام‌شده — شرکت سهمی ندارد ولی تخفیف ما سر جایش است', () => {
    const r = computeSponsorSplit(1_000_000, 5_000_000)
    expect(r.sponsorAmount).toBe(0)
    expect(r.discountAmount).toBe(200_000)
    expect(r.customerAmount).toBe(800_000)
  })

  it('جمع سه سهم همیشه دقیقاً برابر مبلغ فاکتور است، حتی با ارقام فرد', () => {
    for (const total of [1_234_567, 999_999, 7_777_777, 3, 5_000_001]) {
      const r = computeSponsorSplit(total, 0)
      expect(r.discountAmount + r.sponsorAmount + r.customerAmount).toBe(total)
    }
  })

  it('بدون کد ملی: شرکت شریک نیست', () => {
    const r = computeSplitWithoutSponsor(1_000_000, true)
    expect(r.sponsorAmount).toBe(0)
    expect(r.discountAmount).toBe(200_000)
    expect(r.customerAmount).toBe(800_000)
  })
})
