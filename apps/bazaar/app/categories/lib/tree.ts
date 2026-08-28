import type { CategoryRow, CategoryTreeRow } from '../types'

/**
 * لیست مسطح را به ترتیب درختی (والد بلافاصله قبل از فرزندانش) با عمق هر گره مرتب می‌کند.
 * برای رندر جدول/کارت با تورفتگی بصری، بدون نیاز به ساختار تو در توی واقعی.
 */
export function buildCategoryTree(items: CategoryRow[]): CategoryTreeRow[] {
  const byParent = new Map<string | null, CategoryRow[]>()
  for (const item of items) {
    const key = item.parentId ?? null
    const bucket = byParent.get(key)
    if (bucket) bucket.push(item)
    else byParent.set(key, [item])
  }
  for (const bucket of byParent.values()) {
    bucket.sort((a, b) => a.name.localeCompare(b.name, 'fa'))
  }

  const result: CategoryTreeRow[] = []
  const visited = new Set<string>()

  function visit(parentId: string | null, depth: number) {
    for (const item of byParent.get(parentId) ?? []) {
      if (visited.has(item.id)) continue // محافظت در برابر حلقهٔ ناخواسته در داده
      visited.add(item.id)
      result.push({ ...item, depth })
      visit(item.id, depth + 1)
    }
  }

  visit(null, 0)

  // آیتم‌هایی که والدشان در همین لیست نیست (والد حذف‌شده/سازمان دیگر) هم باید دیده شوند
  for (const item of items) {
    if (!visited.has(item.id)) {
      visited.add(item.id)
      result.push({ ...item, depth: 0 })
    }
  }

  return result
}

/** شناسهٔ خود گره + همهٔ فرزندانش در هر عمقی — برای حذف از گزینه‌های «والد» در فرم ویرایش */
export function getDescendantIds(items: CategoryRow[], rootId: string): Set<string> {
  const childrenOf = new Map<string, string[]>()
  for (const item of items) {
    if (!item.parentId) continue
    const bucket = childrenOf.get(item.parentId)
    if (bucket) bucket.push(item.id)
    else childrenOf.set(item.parentId, [item.id])
  }

  const result = new Set<string>([rootId])
  const queue = [...(childrenOf.get(rootId) ?? [])]
  while (queue.length > 0) {
    const id = queue.pop()!
    if (result.has(id)) continue
    result.add(id)
    queue.push(...(childrenOf.get(id) ?? []))
  }
  return result
}
