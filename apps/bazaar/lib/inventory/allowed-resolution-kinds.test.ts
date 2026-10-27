// معیار پذیرش کارت 22c (docs/bazaar/tasks/phase-19/cards/22c.md، تصمیم ۳ — ۰۴
// ۱۴۰۵/۰۸/۰۴، BZR-M26): جدول دروازهٔ نوع نتیجه/جهت، کامل — هر سه جهت × هر پنج نوع.
// تابع خالص است (بدون db)، پس همهٔ ۱۵ خانهٔ جدول این‌جا مستقیم سنجیده می‌شوند.
import { describe, expect, it } from 'vitest'
import {
  allowedResolutionKinds,
  DiscrepancyResolutionKindNotAllowedError,
  discrepancyDirection,
  directionLabel,
  resolutionKindNotAllowedMessage,
  type DiscrepancyResolutionKind,
} from './allowed-resolution-kinds'

const ALL_KINDS: DiscrepancyResolutionKind[] = [
  'WASTAGE',
  'RECIPE_INACCURATE',
  'SUPPLIER_FREEBIE',
  'UNRECORDED_PURCHASE',
  'PURCHASE_INVOICE_ERROR',
]

describe('discrepancyDirection/directionLabel (کارت 22c)', () => {
  it('STOCK_COUNT qty>0 ⟹ «کسری»', () => {
    expect(discrepancyDirection({ source: 'STOCK_COUNT', qty: 3 })).toBe('STOCK_COUNT_SHORTAGE')
    expect(directionLabel('STOCK_COUNT_SHORTAGE')).toBe('کسری')
  })

  it('STOCK_COUNT qty<0 ⟹ «مازاد»', () => {
    expect(discrepancyDirection({ source: 'STOCK_COUNT', qty: -3 })).toBe('STOCK_COUNT_SURPLUS')
    expect(directionLabel('STOCK_COUNT_SURPLUS')).toBe('مازاد')
  })

  it('PRODUCTION_SHORTAGE ⟹ «کسری تولید» — صرف‌نظر از علامت qty (همیشه مثبت)', () => {
    expect(discrepancyDirection({ source: 'PRODUCTION_SHORTAGE', qty: 7 })).toBe('PRODUCTION_SHORTAGE')
    expect(directionLabel('PRODUCTION_SHORTAGE')).toBe('کسری تولید')
  })
})

describe('allowedResolutionKinds — جدول کامل سه جهت × پنج نوع (تصمیم ۳)', () => {
  it('STOCK_COUNT qty>0 («کسری»): فقط WASTAGE · PURCHASE_INVOICE_ERROR · RECIPE_INACCURATE', () => {
    const allowed = allowedResolutionKinds({ source: 'STOCK_COUNT', qty: 5 })
    expect([...allowed].sort()).toEqual(['PURCHASE_INVOICE_ERROR', 'RECIPE_INACCURATE', 'WASTAGE'].sort())
    for (const kind of ALL_KINDS) {
      const shouldAllow = kind === 'WASTAGE' || kind === 'PURCHASE_INVOICE_ERROR' || kind === 'RECIPE_INACCURATE'
      expect(allowed.includes(kind)).toBe(shouldAllow)
    }
  })

  it('STOCK_COUNT qty<0 («مازاد»): فقط UNRECORDED_PURCHASE · SUPPLIER_FREEBIE · PURCHASE_INVOICE_ERROR · RECIPE_INACCURATE', () => {
    const allowed = allowedResolutionKinds({ source: 'STOCK_COUNT', qty: -5 })
    expect([...allowed].sort()).toEqual(
      ['UNRECORDED_PURCHASE', 'SUPPLIER_FREEBIE', 'PURCHASE_INVOICE_ERROR', 'RECIPE_INACCURATE'].sort(),
    )
    expect(allowed.includes('WASTAGE')).toBe(false)
  })

  it('PRODUCTION_SHORTAGE: هر پنج نوع', () => {
    const allowed = allowedResolutionKinds({ source: 'PRODUCTION_SHORTAGE', qty: 5 })
    expect([...allowed].sort()).toEqual([...ALL_KINDS].sort())
    for (const kind of ALL_KINDS) {
      expect(allowed.includes(kind)).toBe(true)
    }
  })
})

describe('DiscrepancyResolutionKindNotAllowedError/resolutionKindNotAllowedMessage', () => {
  it('پیام جهت را نام می‌برد — «کسری»', () => {
    const message = resolutionKindNotAllowedMessage({ source: 'STOCK_COUNT', qty: 5 })
    expect(message).toContain('کسری')
    expect(message).not.toContain('مازاد')
  })

  it('پیام جهت را نام می‌برد — «مازاد»', () => {
    const message = resolutionKindNotAllowedMessage({ source: 'STOCK_COUNT', qty: -5 })
    expect(message).toContain('مازاد')
  })

  it('پیام جهت را نام می‌برد — «کسری تولید»', () => {
    const message = resolutionKindNotAllowedMessage({ source: 'PRODUCTION_SHORTAGE', qty: 5 })
    expect(message).toContain('کسری تولید')
  })

  it('کلاس خطا فیلدهای خام را نگه می‌دارد — پیام از resolutionKindNotAllowedMessage ساخته می‌شود، نه err.message', () => {
    const err = new DiscrepancyResolutionKindNotAllowedError('WASTAGE', 'STOCK_COUNT', -5)
    expect(err.kind).toBe('WASTAGE')
    expect(err.source).toBe('STOCK_COUNT')
    expect(err.qty).toBe(-5)
    expect(resolutionKindNotAllowedMessage({ source: err.source, qty: err.qty })).toContain('مازاد')
  })
})
