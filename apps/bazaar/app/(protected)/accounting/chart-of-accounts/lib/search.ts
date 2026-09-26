// فاز ۲۴ گام ۱ / کارت ۵ — جست‌وجوی نمای درختی: مسیر والدهای نتیجه باید باز بماند
// (بند «آنچه صفحه باید داشته باشد» کارت). این تابع خودِ فیلتر است، نه یک ابزار
// collapse/expand — رندر flat فقط ردیف‌های «مرتبط» (تطبیق‌خورده + والدهایشان) را نگه
// می‌دارد، پس چیزی برای «باز کردن» جدا لازم نیست.
export interface HasParentAndId {
  id: string
  parentId: string | null
}

/** شناسهٔ همهٔ والدهای یک گره تا ریشه — برای نگه‌داشتن مسیر یک نتیجهٔ جست‌وجو در نما */
export function getAncestorIds<T extends HasParentAndId>(items: T[], nodeId: string): Set<string> {
  const byId = new Map(items.map((item) => [item.id, item]))
  const result = new Set<string>()
  let cursor = byId.get(nodeId)?.parentId ?? null
  while (cursor) {
    if (result.has(cursor)) break // محافظت در برابر حلقهٔ ناخواسته در داده
    result.add(cursor)
    cursor = byId.get(cursor)?.parentId ?? null
  }
  return result
}

/**
 * زیرمجموعهٔ قابل‌نمایش هنگام جست‌وجو: خودِ نتیجه‌ها + همهٔ والدهایشان (بدون بستر،
 * نتیجه بی‌معناست). ورودی خالی یعنی «هیچ فیلتری نیست» → همه نمایش داده می‌شوند.
 */
export function visibleIdsForSearch<T extends HasParentAndId>(items: T[], matchIds: string[]): Set<string> | null {
  if (matchIds.length === 0) return null
  const visible = new Set<string>(matchIds)
  for (const id of matchIds) {
    for (const ancestorId of getAncestorIds(items, id)) visible.add(ancestorId)
  }
  return visible
}
