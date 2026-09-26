import { describe, expect, it } from 'vitest'

import { buildAccountTree, getDescendantIds } from './tree'

interface Row {
  id: string
  parentId: string | null
  code: string
}

describe('buildAccountTree', () => {
  it('گره‌ها را با کد مرتب و با عمق درست برمی‌گرداند', () => {
    const rows: Row[] = [
      { id: 'kol-12', parentId: 'group-1', code: '12' },
      { id: 'group-1', parentId: null, code: '1' },
      { id: 'kol-11', parentId: 'group-1', code: '11' },
      { id: 'moin-1101', parentId: 'kol-11', code: '1101' },
    ]
    const tree = buildAccountTree(rows)
    expect(tree.map((r) => r.id)).toEqual(['group-1', 'kol-11', 'moin-1101', 'kol-12'])
    expect(tree.find((r) => r.id === 'moin-1101')?.depth).toBe(2)
    expect(tree.find((r) => r.id === 'group-1')?.depth).toBe(0)
  })

  it('گره‌های بی‌والد (والد حذف‌شده/سازمان دیگر) هم در خروجی می‌مانند', () => {
    const rows: Row[] = [{ id: 'orphan', parentId: 'missing-parent', code: '9999' }]
    const tree = buildAccountTree(rows)
    expect(tree.map((r) => r.id)).toEqual(['orphan'])
    expect(tree[0].depth).toBe(0)
  })

  it('روی دادهٔ حلقه‌دار حلقه نمی‌زند (بند ه تست پذیرش)', () => {
    const rows: Row[] = [
      { id: 'a', parentId: 'b', code: '1' },
      { id: 'b', parentId: 'a', code: '2' },
    ]
    expect(() => buildAccountTree(rows)).not.toThrow()
    const tree = buildAccountTree(rows)
    // هر دو گره باید دقیقاً یک‌بار ظاهر شوند، نه در یک حلقهٔ بی‌پایان گم شوند
    expect(tree).toHaveLength(2)
    expect(new Set(tree.map((r) => r.id))).toEqual(new Set(['a', 'b']))
  })
})

describe('getDescendantIds', () => {
  it('خودِ ریشه + همهٔ فرزندان در هر عمقی را برمی‌گرداند', () => {
    const rows: Row[] = [
      { id: 'group-1', parentId: null, code: '1' },
      { id: 'kol-11', parentId: 'group-1', code: '11' },
      { id: 'moin-1101', parentId: 'kol-11', code: '1101' },
      { id: 'kol-12', parentId: 'group-1', code: '12' },
      { id: 'unrelated', parentId: null, code: '2' },
    ]
    const descendants = getDescendantIds(rows, 'group-1')
    expect(descendants).toEqual(new Set(['group-1', 'kol-11', 'moin-1101', 'kol-12']))
    expect(descendants.has('unrelated')).toBe(false)
  })
})
