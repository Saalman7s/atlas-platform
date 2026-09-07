import { describe, expect, it } from 'vitest'
import {
  formatQty,
  getUnit,
  sameDimension,
  toBaseQty,
  fromBaseQty,
  validateQtyPrecision,
} from './catalog'

// تست پذیرش ۱ و ۲ سند فیچر — همان سناریوی واقعی شیرهٔ سعید.
describe('سناریوی واقعی — شیره: ۱۴٫۲۳۵ کیلوگرم × ۶۰٬۰۰۰', () => {
  it('qtyBase = 14235، amount = 854100', () => {
    const qtyBase = toBaseQty(14.235, 'KILOGRAM')
    expect(qtyBase).toBe(14235)
    const unitPrice = 60_000
    const factor = getUnit('KILOGRAM').factor
    const amount = Math.round((qtyBase * unitPrice) / factor)
    expect(amount).toBe(854_100)
  })

  it('نمایش: «۱۴٫۲۳۵ کیلوگرم»', () => {
    expect(formatQty(14235, 'KILOGRAM')).toBe('۱۴٫۲۳۵ کیلوگرم')
  })
})

describe('سناریوی واقعی — روغن: ۲٫۵ لیتر', () => {
  it('qtyBase = 2500 میلی‌لیتر', () => {
    expect(toBaseQty(2.5, 'LITER')).toBe(2500)
  })

  it('نمایش: «۲٫۵ لیتر»', () => {
    expect(formatQty(2500, 'LITER')).toBe('۲٫۵ لیتر')
  })
})

describe('ممیز شناور', () => {
  it('round اجباری: 1.005 * 100 خام عدد ناقص می‌دهد، toBaseQty درستش می‌کند', () => {
    expect(1.005 * 100).not.toBe(100.5)
    expect(toBaseQty(1.005, 'LITER')).toBe(1005)
  })
})

describe('اعتبارسنجی رقم اعشار', () => {
  it('۳ رقم اعشار برای وزن مجاز است', () => {
    expect(validateQtyPrecision(14.235, 'KILOGRAM')).toBeNull()
  })

  it('۴ رقم اعشار برای وزن رد می‌شود', () => {
    expect(validateQtyPrecision(14.2355, 'KILOGRAM')).not.toBeNull()
  })

  it('COUNT اصلاً اعشار نمی‌پذیرد', () => {
    expect(validateQtyPrecision(2.5, 'PIECE')).not.toBeNull()
    expect(validateQtyPrecision(2, 'PIECE')).toBeNull()
  })

  it('واحد قهقرایی (null) هم COUNT صحیح است', () => {
    expect(validateQtyPrecision(2.5, null)).not.toBeNull()
    expect(validateQtyPrecision(51, null)).toBeNull()
  })
})

describe('سازگاری قهقرایی — واحد null یا کد ناشناس', () => {
  it('null یعنی COUNT با ضریب ۱ — بدون هیچ تبدیلی', () => {
    expect(toBaseQty(51, null)).toBe(51)
    expect(fromBaseQty(51, null)).toBe(51)
    expect(getUnit(null).dimension).toBe('COUNT')
    expect(getUnit(null).factor).toBe(1)
  })

  it('کد ناشناس/قدیمی هم به همان قهقرایی برمی‌گردد', () => {
    expect(getUnit('نامعتبر').factor).toBe(1)
  })
})

describe('هم‌بُعدی', () => {
  it('کیلوگرم و گرم هم‌بُعدند', () => {
    expect(sameDimension('KILOGRAM', 'GRAM')).toBe(true)
  })

  it('وزن و حجم هم‌بُعد نیستند', () => {
    expect(sameDimension('KILOGRAM', 'LITER')).toBe(false)
  })
})
