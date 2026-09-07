import { describe, expect, it } from 'vitest'
import { computeMassBalance, formatMassBalanceMessage } from './mass-balance'

// تست پذیرش ۵ سند فیچر واحد واقعی
describe('تولید هم‌بُعد — ۱۴٬۰۰۰ گرم ورودی، ۱۳٬۶۵۰ گرم خروجی', () => {
  it('اختلاف = ۳۵۰ گرم، بلاک نمی‌کند فقط محاسبه می‌شود', () => {
    const balance = computeMassBalance(
      [{ qtyBase: 14_000, unitCode: 'GRAM' }],
      { qtyBase: 13_650, unitCode: 'GRAM' },
    )
    expect(balance).not.toBeNull()
    expect(balance!.diff).toBe(350)
    expect(formatMassBalanceMessage(balance!)).toContain('۳۵۰')
    expect(formatMassBalanceMessage(balance!)).toContain('گرم')
  })

  it('چند ورودی هم‌بُعد جمع می‌شوند', () => {
    const balance = computeMassBalance(
      [
        { qtyBase: 10_000, unitCode: 'GRAM' },
        { qtyBase: 4_000, unitCode: 'KILOGRAM' }, // بُعد یکی است، واحد نمایش فرقی نمی‌کند چون qtyBase از قبل پایه است
      ],
      { qtyBase: 13_650, unitCode: 'GRAM' },
    )
    expect(balance!.inputTotal).toBe(14_000)
    expect(balance!.diff).toBe(350)
  })
})

// تست پذیرش ۶ سند فیچر واحد واقعی
describe('تولید ناهمگون (وزن ← حجم) — هیچ هشداری نباید بدهد', () => {
  it('null برمی‌گرداند، نه صفر یا هر عدد دیگر', () => {
    const balance = computeMassBalance(
      [{ qtyBase: 5_000, unitCode: 'GRAM' }], // ورودی وزنی — کره
      { qtyBase: 4_000, unitCode: 'ML' }, // خروجی حجمی — روغن
    )
    expect(balance).toBeNull()
  })

  it('ورودی COUNT برای خروجی WEIGHT هم قابل مقایسه نیست', () => {
    const balance = computeMassBalance(
      [{ qtyBase: 3, unitCode: 'PIECE' }],
      { qtyBase: 1000, unitCode: 'GRAM' },
    )
    expect(balance).toBeNull()
  })

  it('بدون ورودی — قابل مقایسه نیست', () => {
    expect(computeMassBalance([], { qtyBase: 100, unitCode: 'GRAM' })).toBeNull()
  })
})

describe('اختلاف صفر و اختلاف منفی', () => {
  it('برابر دقیق', () => {
    const balance = computeMassBalance([{ qtyBase: 100, unitCode: 'GRAM' }], { qtyBase: 100, unitCode: 'GRAM' })
    expect(balance!.diff).toBe(0)
    expect(formatMassBalanceMessage(balance!)).toContain('دقیقاً برابر')
  })

  it('خروجی از ورودی بیشتر (منفی)', () => {
    const balance = computeMassBalance([{ qtyBase: 90, unitCode: 'GRAM' }], { qtyBase: 100, unitCode: 'GRAM' })
    expect(balance!.diff).toBe(-10)
    expect(formatMassBalanceMessage(balance!)).toContain('بیشتر است')
  })
})
