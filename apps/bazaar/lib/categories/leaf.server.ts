// فاز ۲۷ کارت ۰۶ — بررسی معتبر-همیشهٔ «برگ بودن» (Q1=الف) روی دیتابیس، برای مرز
// نوشتن (ثبت/ویرایش کالا، تغییر والد یک دسته). پسوند `.server` چون `db` می‌خواهد.
import { db } from '@/lib/db'

/**
 * آیا دستهٔ `categoryId` زیرگروه دارد؟ با شمارش «نسل راستین» روی پیشوند `path`
 * (همان ایدهٔ SURVEY.md §۶ بند ۵: `path LIKE ownPath‖'%'`؛ `id: { not }` خودِ گره را
 * از شمارش کنار می‌گذارد چون `path` خودش هم با پیشوند خودش match می‌کند).
 * دستهٔ یافت‌نشده = بدون زیرگروه (false)، نه throw — `assertLeafCategory` پایین
 * مسئول گزارش «یافت نشد» است، نه این تابع.
 */
export async function hasChildren(organizationId: string, categoryId: string): Promise<boolean> {
  const own = await db.category.findFirst({
    where: { id: categoryId, organizationId },
    select: { path: true },
  })
  if (!own) return false

  const count = await db.category.count({
    where: { organizationId, path: { startsWith: own.path }, id: { not: categoryId } },
  })
  return count > 0
}

/**
 * Q1=الف را تحمیل می‌کند: کالا فقط روی گروه برگ. پیام فارسی برمی‌گرداند (نه throw) —
 * دقیقاً شکلی که `lib/api-helpers.ts` (`jsonError(message)`) و `lib/units/catalog.ts`
 * (`validateQtyPrecision`) از قبل دارند: `null` = مجاز، رشته = پیام خطا.
 * `null` برای دستهٔ یافت‌نشده هم **نه** — فراخوان‌ها (کارت‌های ۱۰/۱۲) معمولاً پیش از
 * این تابع یک بررسی «دسته‌بندی یافت نشد» مستقل دارند؛ این‌جا سختگیرتر عمل می‌کند تا یک
 * فراخوان که آن بررسی را فراموش کرده باشد بی‌صدا «مجاز» نشنود.
 */
export async function assertLeafCategory(organizationId: string, categoryId: string): Promise<string | null> {
  const own = await db.category.findFirst({
    where: { id: categoryId, organizationId },
    select: { path: true },
  })
  if (!own) return 'دسته‌بندی یافت نشد'

  const count = await db.category.count({
    where: { organizationId, path: { startsWith: own.path }, id: { not: categoryId } },
  })
  if (count > 0) {
    return 'این گروه زیرگروه دارد؛ کالا فقط روی گروه‌های برگ (بدون زیرگروه) قابل ثبت است'
  }
  return null
}
