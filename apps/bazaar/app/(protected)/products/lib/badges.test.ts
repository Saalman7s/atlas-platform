// فاز ۲۷ کارت ۱۳ — شرط سه نشان فهرست و دو بخش شرطی فرم.
//
// پذیرش کارت: «نبودن بخش ردیابی و دو نشان ردیابی وقتی featureTracing خاموش است با تست
// شرط ثابت شود، نه با مرورگر» — همین فایل.
import { describe, expect, it } from 'vitest'
import {
  isBelowMinStock,
  showInventorySection,
  showNearExpiryBadge,
  showTracingSection,
  showUnknownBatchBadge,
} from './badges'

describe('isBelowMinStock — Q15', () => {
  const base = { trackInventory: true, stockQty: 5, effectiveMinStockQty: 5 }

  it('روی خودِ حداقل موجودی نشان نمی‌دهد (مرز < است نه <=)', () => {
    expect(isBelowMinStock(base)).toBe(false)
  })

  it('یکی کمتر از حداقل موجودی نشان می‌دهد', () => {
    expect(isBelowMinStock({ ...base, stockQty: 4 })).toBe(true)
  })

  it('موجودی نامعلوم (null) نشان نمی‌دهد', () => {
    expect(isBelowMinStock({ ...base, stockQty: null })).toBe(false)
  })

  it('بی حداقل موجودیِ مؤثر (null) هیچ‌وقت نشان نمی‌دهد — ۰ فرض نمی‌شود', () => {
    expect(isBelowMinStock({ trackInventory: true, stockQty: 0, effectiveMinStockQty: null })).toBe(
      false,
    )
  })

  it('حداقل موجودیِ صریحِ ۰ یعنی «هشدار نمی‌خواهم»، حتی با موجودی ۰', () => {
    expect(isBelowMinStock({ trackInventory: true, stockQty: 0, effectiveMinStockQty: 0 })).toBe(
      false,
    )
  })

  it('کالای بی مدیریت موجودی نشان نمی‌گیرد', () => {
    expect(isBelowMinStock({ ...base, trackInventory: false, stockQty: 0 })).toBe(false)
  })
})

describe('نشان‌های ردیابی — Q31/Q34/Q35', () => {
  it('با کلید ردیابی خاموش، هیچ‌کدام رندر نمی‌شوند — حتی با شمارش مثبت', () => {
    expect(showNearExpiryBadge(false, 3)).toBe(false)
    expect(showUnknownBatchBadge(false, 3)).toBe(false)
  })

  it('با کلید روشن و شمارش مثبت رندر می‌شوند', () => {
    expect(showNearExpiryBadge(true, 1)).toBe(true)
    expect(showUnknownBatchBadge(true, 2)).toBe(true)
  })

  it('شمارش صفر یا نیامده از API رندر نمی‌شود', () => {
    expect(showNearExpiryBadge(true, 0)).toBe(false)
    expect(showNearExpiryBadge(true, undefined)).toBe(false)
    expect(showUnknownBatchBadge(true, null)).toBe(false)
  })
})

describe('بخش‌های شرطی فرم — Q35/Q11', () => {
  it('بخش ردیابی با کلید خاموش در DOM نیست', () => {
    expect(showTracingSection({ featureTracing: false, type: 'GOOD' })).toBe(false)
  })

  it('بخش ردیابی برای خدمت هیچ‌وقت نیست، حتی با کلید روشن', () => {
    expect(showTracingSection({ featureTracing: true, type: 'SERVICE' })).toBe(false)
  })

  it('بخش ردیابی فقط با کلید روشن و کالا', () => {
    expect(showTracingSection({ featureTracing: true, type: 'GOOD' })).toBe(true)
  })

  it('بخش موجودی برای خدمت نیست', () => {
    expect(showInventorySection('SERVICE')).toBe(false)
    expect(showInventorySection('GOOD')).toBe(true)
  })
})
