// فاز ۱۷ گام ۵ — کارت ۰۳: splitProportional تا امروز تست نداشت و حالا سه کارت
// (۰۲ تقویم، ۰۳ سرمایه/سود، ۰۴ ارزش‌گذاری) دقیقاً روی رفتار باقی‌مانده‌اش حساب می‌کنند.
// 🔴 این فایل allocate.ts را ویرایش نمی‌کند — فقط تستش را می‌نویسد.
import { describe, expect, it } from 'vitest'
import { landedUnitCost, splitProportional } from './allocate'

describe('splitProportional', () => {
  it('Σ نتیجه دقیقاً برابر مبلغ اصلی است، حتی وقتی بخش‌پذیر نیست', () => {
    const shares = splitProportional(100, [1, 1, 1])
    expect(shares.reduce((a, b) => a + b, 0)).toBe(100)
  })

  it('باقی‌مانده به بزرگ‌ترین وزن می‌رود', () => {
    // 100 بین وزن‌های 1,2,7 به‌نسبت: 10، 20، 70 — دقیقاً بخش‌پذیر، باقی‌مانده صفر.
    // یک مثال با باقی‌مانده: 10 بین وزن‌های 1,1,1 → هرکدام floor(10/3)=3، باقی‌مانده ۱،
    // باید به بزرگ‌ترین وزن برود؛ با وزن‌های مساوی یعنی اولین اندیس با آن وزن (تست بعدی)،
    // این‌جا وزن‌ها نامساوی‌اند تا «بزرگ‌ترین» بدون ابهامِ تساوی سنجیده شود.
    const shares = splitProportional(10, [1, 1, 5])
    // floor: 10*1/7=1, 10*1/7=1, 10*5/7=7 → جمع 9، باقی‌مانده 1 → به بزرگ‌ترین وزن (اندیس ۲)
    expect(shares).toEqual([1, 1, 8])
    expect(shares.reduce((a, b) => a + b, 0)).toBe(10)
  })

  it('تساوی وزن‌ها — باقی‌مانده به اولین اندیس می‌رود', () => {
    const shares = splitProportional(10, [1, 1, 1])
    // floor(10/3)=3 سه‌بار → جمع 9، باقی‌مانده 1 → اولین اندیس با بزرگ‌ترین وزن = اندیس ۰
    expect(shares).toEqual([4, 3, 3])
  })

  it('مبلغ منفی (حالت CREDIT_CLOSE) — رفتار گرد کردن قرینه‌ی حالت مثبت می‌ماند', () => {
    const positive = splitProportional(10, [1, 1, 1])
    const negative = splitProportional(-10, [1, 1, 1])
    expect(negative).toEqual(positive.map((s) => -s))
    expect(negative.reduce((a, b) => a + b, 0)).toBe(-10)
  })

  it('همهٔ وزن‌ها صفر ⟹ همه صفر، نه تقسیم مساوی', () => {
    const shares = splitProportional(100, [0, 0, 0])
    expect(shares).toEqual([0, 0, 0])
  })

  it('مبلغ صفر ⟹ همه صفر', () => {
    expect(splitProportional(0, [1, 2, 3])).toEqual([0, 0, 0])
  })

  it('وزن منفی خطا می‌دهد', () => {
    expect(() => splitProportional(100, [1, -1])).toThrow()
  })

  it('آرایهٔ وزن خالی ⟹ نتیجهٔ خالی', () => {
    expect(splitProportional(100, [])).toEqual([])
  })

  it('۰۴ ۱۴۰۵/۰۸/۱۰ (OQ-4) — در مقیاس ریالِ تازه هم Σ دقیقاً برابر مبلغ اصلی می‌ماند', () => {
    // یک مبلغ واقعی‌نمای فاکتور به ریال، بین سه سهم به‌نسبت ۳،۵،۱۱ — عمداً بر ۱۹
    // بخش‌پذیر نیست.
    const shares = splitProportional(1_234_567, [3, 5, 11])
    expect(shares.reduce((a, b) => a + b, 0)).toBe(1_234_567)
    expect(shares).toEqual([194_931, 324_886, 714_750])
  })
})

describe('landedUnitCost', () => {
  it('گرد می‌کند به نزدیک‌ترین ریال، نه رو به پایین', () => {
    // (1000 + 0) / 3 = 333.33 → نزدیک‌ترین = 333
    expect(landedUnitCost(1000, 0, 3)).toBe(333)
    // (1000 + 1) / 3 = 333.67 → نزدیک‌ترین = 334
    expect(landedUnitCost(1000, 1, 3)).toBe(334)
  })

  it('qty صفر یا منفی ⟹ صفر', () => {
    expect(landedUnitCost(1000, 0, 0)).toBe(0)
    expect(landedUnitCost(1000, 0, -1)).toBe(0)
  })
})
