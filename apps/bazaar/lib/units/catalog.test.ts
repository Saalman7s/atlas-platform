import { describe, expect, it } from 'vitest'
import {
  formatQty,
  getUnit,
  sameDimension,
  toBaseQty,
  fromBaseQty,
  validateQtyPrecision,
  UNIT_CATALOG,
  MAX_DECIMALS,
} from './catalog'
import { buildUnitMap, type UnitRow } from './types'
import { resolveSecondaryFactor, packBarcodeWins } from './secondary-unit'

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

// فاز ۲۷ کارت ۰۸ — نقشهٔ سازمان: دقیقاً همان نُه واحدی که add-tenant.ts (کارت ۰۳)
// seed می‌کند، به‌علاوهٔ دو واحد مثالی که فقط یک فروشگاه در جدول خودش می‌سازد.
const SEEDED_SYSTEM_UNITS: UnitRow[] = (Object.values(UNIT_CATALOG) as Array<(typeof UNIT_CATALOG)[keyof typeof UNIT_CATALOG]>).map(
  (u, i) => ({
    id: `unit-${i}`,
    code: u.code,
    name: u.label,
    dimension: u.dimension,
    factorToBase: u.factor,
    decimals: MAX_DECIMALS[u.dimension],
    isSystem: true,
    isActive: true,
  }),
)

const CUSTOM_PIECE_UNIT: UnitRow = {
  id: 'unit-taghe',
  code: 'TAGHE',
  name: 'طاقه',
  dimension: 'COUNT',
  factorToBase: 1,
  decimals: 0,
  isSystem: false,
  isActive: true,
}

const CUSTOM_LENGTH_UNIT: UnitRow = {
  id: 'unit-meter',
  code: 'METER',
  name: 'متر',
  dimension: 'LENGTH',
  factorToBase: 1_000,
  decimals: 3,
  isSystem: false,
  isActive: true,
}

const ORG_UNIT_MAP = buildUnitMap([...SEEDED_SYSTEM_UNITS, CUSTOM_PIECE_UNIT, CUSTOM_LENGTH_UNIT])

describe('کارت ۰۸ — یکسانی با/بدون نقشهٔ سازمان برای نُه واحد سیستمی', () => {
  it.each(Object.values(UNIT_CATALOG).map((u) => u.code))('%s: toBaseQty/formatQty/validateQtyPrecision یکسان‌اند', (code) => {
    const displayQty = MAX_DECIMALS[getUnit(code).dimension] === 0 ? 3 : 1.234
    const withMap = {
      base: toBaseQty(displayQty, code, ORG_UNIT_MAP),
      formatted: formatQty(toBaseQty(displayQty, code, ORG_UNIT_MAP), code, ORG_UNIT_MAP),
      precisionError: validateQtyPrecision(displayQty, code, ORG_UNIT_MAP),
    }
    const withoutMap = {
      base: toBaseQty(displayQty, code),
      formatted: formatQty(toBaseQty(displayQty, code), code),
      precisionError: validateQtyPrecision(displayQty, code),
    }
    expect(withMap).toEqual(withoutMap)
  })

  // جدول یکسانی — برای گزارش کارت
  it('جدول کامل یکسانی برای هر نُه واحد', () => {
    const table = Object.values(UNIT_CATALOG).map((u) => ({
      code: u.code,
      base: toBaseQty(1, u.code, ORG_UNIT_MAP),
      withMap: formatQty(1000, u.code, ORG_UNIT_MAP),
      withoutMap: formatQty(1000, u.code),
    }))
    for (const row of table) expect(row.withMap).toBe(row.withoutMap)
    expect(table).toHaveLength(9)
  })
})

describe('کارت ۰۸ — واحد آزاد «طاقه» (COUNT، فقط با نقشه)', () => {
  it('۲٫۵ رد می‌شود با پیام فارسی', () => {
    const error = validateQtyPrecision(2.5, 'TAGHE', ORG_UNIT_MAP)
    expect(error).toBe('مقدار این واحد باید عدد صحیح باشد')
  })

  it('۳ پذیرفته می‌شود', () => {
    expect(validateQtyPrecision(3, 'TAGHE', ORG_UNIT_MAP)).toBeNull()
  })
})

describe('کارت ۰۸ — بُعد چهارم «طول» (متر، ضریب ۱۰۰۰، ۳ رقم اعشار)', () => {
  it('۱٫۲۳۴ متر → ۱۲۳۴ میلی‌متر → «۱٫۲۳۴ متر»', () => {
    const qtyBase = toBaseQty(1.234, 'METER', ORG_UNIT_MAP)
    expect(qtyBase).toBe(1234)
    expect(formatQty(qtyBase, 'METER', ORG_UNIT_MAP)).toBe('۱٫۲۳۴ متر')
  })
})

describe('کارت ۰۸ — resolveSecondaryFactor', () => {
  it('override سطح فاکتور وقتی هست برنده است', () => {
    expect(resolveSecondaryFactor({ productFactor: 12, invoiceOverrideFactor: 24 })).toEqual({
      factor: 24,
      source: 'invoiceOverride',
    })
  })

  it('بدون override، ضریب خود کالا برنده است', () => {
    expect(resolveSecondaryFactor({ productFactor: 12, invoiceOverrideFactor: null })).toEqual({
      factor: 12,
      source: 'product',
    })
  })

  it('هیچ‌کدام نبود ⟹ null', () => {
    expect(resolveSecondaryFactor({ productFactor: null, invoiceOverrideFactor: null })).toBeNull()
  })
})

describe('کارت ۰۸ — packBarcodeWins (Q27-ب)', () => {
  it('عدد بارکد وقتی با ضریب کالا فرق دارد برنده است', () => {
    expect(packBarcodeWins(6, 12)).toEqual({ factor: 6, disagreesWithProductFactor: true })
  })

  it('توافق داشتند ⟹ بدون پرچم', () => {
    expect(packBarcodeWins(12, 12)).toEqual({ factor: 12, disagreesWithProductFactor: false })
  })
})
