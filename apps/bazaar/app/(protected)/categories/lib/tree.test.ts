import { describe, expect, it } from 'vitest'
import { buildCategoryTree, getDescendantIds } from './tree'
import type { CategoryRow } from '../types'

// helper: ردیف سادهٔ تست — فقط فیلدهای لازم برای درخت
function row(id: string, parentId: string | null, name = id): CategoryRow {
  return {
    id,
    organizationId: 'org1',
    name,
    slug: id,
    parentId,
    path: '',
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
  }
}

// ─── buildCategoryTree ──────────────────────────────────────────────────────

describe('buildCategoryTree — مرتب‌سازی درختی', () => {
  it('لیست تخت را به ترتیب والد-فرزند مرتب می‌کند', () => {
    const items = [row('c', 'a'), row('a', null), row('b', null)]
    const tree = buildCategoryTree(items)
    // a و b هر دو root هستند؛ c زیر a می‌آید
    const ids = tree.map((r) => r.id)
    expect(ids.indexOf('a')).toBeLessThan(ids.indexOf('c'))
  })

  it('depth را درست محاسبه می‌کند', () => {
    const items = [row('root', null), row('child', 'root'), row('grandchild', 'child')]
    const tree = buildCategoryTree(items)
    const byId = Object.fromEntries(tree.map((r) => [r.id, r]))
    expect(byId['root']!.depth).toBe(0)
    expect(byId['child']!.depth).toBe(1)
    expect(byId['grandchild']!.depth).toBe(2)
  })

  it('یتیم (والد وجود ندارد) را با depth=0 نمایش می‌دهد', () => {
    const items = [row('orphan', 'missing-parent')]
    const tree = buildCategoryTree(items)
    expect(tree).toHaveLength(1)
    expect(tree[0]!.depth).toBe(0)
  })

  it('در برابر حلقه در داده محافظت می‌کند — crash نمی‌کند', () => {
    // a→b, b→a (حلقه)
    const items = [row('a', 'b'), row('b', 'a')]
    expect(() => buildCategoryTree(items)).not.toThrow()
    const tree = buildCategoryTree(items)
    expect(tree.length).toBeGreaterThan(0)
  })

  it('لیست خالی → آرایهٔ خالی', () => {
    expect(buildCategoryTree([])).toEqual([])
  })
})

// ─── getDescendantIds ───────────────────────────────────────────────────────

describe('getDescendantIds — حذف از picker والد', () => {
  //   root
  //   ├── a
  //   │   └── a1
  //   └── b
  const items = [
    row('root', null),
    row('a', 'root'),
    row('a1', 'a'),
    row('b', 'root'),
  ]

  it('شناسهٔ خودِ گره را شامل می‌شود', () => {
    const ids = getDescendantIds(items, 'root')
    expect(ids.has('root')).toBe(true)
  })

  it('همهٔ نسل‌ها را شامل می‌شود', () => {
    const ids = getDescendantIds(items, 'root')
    expect(ids.has('a')).toBe(true)
    expect(ids.has('a1')).toBe(true)
    expect(ids.has('b')).toBe(true)
  })

  it('فقط نسل‌های یک زیردرخت را برمی‌گرداند', () => {
    const ids = getDescendantIds(items, 'a')
    expect(ids.has('a')).toBe(true)
    expect(ids.has('a1')).toBe(true)
    // b و root نسل a نیستند
    expect(ids.has('b')).toBe(false)
    expect(ids.has('root')).toBe(false)
  })

  it('برگ — فقط خودش', () => {
    const ids = getDescendantIds(items, 'b')
    expect(ids).toEqual(new Set(['b']))
  })

  it('depth سرور استفاده نمی‌شود — محاسبه سمت کلاینت (تضمین عدم استفاده از depth سرور)', () => {
    // ردیف‌هایی با depth=0 اشتباه (سرور depth قدیمی)
    const withWrongDepth = items.map((r) => ({ ...r, depth: 999 }))
    const ids = getDescendantIds(withWrongDepth, 'a')
    // همچنان درست عمل می‌کند چون از parentId استفاده می‌کند نه depth
    expect(ids.has('a1')).toBe(true)
  })
})
