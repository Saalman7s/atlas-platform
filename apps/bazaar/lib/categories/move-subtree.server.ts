// فاز ۲۷ کارت ۰۶ — جابه‌جایی یک زیردرخت دسته‌بندی.
//
// 🔴 تنها raw SQL این فاز («../PACK.md» §۴، SURVEY.md §۶ بند ۴): بازنویسی پیشوند
// `path` (و `depth`) برای خودِ گره و کل زیردرخت در یک `UPDATE`، چون Prisma هیچ
// معادل native برای «جایگزین‌کردن پیشوند روی هر ردیفی که با الگو جور است» ندارد.
// فرمول دقیقاً از SURVEY.md §۶ بند ۴ کپی شده، نه بازاستخراج‌شده.
import { db, type Tx } from '@/lib/db'
import { buildChildPath, depthOf, wouldCreateCycle } from './path'

/**
 * دستهٔ `categoryId` را زیرِ `newParentId` می‌برد (`null` = ریشه می‌شود).
 * موفق ⟹ `null`؛ ناموفق ⟹ پیام فارسی (همان قرارداد `assertLeafCategory`/
 * `lib/units/catalog.ts`: `string | null`، نه throw) — کارت‌های ۱۰/۱۱ مستقیم آن را
 * به `jsonError` می‌دهند.
 *
 * همهٔ خوانش‌ها و نوشتن‌ها داخل یک `$transaction` — هیچ نوشتنی پیش از رد شدنِ همهٔ
 * بررسی‌ها (حلقه، وجود والد) اتفاق نمی‌افتد، پس رد شدن هیچ‌وقت نیازی به rollback ندارد.
 */
export async function moveSubtree(
  organizationId: string,
  categoryId: string,
  newParentId: string | null,
): Promise<string | null> {
  return db.$transaction(async (tx: Tx) => {
    const node = await tx.category.findFirst({
      where: { id: categoryId, organizationId },
      select: { path: true },
    })
    if (!node) return 'دسته‌بندی یافت نشد'

    if (newParentId === categoryId) {
      return 'یک گروه نمی‌تواند والد خودش باشد'
    }

    let newParentPath = '/'
    let newDepth = 0
    if (newParentId) {
      const newParent = await tx.category.findFirst({
        where: { id: newParentId, organizationId },
        select: { path: true, depth: true },
      })
      if (!newParent) return 'دستهٔ والد یافت نشد'

      if (wouldCreateCycle(node.path, newParent.path)) {
        return 'این جابه‌جایی باعث ایجاد حلقه در درخت دسته‌بندی می‌شود'
      }
      newParentPath = newParent.path
      newDepth = newParent.depth + 1
    }

    const oldPath = node.path
    const newPath = buildChildPath(newParentPath, categoryId)
    const depthDelta = newDepth - depthOf(oldPath)

    await tx.category.update({
      where: { id: categoryId },
      data: { parentId: newParentId },
    })

    // SURVEY.md §۶ بند ۴: جایگزینیِ پیشوند `oldPath` با `newPath` روی خودِ گره و کل
    // زیردرخت، به‌همراه جبران `depth` با همان Δ — یک UPDATE، نه بازسازیِ کامل.
    //
    // کست صریح `::text`/`::int` لازم است: Postgres نوع پارامترهای `$1`/`$2` را از
    // روی literal تعیین می‌کند، نه از ستون مقصد؛ بدون کست، `substring(... FROM $2)`
    // با نوع «unknown» resolve نمی‌شود و `path`/`depth` را NULL می‌کند (۲۳۵۰۲ —
    // بازتولید شده در تست DB-backed کارت ۱۰ پیش از این اصلاح).
    await tx.$executeRaw`
      UPDATE "Category"
      SET "path" = ${newPath}::text || substring("path" from ${oldPath.length + 1}::int),
          "depth" = "depth" + ${depthDelta}::int
      WHERE "organizationId" = ${organizationId}::text AND "path" LIKE ${`${oldPath}%`}::text
    `

    return null
  })
}
