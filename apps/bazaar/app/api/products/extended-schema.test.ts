// فاز ۲۷ کارت ۱۲ — تست‌های خالص طرح Zod (بدون mock سشن، بدون DB)
import { describe, expect, it } from 'vitest'
import { extendedProductApiSchema } from './extended-schema'

// پایهٔ یک payload معتبر (GOOD) برای بازاستفاده در تست‌ها
const validGoodPayload = {
  name: 'کالای آزمون',
  price: 10000,
  categoryId: 'cat-01',
  discountPercent: 0,
  trackInventory: true,
  stockQty: 5,
  isAvailable: true,
  barcodes: [],
  type: 'GOOD',
}

describe('extendedProductApiSchema — فیلدهای اختیاری و ارثی', () => {
  it('payload معتبر GOOD را می‌پذیرد', () => {
    expect(extendedProductApiSchema.safeParse(validGoodPayload).success).toBe(true)
  })

  it('payload معتبر SERVICE را می‌پذیرد', () => {
    const payload = { ...validGoodPayload, type: 'SERVICE', trackInventory: false, stockQty: null }
    expect(extendedProductApiSchema.safeParse(payload).success).toBe(true)
  })

  describe('minStockQty — §۱-الف پک: null = ارث‌بری، ۰ = صریحاً صفر', () => {
    it('null را می‌پذیرد (ارث‌بری از گروه)', () => {
      const result = extendedProductApiSchema.safeParse({ ...validGoodPayload, minStockQty: null })
      expect(result.success).toBe(true)
    })

    it('۰ را می‌پذیرد (صریحاً «بدون حداقل»)', () => {
      const result = extendedProductApiSchema.safeParse({ ...validGoodPayload, minStockQty: 0 })
      expect(result.success).toBe(true)
    })

    it('مقدار منفی را رد می‌کند', () => {
      const result = extendedProductApiSchema.safeParse({ ...validGoodPayload, minStockQty: -1 })
      expect(result.success).toBe(false)
    })

    it('رشته را رد می‌کند', () => {
      const result = extendedProductApiSchema.safeParse({ ...validGoodPayload, minStockQty: 'ده' })
      expect(result.success).toBe(false)
    })
  })

  describe('taxRatePercent — محدودهٔ ۰–۱۰۰', () => {
    it('null را می‌پذیرد (ارث‌بری)', () => {
      expect(extendedProductApiSchema.safeParse({ ...validGoodPayload, taxRatePercent: null }).success).toBe(true)
    })

    it('۰ را می‌پذیرد', () => {
      expect(extendedProductApiSchema.safeParse({ ...validGoodPayload, taxRatePercent: 0 }).success).toBe(true)
    })

    it('۱۰۰ را می‌پذیرد', () => {
      expect(extendedProductApiSchema.safeParse({ ...validGoodPayload, taxRatePercent: 100 }).success).toBe(true)
    })

    it('بیش از ۱۰۰ را رد می‌کند', () => {
      const result = extendedProductApiSchema.safeParse({ ...validGoodPayload, taxRatePercent: 101 })
      expect(result.success).toBe(false)
    })
  })

  describe('SERVICE — normalize به بدون موجودی و بارکد', () => {
    it('payload SERVICE با trackInventory=false و stockQty=null را می‌پذیرد', () => {
      const payload = { ...validGoodPayload, type: 'SERVICE', trackInventory: false, stockQty: null }
      const result = extendedProductApiSchema.safeParse(payload)
      expect(result.success).toBe(true)
      if (result.success) {
        expect(result.data.type).toBe('SERVICE')
        expect(result.data.trackInventory).toBe(false)
        expect(result.data.stockQty).toBeNull()
      }
    })
  })

  describe('tracingMode', () => {
    it('NONE را می‌پذیرد', () => {
      expect(extendedProductApiSchema.safeParse({ ...validGoodPayload, tracingMode: 'NONE' }).success).toBe(true)
    })

    it('BATCH را می‌پذیرد (کنترل منطقی در route انجام می‌شود)', () => {
      expect(extendedProductApiSchema.safeParse({ ...validGoodPayload, tracingMode: 'BATCH' }).success).toBe(true)
    })

    it('مقدار نامعتبر را رد می‌کند', () => {
      expect(extendedProductApiSchema.safeParse({ ...validGoodPayload, tracingMode: 'INVALID' }).success).toBe(false)
    })

    it('null را می‌پذیرد (نفرستاده)', () => {
      expect(extendedProductApiSchema.safeParse({ ...validGoodPayload, tracingMode: null }).success).toBe(true)
    })
  })

  describe('secondaryUnitFactor — ضریب ≥ ۱', () => {
    it('۱ را می‌پذیرد', () => {
      expect(extendedProductApiSchema.safeParse({ ...validGoodPayload, secondaryUnitFactor: 1 }).success).toBe(true)
    })

    it('۰ را رد می‌کند', () => {
      expect(extendedProductApiSchema.safeParse({ ...validGoodPayload, secondaryUnitFactor: 0 }).success).toBe(false)
    })

    it('null را می‌پذیرد', () => {
      expect(extendedProductApiSchema.safeParse({ ...validGoodPayload, secondaryUnitFactor: null }).success).toBe(true)
    })
  })

  describe('itemCode', () => {
    it('null را می‌پذیرد (ارسال‌نشده)', () => {
      expect(extendedProductApiSchema.safeParse({ ...validGoodPayload, itemCode: null }).success).toBe(true)
    })

    it('رشتهٔ معتبر را می‌پذیرد', () => {
      expect(extendedProductApiSchema.safeParse({ ...validGoodPayload, itemCode: 'ABC-001' }).success).toBe(true)
    })
  })

  it('stockQty اجباری است وقتی trackInventory=true', () => {
    const result = extendedProductApiSchema.safeParse({ ...validGoodPayload, trackInventory: true, stockQty: null })
    expect(result.success).toBe(false)
    if (!result.success) {
      expect(result.error.issues.some((i) => i.path.includes('stockQty'))).toBe(true)
    }
  })
})
