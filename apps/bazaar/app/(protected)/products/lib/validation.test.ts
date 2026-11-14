// فاز ۲۷ کارت ۱۳ — تست توابع خالصِ فرم کالا.
//
// سه چیزی که این‌جا قفل می‌شود و اگر بشکند داده واقعاً خراب می‌شود:
// ۱. 🔴 پک §۱-الف: فیلد ارثیِ پاک‌شده `null` می‌فرستد و `0` صریح `0` می‌ماند.
// ۲. Q11=ب: «خدمت» فیلدهای موجودی/بارکد/ردیابی را از payload حذف می‌کند.
// ۳. payload فرم با schema واقعی API (کارت ۱۲) parse می‌شود — آینه‌بودن دو طرف تست
//    می‌شود، نه فرض.
import { describe, expect, it } from 'vitest'
import { extendedProductApiSchema } from '../../../api/products/extended-schema'
import {
  defaultProductFormValues,
  parseNullableInt,
  toProductPayload,
  type ProductFormValues,
} from './validation'
import { inheritedPercentHint, inheritedQtyHint, legacyUnitHint } from './format'

function formValues(overrides: Partial<ProductFormValues> = {}): ProductFormValues {
  return {
    ...defaultProductFormValues,
    name: 'شیر پرچرب',
    categoryId: 'cat-1',
    barcodes: [],
    ...overrides,
  }
}

describe('parseNullableInt — ۰ در برابر ارثی', () => {
  it('ورودی خالی ⟹ null (یعنی از گروه ارث ببر)', () => {
    expect(parseNullableInt('')).toBeNull()
    expect(parseNullableInt('   ')).toBeNull()
  })

  it('«۰» ⟹ ۰ و هرگز null — صفرِ صریح معنای خودش را دارد', () => {
    expect(parseNullableInt('0')).toBe(0)
    expect(parseNullableInt('۰')).toBe(0)
  })

  it('ارقام فارسی و عربی خوانده می‌شوند', () => {
    expect(parseNullableInt('۹')).toBe(9)
    expect(parseNullableInt('١٢')).toBe(12)
  })

  it('نویسهٔ غیررقم دور ریخته می‌شود، نه اینکه کل عدد بپرد', () => {
    expect(parseNullableInt('12 عدد')).toBe(12)
  })
})

describe('toProductPayload — فیلدهای ارثی', () => {
  it('فیلد ارثیِ پاک‌شده null می‌فرستد، نه ۰', () => {
    const payload = toProductPayload(
      formValues({ taxRatePercent: null, minStockQty: null, discountPercent: null }),
    )
    expect(payload.taxRatePercent).toBeNull()
    expect(payload.minStockQty).toBeNull()
    expect(payload.discountPercent).toBeNull()
    expect(payload.isTaxExempt).toBeNull()
  })

  it('۰ صریح ۰ می‌ماند', () => {
    const payload = toProductPayload(
      formValues({ taxRatePercent: 0, minStockQty: 0, discountPercent: 0, trackInventory: true, stockQty: 0 }),
    )
    expect(payload.taxRatePercent).toBe(0)
    expect(payload.minStockQty).toBe(0)
    expect(payload.discountPercent).toBe(0)
    expect(payload.stockQty).toBe(0)
  })

  it('متن خالی ⟹ null (کارت ۱۲ رشتهٔ خالیِ کد کالا را رد می‌کند)', () => {
    const payload = toProductPayload(formValues({ itemCode: '   ', note: '', moadianItemId: '' }))
    expect(payload.itemCode).toBeNull()
    expect(payload.note).toBeNull()
    expect(payload.moadianItemId).toBeNull()
  })

  it('ضریب واحد دوم بی واحد دوم پاک می‌شود', () => {
    const payload = toProductPayload(formValues({ secondaryUnitId: null, secondaryUnitFactor: 12 }))
    expect(payload.secondaryUnitFactor).toBeNull()
  })
})

describe('toProductPayload — Q11=ب خدمت', () => {
  const service = formValues({
    type: 'SERVICE',
    trackInventory: true,
    stockQty: 7,
    minStockQty: 3,
    shelfLifeDays: 10,
    tracingMode: 'BATCH',
    barcodes: [{ value: '12345678' }],
  })

  it('موجودی، بارکد، ماندگاری و ردیابی از payload حذف می‌شوند', () => {
    const payload = toProductPayload(service)
    expect(payload.trackInventory).toBe(false)
    expect(payload.stockQty).toBeNull()
    expect(payload.minStockQty).toBeNull()
    expect(payload.shelfLifeDays).toBeNull()
    expect(payload.tracingMode).toBe('NONE')
    expect(payload.barcodes).toEqual([])
  })

  it('کالا (GOOD) همان مقادیر را نگه می‌دارد', () => {
    const payload = toProductPayload({ ...service, type: 'GOOD', tracingMode: 'NONE' })
    expect(payload.trackInventory).toBe(true)
    expect(payload.stockQty).toBe(7)
    expect(payload.minStockQty).toBe(3)
    expect(payload.shelfLifeDays).toBe(10)
    expect(payload.barcodes).toEqual(['12345678'])
  })

  it('موجودی وقتی مدیریت موجودی خاموش است null می‌رود', () => {
    const payload = toProductPayload(formValues({ trackInventory: false, stockQty: 7 }))
    expect(payload.stockQty).toBeNull()
  })
})

describe('payload فرم با قرارداد API کارت ۱۲ می‌خواند', () => {
  it('کالای کامل', () => {
    const payload = toProductPayload(
      formValues({
        price: 150000,
        taxRatePercent: 9,
        isTaxExempt: false,
        minStockQty: 0,
        itemCode: 'A-10',
        unitId: 'unit-1',
        secondaryUnitId: 'unit-2',
        secondaryUnitFactor: 12,
        trackInventory: true,
        stockQty: 40,
        barcodes: [{ value: '12345678' }],
      }),
    )
    const parsed = extendedProductApiSchema.safeParse(payload)
    expect(parsed.success, JSON.stringify(parsed.error?.issues)).toBe(true)
  })

  it('خدمت', () => {
    const parsed = extendedProductApiSchema.safeParse(
      toProductPayload(formValues({ type: 'SERVICE', price: 500000 })),
    )
    expect(parsed.success, JSON.stringify(parsed.error?.issues)).toBe(true)
  })

  it('کالای تازه با همهٔ فیلدهای ارثیِ خالی', () => {
    const parsed = extendedProductApiSchema.safeParse(toProductPayload(formValues()))
    expect(parsed.success, JSON.stringify(parsed.error?.issues)).toBe(true)
  })
})

describe('متن‌های ارثی و Q39', () => {
  it('درصد ارثی با رقم فارسی نوشته می‌شود', () => {
    expect(inheritedPercentHint(9)).toBe('ارثی از گروه: ۹٪')
    expect(inheritedPercentHint(0)).toBe('ارثی از گروه: ۰٪')
    expect(inheritedPercentHint(null)).toBe('ارثی از گروه')
  })

  it('حداقل موجودی ارثی', () => {
    expect(inheritedQtyHint(10)).toBe('ارثی از گروه: ۱۰')
    expect(inheritedQtyHint(null)).toBe('ارثی از گروه: بدون حداقل موجودی')
  })

  it('راهنمای واحد قدیمی فقط وقتی برچسبی هست', () => {
    expect(legacyUnitHint('کیلوگرم')).toBe('واحد قدیمی: کیلوگرم — انتخاب واحد جدید')
    expect(legacyUnitHint('  ')).toBeNull()
    expect(legacyUnitHint(null)).toBeNull()
  })
})
