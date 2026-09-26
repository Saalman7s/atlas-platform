// فاز ۲۴ گام ۱ / کارت ۲ — درخت حساب از لیست مسطح (ردیف‌های واقعی دیتابیس، با `id`).
// کپی از apps/bazaar/app/(protected)/categories/lib/tree.ts (buildCategoryTree +
// getDescendantIds) — همان محافظت از حلقهٔ داده و نگه‌داشتن گره‌های بی‌والد در خروجی.
//
// عوض شده نسبت به مبدأ: (۱) عمومی/generic روی هر شکلی از ردیف با `id`/`parentId`/`code`
// است، نه یک تایپ ثابت — چون هم کارت ۵ (صفحهٔ سرفصل‌ها) و هم فرم معین (تفصیلی شناور)
// به همین دو تابع نیاز دارند و هرکدام شکل ردیف متفاوتی از دیتابیس می‌آورند؛ کپی این
// تابع برای هرکدام دقیقاً همان تکرار DRY است که این مخزن رد کرده (بند «مهم» کارت ۲،
// حافظهٔ «ترجیح تمرکز عمومی» این نشست). (۲) مرتب‌سازی به‌جای `name.localeCompare(fa)`
// روی `code` است — درخت حساب باید با کد مرتب شود، نه با نام (ت۴: کد همیشه ارقام لاتین
// در دیتابیس، پس مرتب‌سازی رشته‌ای معمولی برای خواهر‌و‌برادرهای هم‌عرض کافی است).
//
// 🔴 این ماژول شناسهٔ `parentId`/`id` واقعی دیتابیس می‌خواهد، نه `parentCode` خام
// `DefaultAccountSeed` (که هنوز id ندارد — ت۶ بند ۴ کارت ۲). درخت پیش‌فرضِ
// `buildDefaultChart` را با همین تابع رندر نکن؛ برای تست پیوستگی همان آرایه، از
// `parentCode` مستقیم استفاده کن (نمونه در default-coding/default-coding.test.ts).

export interface AccountTreeInput {
  id: string
  parentId: string | null
  code: string
}

export type AccountTreeRow<T extends AccountTreeInput> = T & { depth: number }

/**
 * لیست مسطح را به ترتیب درختی (والد بلافاصله قبل از فرزندانش) با عمق هر گره مرتب
 * می‌کند — برای رندر جدول/کارت با تورفتگی بصری، بدون نیاز به ساختار تو در توی واقعی.
 */
export function buildAccountTree<T extends AccountTreeInput>(items: T[]): AccountTreeRow<T>[] {
  const byParent = new Map<string | null, T[]>()
  for (const item of items) {
    const key = item.parentId ?? null
    const bucket = byParent.get(key)
    if (bucket) bucket.push(item)
    else byParent.set(key, [item])
  }
  for (const bucket of byParent.values()) {
    bucket.sort((a, b) => a.code.localeCompare(b.code))
  }

  const result: AccountTreeRow<T>[] = []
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
export function getDescendantIds<T extends { id: string; parentId: string | null }>(
  items: T[],
  rootId: string,
): Set<string> {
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
