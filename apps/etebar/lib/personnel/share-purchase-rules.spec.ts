import { describe, expect, it } from 'vitest'
import { requiredPurchaseQuantity } from './share-purchase-rules'

describe('requiredPurchaseQuantity — سقف اجباری ۲۰ سهم (SHAREHOLDER_REGISTER.md §۴/۹)', () => {
  it('موجودی ۰ بدون خرید باز → دقیقاً ۲۰', () => {
    expect(requiredPurchaseQuantity(0, false)).toBe(20)
  })

  it('موجودی ۱۰ → دقیقاً ۱۰', () => {
    expect(requiredPurchaseQuantity(10, false)).toBe(10)
  })

  it('موجودی ۱۹ → دقیقاً ۱', () => {
    expect(requiredPurchaseQuantity(19, false)).toBe(1)
  })

  it('موجودی ۲۰ → null (سقف رسیده)', () => {
    expect(requiredPurchaseQuantity(20, false)).toBeNull()
  })

  it('موجودی ۲۵ (نباید رخ دهد ولی تابع باید امن بماند) → null', () => {
    expect(requiredPurchaseQuantity(25, false)).toBeNull()
  })

  it('خرید باز (PENDING/AWAITING_APPROVAL) → null حتی با موجودی کم', () => {
    expect(requiredPurchaseQuantity(0, true)).toBeNull()
    expect(requiredPurchaseQuantity(18, true)).toBeNull()
  })
})
