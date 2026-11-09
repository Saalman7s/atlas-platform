import { describe, expect, it } from 'vitest'
import { isOpenPurchase, purchaseQuantityRule, remainingPurchasable, STALE_PENDING_MINUTES } from './share-purchase-rules'

describe('purchaseQuantityRule — min/max پویا (SHAREHOLDER_REGISTER.md §۴)', () => {
  describe('min === max === 20 (پیش‌فرض — باید دقیقاً رفتار قدیم requiredPurchaseQuantity را بدهد)', () => {
    const limits = { minQuantity: 20, maxQuantity: 20 }

    it('موجودی ۰ بدون خرید باز → EXACT(20)', () => {
      expect(purchaseQuantityRule(0, false, limits)).toEqual({ kind: 'EXACT', quantity: 20 })
    })

    it('موجودی ۱۰ → EXACT(10)', () => {
      expect(purchaseQuantityRule(10, false, limits)).toEqual({ kind: 'EXACT', quantity: 10 })
    })

    it('موجودی ۱۹ → EXACT(1)', () => {
      expect(purchaseQuantityRule(19, false, limits)).toEqual({ kind: 'EXACT', quantity: 1 })
    })

    it('موجودی ۲۰ → BLOCKED (سقف رسیده)', () => {
      expect(purchaseQuantityRule(20, false, limits)).toEqual({ kind: 'BLOCKED' })
    })

    it('موجودی ۲۵ (نباید رخ دهد ولی تابع باید امن بماند) → BLOCKED', () => {
      expect(purchaseQuantityRule(25, false, limits)).toEqual({ kind: 'BLOCKED' })
    })

    it('خرید باز → BLOCKED حتی با موجودی کم', () => {
      expect(purchaseQuantityRule(0, true, limits)).toEqual({ kind: 'BLOCKED' })
      expect(purchaseQuantityRule(18, true, limits)).toEqual({ kind: 'BLOCKED' })
    })
  })

  describe('min=20, max=50 (سقف افزایش‌یافته از تنظیمات)', () => {
    const limits = { minQuantity: 20, maxQuantity: 50 }

    it('زیر حداقل (موجودی ۵) → EXACT اجباری تا حداقل', () => {
      expect(purchaseQuantityRule(5, false, limits)).toEqual({ kind: 'EXACT', quantity: 15 })
    })

    it('دقیقاً روی حداقل (موجودی ۲۰) → RANGE آزاد ۱ تا ۳۰', () => {
      expect(purchaseQuantityRule(20, false, limits)).toEqual({ kind: 'RANGE', min: 1, max: 30 })
    })

    it('بین حداقل و سقف (موجودی ۳۵) → RANGE آزاد ۱ تا ۱۵', () => {
      expect(purchaseQuantityRule(35, false, limits)).toEqual({ kind: 'RANGE', min: 1, max: 15 })
    })

    it('دقیقاً روی سقف (موجودی ۵۰) → BLOCKED', () => {
      expect(purchaseQuantityRule(50, false, limits)).toEqual({ kind: 'BLOCKED' })
    })

    it('بالای سقف (موجودی ۶۰) → BLOCKED', () => {
      expect(purchaseQuantityRule(60, false, limits)).toEqual({ kind: 'BLOCKED' })
    })

    it('خرید باز → BLOCKED حتی در بازهٔ آزاد', () => {
      expect(purchaseQuantityRule(35, true, limits)).toEqual({ kind: 'BLOCKED' })
    })
  })
})

describe('remainingPurchasable', () => {
  it('BLOCKED → ۰', () => {
    expect(remainingPurchasable({ kind: 'BLOCKED' })).toBe(0)
  })
  it('EXACT → همان quantity', () => {
    expect(remainingPurchasable({ kind: 'EXACT', quantity: 7 })).toBe(7)
  })
  it('RANGE → همان max', () => {
    expect(remainingPurchasable({ kind: 'RANGE', min: 1, max: 12 })).toBe(12)
  })
})

describe('isOpenPurchase — PENDING کهنه قفل نمی‌کند (ETB-M19)', () => {
  const now = Date.UTC(2026, 10, 9, 8, 0, 0)
  const ago = (min: number) => new Date(now - min * 60 * 1000)
  it('PENDING تازه باز است', () => {
    expect(isOpenPurchase({ status: 'PENDING', createdAt: ago(5) }, now)).toBe(true)
  })
  it('PENDING کهنه‌تر از آستانه باز نیست', () => {
    expect(isOpenPurchase({ status: 'PENDING', createdAt: ago(STALE_PENDING_MINUTES + 1) }, now)).toBe(false)
  })
  it('AWAITING_APPROVAL و REJECTED همیشه بازند، حتی قدیمی', () => {
    expect(isOpenPurchase({ status: 'AWAITING_APPROVAL', createdAt: ago(10_000) }, now)).toBe(true)
    expect(isOpenPurchase({ status: 'REJECTED', createdAt: ago(10_000) }, now)).toBe(true)
  })
  it('PAID/FAILED/CANCELLED/REFUNDED باز نیستند', () => {
    for (const status of ['PAID', 'FAILED', 'CANCELLED', 'REFUNDED']) {
      expect(isOpenPurchase({ status, createdAt: ago(1) }, now)).toBe(false)
    }
  })
})
