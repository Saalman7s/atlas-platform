import { describe, expect, it } from 'vitest'
import { findNearestAncestorValue, inheritedPlaceholder } from './inherit'
import type { CategoryRow } from '../types'

// helper: ردیف سادهٔ تست
function row(
  id: string,
  parentId: string | null,
  path: string,
  overrides: Partial<CategoryRow> = {},
): CategoryRow {
  return {
    id,
    organizationId: 'org1',
    name: id,
    slug: id,
    parentId,
    path,
    depth: 0,
    isActive: true,
    skuPrefix: null,
    numericCode: null,
    discountPercent: null,
    taxRatePercent: null,
    isTaxExempt: null,
    minStockQty: null,
    salesAccountId: null,
    cogsAccountId: null,
    inventoryAccountId: null,
    vatAccountId: null,
    pricingMarkupPercent: null,
    pricingThreshold: null,
    pricingStepBelow: null,
    pricingStepAtOrAbove: null,
    isProducible: false,
    description: null,
    createdAt: '2024-01-01T00:00:00.000Z',
    updatedAt: '2024-01-01T00:00:00.000Z',
    ...overrides,
  }
}

// ─── findNearestAncestorValue ────────────────────────────────────────────────
//
// درخت تست:
//   root (/root/)                       discountPercent=20
//     └── parent (/root/parent/)         discountPercent=null
//           └── self (/root/parent/self/) discountPercent=null ← زیر تست

const rootCat = row('root', null, '/root/', { discountPercent: 20, name: 'لوازم‌التحریر' })
const parentCat = row('parent', 'root', '/root/parent/', { discountPercent: null })
const selfCat = row('self', 'parent', '/root/parent/self/', { discountPercent: null })

const allCategories: CategoryRow[] = [rootCat, parentCat, selfCat]

describe('findNearestAncestorValue — جستجوی نزدیک‌ترین نیا با مقدار', () => {
  it('وقتی پدر مقدار ندارد و پدربزرگ دارد، پدربزرگ برمی‌گردد', () => {
    const result = findNearestAncestorValue(selfCat, 'discountPercent', allCategories)
    expect(result).toEqual({ value: 20, name: 'لوازم‌التحریر' })
  })

  it('نزدیک‌ترین-اول: پدر با مقدار ۱۵ قبل از پدربزرگ با ۲۰ می‌آید', () => {
    const parentWithValue = row('parent', 'root', '/root/parent/', {
      discountPercent: 15,
      name: 'نوشت‌افزار',
    })
    const result = findNearestAncestorValue(selfCat, 'discountPercent', [
      rootCat,
      parentWithValue,
      selfCat,
    ])
    expect(result).toEqual({ value: 15, name: 'نوشت‌افزار' })
  })

  it('وقتی هیچ نیایی مقدار ندارد → null', () => {
    const result = findNearestAncestorValue(selfCat, 'discountPercent', [
      row('root', null, '/root/'),
      row('parent', 'root', '/root/parent/'),
      selfCat,
    ])
    expect(result).toBeNull()
  })

  it('گروه ریشه (بدون نیا) → null', () => {
    const result = findNearestAncestorValue(rootCat, 'discountPercent', allCategories)
    expect(result).toBeNull()
  })

  it('خودِ گره از جستجو حذف می‌شود — مقدار روی خودش دیده نمی‌شود', () => {
    // selfCat.discountPercent = 5 — اما ما می‌خواهیم ارثی از نیا را پیدا کنیم، نه خودش
    const selfWithValue = row('self', 'parent', '/root/parent/self/', {
      discountPercent: 5,
      name: 'self',
    })
    const result = findNearestAncestorValue(selfWithValue, 'discountPercent', [
      rootCat,
      parentCat,
      selfWithValue,
    ])
    // پدر null، پدربزرگ ۲۰ → باید ۲۰ برگردد، نه ۵
    expect(result).toEqual({ value: 20, name: 'لوازم‌التحریر' })
  })

  it('نیایی که در allCategories نیست → رد می‌شود، به سراغ بعدی می‌رود', () => {
    // path به id غیرموجود اشاره می‌کند
    const withOrphanPath = row('self', 'parent', '/root/missing/parent/self/', {
      discountPercent: null,
    })
    // فقط root در فهرست است؛ missing و parent وجود ندارند
    const result = findNearestAncestorValue(withOrphanPath, 'discountPercent', [rootCat])
    expect(result).toEqual({ value: 20, name: 'لوازم‌التحریر' })
  })

  it('فیلد minStockQty هم همان قاعده را دارد', () => {
    const grandparent = row('gp', null, '/gp/', { minStockQty: 10, name: 'انبار' })
    const parent2 = row('par2', 'gp', '/gp/par2/', { minStockQty: null })
    const child = row('ch', 'par2', '/gp/par2/ch/', { minStockQty: null })
    const result = findNearestAncestorValue(child, 'minStockQty', [grandparent, parent2, child])
    expect(result).toEqual({ value: 10, name: 'انبار' })
  })

  it('تله: مقدار صفر (۰) هم مقدار است، null نیست — باید برگردد', () => {
    const parentWithZero = row('parent', 'root', '/root/parent/', {
      discountPercent: 0,
      name: 'بدون تخفیف',
    })
    const result = findNearestAncestorValue(selfCat, 'discountPercent', [
      rootCat,
      parentWithZero,
      selfCat,
    ])
    // ۰ صریح باید برگردد، نه null
    expect(result).toEqual({ value: 0, name: 'بدون تخفیف' })
  })
})

// ─── inheritedPlaceholder ────────────────────────────────────────────────────

describe('inheritedPlaceholder — متن placeholder', () => {
  it('وقتی نیا پیدا شد متن «ارثی از» می‌سازد', () => {
    const result = inheritedPlaceholder({ value: 20, name: 'لوازم‌التحریر' }, 'خالی = از بالادست', '٪')
    expect(result).toBe('20٪ — ارثی از «لوازم‌التحریر»')
  })

  it('وقتی نیا پیدا نشد (null) متن fallback برمی‌گردد', () => {
    const result = inheritedPlaceholder(null, 'خالی = از تنظیمات سازمان')
    expect(result).toBe('خالی = از تنظیمات سازمان')
  })

  it('بدون unit — مقدار خام', () => {
    const result = inheritedPlaceholder({ value: 5, name: 'گروه الف' }, 'fallback')
    expect(result).toBe('5 — ارثی از «گروه الف»')
  })
})

// ─── قرارداد submit دیالوگ انتقال (پیش‌بینی رفتار پس از fix) ─────────────
//  productCount واقعی از API — submit نباید بدون target فعال باشد وقتی > 0

describe('submit-disabled predicate — منطق دکمهٔ تأیید در دیالوگ انتقال', () => {
  function isSubmitDisabled(params: {
    isPending: boolean
    isLoadingCounts: boolean
    productCount: number | null // null = هنوز بارگذاری نشده
    targetId: string
  }): boolean {
    const { isPending, isLoadingCounts, productCount, targetId } = params
    if (isPending) return true
    if (isLoadingCounts || productCount === null) return true
    if (productCount > 0 && !targetId) return true
    return false
  }

  it('productCount=null (در حال بارگذاری) → disabled', () => {
    expect(isSubmitDisabled({ isPending: false, isLoadingCounts: false, productCount: null, targetId: '' })).toBe(true)
  })

  it('isLoadingCounts=true → disabled', () => {
    expect(isSubmitDisabled({ isPending: false, isLoadingCounts: true, productCount: null, targetId: '' })).toBe(true)
  })

  it('productCount=5, بدون target → disabled', () => {
    expect(isSubmitDisabled({ isPending: false, isLoadingCounts: false, productCount: 5, targetId: '' })).toBe(true)
  })

  it('productCount=5, با target → enabled', () => {
    expect(isSubmitDisabled({ isPending: false, isLoadingCounts: false, productCount: 5, targetId: 'cat-123' })).toBe(false)
  })

  it('productCount=0, بدون target → enabled (گروه خالی نیاز به target ندارد)', () => {
    expect(isSubmitDisabled({ isPending: false, isLoadingCounts: false, productCount: 0, targetId: '' })).toBe(false)
  })

  it('isPending=true → disabled همیشه', () => {
    expect(isSubmitDisabled({ isPending: true, isLoadingCounts: false, productCount: 0, targetId: 'x' })).toBe(true)
  })
})
