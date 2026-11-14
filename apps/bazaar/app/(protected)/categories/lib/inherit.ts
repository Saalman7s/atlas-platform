// Q2=الف: نزدیک‌ترین نیا با مقدار غیر-null برای فیلدهای ارثی دسته‌بندی.
// بدون کوئری — روی فهرست کامل دسته‌ها که از useCategoryList در حافظه است.
//
// path شکل `/idA/idB/.../idSelf/` دارد (کارت ۰۱). `parsePath` آن را به آرایهٔ
// idها می‌شکند (ریشه‌اول، خودِ گره آخر). برای جستجوی نزدیک‌ترین-اول، آخرین عضو
// (خودِ گره) حذف و آرایه معکوس می‌شود.
import { parsePath } from '@/lib/categories/path'
import type { CategoryRow } from '../types'

export type InheritableNumberField =
  | 'discountPercent'
  | 'taxRatePercent'
  | 'minStockQty'
  | 'pricingMarkupPercent'
  | 'pricingThreshold'
  | 'pricingStepBelow'
  | 'pricingStepAtOrAbove'

export interface AncestorValue {
  value: number
  /** نام گروهی که این مقدار را دارد — برای نمایش «ارثی از «لوازم‌التحریر»» */
  name: string
}

/**
 * نزدیک‌ترین نیا با مقدار غیر-null برای `field` را روی فهرست کامل دسته‌ها پیدا
 * می‌کند. خودِ گره از جستجو حذف می‌شود (فیلد مستقیمِ خودش که null است قرار است
 * از بالادست ارث برده شود).
 *
 * @returns `{ value, name }` اگر نیایی یافت شد، وگرنه `null`.
 */
export function findNearestAncestorValue(
  category: Pick<CategoryRow, 'path'>,
  field: InheritableNumberField,
  allCategories: CategoryRow[],
): AncestorValue | null {
  const pathIds = parsePath(category.path)
  // آخرین عضو خودِ گره است — حذف + معکوس = ترتیب نزدیک‌ترین-اول
  const ancestorIds = pathIds.slice(0, -1).reverse()

  if (ancestorIds.length === 0) return null

  const byId = new Map(allCategories.map((c) => [c.id, c]))

  for (const id of ancestorIds) {
    const ancestor = byId.get(id)
    if (!ancestor) continue
    const val = ancestor[field]
    if (val != null) {
      return { value: val, name: ancestor.name }
    }
  }
  return null
}

/**
 * متن placeholder برای یک فیلد عددی ارثی — نمایش «۲۰ — ارثی از «لوازم‌التحریر»»
 * اگر نیایی یافت شد، وگرنه متن عمومی `fallback`.
 */
export function inheritedPlaceholder(
  ancestor: AncestorValue | null,
  fallback: string,
  unit = '',
): string {
  if (!ancestor) return fallback
  const formatted = unit ? `${ancestor.value}${unit}` : String(ancestor.value)
  return `${formatted} — ارثی از «${ancestor.name}»`
}
