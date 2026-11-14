// کارت ۱۶ — سرجمع گزارش بر پایهٔ path ماتریالیزه (Q16=الف, Q2=الف).
//
// هر قلم فاکتور یک path دارد (`/rootId/subId/.../leafId/`). گزارش هر گره را به‌صورت:
//   • `directTotal`: فقط قلم‌هایی که مستقیماً به همین گره تعلق دارند (path == node.path)
//   • `subtreeTotal`: جمع تمام قلم‌های زیرشاخه شامل خودِ گره (path.startsWith(node.path))
// نمایش می‌دهد.
//
// 🔴 `compute-gross-profit.ts` دست‌نخورده می‌ماند — این فایل فقط گروه‌بندی کلید را
// تغییر می‌دهد، نه محاسبهٔ per-product که آن‌جا تعریف شده است.

import { parsePath } from '@/lib/categories/path'

export interface CategoryRollupInput {
  /** path ماتریالیزهٔ دستهٔ کالا (`/rootId/subId/leafId/`) */
  categoryPath: string
  categoryName: string
  /** مبلغ هر قلم (lineTotal) */
  amount: number
}

/** یک گره در درخت سرجمع — شامل اطلاعات مستقیم و زیرشاخه */
export interface CategoryTreeNode {
  /** id آخرین بخش path (خودِ گره) */
  categoryId: string
  categoryName: string
  /** مسیر ماتریالیزهٔ این گره */
  path: string
  /** جمع فروش مستقیم — فقط قلم‌هایی که دقیقاً به این دسته تعلق دارند */
  directTotal: number
  /** جمع فروش زیرشاخه — همهٔ قلم‌هایی که path آن‌ها با path این گره شروع می‌شود */
  subtreeTotal: number
  /** عمق در درخت — ریشه = ۰ */
  depth: number
  /** فرزندان مستقیم (در ترتیب نزولی subtreeTotal) */
  children: CategoryTreeNode[]
}

/**
 * آرایهٔ مسطح قلم‌ها را به درخت سرجمع تبدیل می‌کند.
 *
 * الگوریتم:
 *   ۱. برای هر قلم، هر گرهٔ نیا در path آن را پیدا یا بساز.
 *   ۲. مقدار قلم را به directTotal و subtreeTotal همهٔ نیاکان (شامل خود) اضافه کن.
 *   ۳. فقط گره‌هایی که در داده ظاهر شده‌اند وارد خروجی می‌شوند (نه همهٔ درخت دسته‌بندی‌ها).
 *   ۴. درخت را بر اساس ریشه‌ها (depth=0) بساز.
 */
export function buildCategoryRollup(items: CategoryRollupInput[]): CategoryTreeNode[] {
  // نقشهٔ path → { name, directTotal, subtreeTotal }
  const nodeMap = new Map<string, { name: string; directTotal: number; subtreeTotal: number }>()

  for (const item of items) {
    const pathIds = parsePath(item.categoryPath)
    if (pathIds.length === 0) continue // path نامعتبر → رد کن

    // برای خودِ گره: هم directTotal هم subtreeTotal
    const ownNode = nodeMap.get(item.categoryPath)
    if (ownNode) {
      ownNode.directTotal += item.amount
      ownNode.subtreeTotal += item.amount
    } else {
      nodeMap.set(item.categoryPath, {
        name: item.categoryName,
        directTotal: item.amount,
        subtreeTotal: item.amount,
      })
    }

    // برای همهٔ نیاکان (همهٔ prefix‌های path): فقط subtreeTotal
    for (let i = 1; i < pathIds.length; i++) {
      const ancestorPath = '/' + pathIds.slice(0, i).join('/') + '/'
      const ancestorNode = nodeMap.get(ancestorPath)
      if (ancestorNode) {
        ancestorNode.subtreeTotal += item.amount
      } else {
        // نیا نامی ندارد (قلمی مستقیم از آن نبوده) — نام را خالی می‌گذاریم
        // (در درخت نمایش داده می‌شود اگر زیرشاخه‌ای داشته باشد)
        nodeMap.set(ancestorPath, { name: '', directTotal: 0, subtreeTotal: item.amount })
      }
    }
  }

  // ساخت درخت از nodeMap
  function buildNode(path: string, depth: number): CategoryTreeNode | null {
    const data = nodeMap.get(path)
    if (!data) return null
    const pathIds = parsePath(path)
    const categoryId = pathIds[pathIds.length - 1] ?? ''

    // پیدا کردن فرزندان مستقیم: nodeهایی که path آن‌ها یک سطح پایین‌تر از این path است
    const children: CategoryTreeNode[] = []
    for (const [childPath] of nodeMap) {
      if (childPath === path) continue
      if (!childPath.startsWith(path)) continue
      const childIds = parsePath(childPath)
      if (childIds.length !== pathIds.length + 1) continue // فقط فرزند مستقیم
      const child = buildNode(childPath, depth + 1)
      if (child) children.push(child)
    }
    children.sort((a, b) => b.subtreeTotal - a.subtreeTotal)

    return {
      categoryId,
      categoryName: data.name,
      path,
      directTotal: data.directTotal,
      subtreeTotal: data.subtreeTotal,
      depth,
      children,
    }
  }

  // ریشه‌ها: nodeهایی که depth ماتریالیزهٔ آن‌ها = ۱ (مستقیم زیر ریشهٔ مجازی `/`)
  const roots: CategoryTreeNode[] = []
  for (const [path] of nodeMap) {
    const ids = parsePath(path)
    if (ids.length === 1) {
      const node = buildNode(path, 0)
      if (node) roots.push(node)
    }
  }
  roots.sort((a, b) => b.subtreeTotal - a.subtreeTotal)

  return roots
}

/** فهرست مسطح به ترتیب درختی (برای جدول قابل‌انبساط) */
export function flattenCategoryTree(nodes: CategoryTreeNode[]): CategoryTreeNode[] {
  const result: CategoryTreeNode[] = []
  for (const node of nodes) {
    result.push(node)
    result.push(...flattenCategoryTree(node.children))
  }
  return result
}
