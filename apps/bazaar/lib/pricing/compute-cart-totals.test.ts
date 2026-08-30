import { describe, expect, it } from 'vitest'
import { computeCartTotals } from './compute-cart-totals'

describe('computeCartTotals', () => {
  it('سبد خالی همه‌چیز را صفر می‌دهد', () => {
    expect(computeCartTotals([])).toEqual({
      subtotal: 0,
      manualDiscount: 0,
      total: 0,
      itemDiscount: 0,
      planEligibleBase: 0,
      otherItemsTotal: 0,
      payable: 0,
    })
  })

  it('همان سناریوی واقعی صفحهٔ فروش: ۲۰٪ تخفیف دسته', () => {
    // دقیقاً سبدی که در تست زندهٔ ۱۴۰۵/۰۶/۰۹ عدد درشت اشتباه نشان می‌داد
    const t = computeCartTotals([
      { unitPrice: 560_000, qty: 2, discountPercent: 20 },
      { unitPrice: 170_000, qty: 1, discountPercent: 20 },
      { unitPrice: 600_000, qty: 1, discountPercent: 20 },
    ])
    expect(t.subtotal).toBe(1_890_000)
    expect(t.itemDiscount).toBe(378_000)
    expect(t.payable).toBe(1_512_000)
    expect(t.planEligibleBase).toBe(1_890_000)
    expect(t.otherItemsTotal).toBe(0)
  })

  it('اقلام با و بدون تخفیف را از هم جدا می‌کند', () => {
    const t = computeCartTotals([
      { unitPrice: 100_000, qty: 1, discountPercent: 20 },
      { unitPrice: 50_000, qty: 2, discountPercent: 0 },
    ])
    expect(t.planEligibleBase).toBe(100_000)
    expect(t.otherItemsTotal).toBe(100_000)
    expect(t.itemDiscount).toBe(20_000)
    expect(t.payable).toBe(180_000)
  })

  it('تخفیف دستی از جمع کم می‌شود و روی سقف subtotal بریده می‌شود', () => {
    const lines = [{ unitPrice: 100_000, qty: 1, discountPercent: 0 }]
    expect(computeCartTotals(lines, 30_000).total).toBe(70_000)
    expect(computeCartTotals(lines, 30_000).payable).toBe(70_000)
    // بیشتر از جمع سبد → روی subtotal بریده می‌شود، دقیقاً مثل route handler
    expect(computeCartTotals(lines, 999_999_999).manualDiscount).toBe(100_000)
    expect(computeCartTotals(lines, -5).manualDiscount).toBe(0)
  })

  it('تخفیف دستی و تخفیف دسته با هم، مبلغ دریافتی را منفی نمی‌کنند', () => {
    const t = computeCartTotals([{ unitPrice: 100_000, qty: 1, discountPercent: 50 }], 90_000)
    expect(t.total).toBe(10_000)
    expect(t.itemDiscount).toBe(50_000)
    expect(t.payable).toBe(0)
  })
})
