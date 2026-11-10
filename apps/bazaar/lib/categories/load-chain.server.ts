// فاز ۲۷ کارت ۰۶ — زنجیرهٔ نیاکان یک دسته، برای ادغام تنظیمات ارثی
// (`resolveSellPricingSettings` و resolverهای `resolveInherited*` در
// `lib/pricing/pricing-settings.ts`). پسوند `.server` دقیقاً همان دلیل
// `resolve-pricing.server.ts` را دارد: این فایل `db` وارد می‌کند و نباید به باندل
// کلاینت برسد.
//
// ⚠️ دو رفت‌وبرگشت، نه یک: اول `path` خودِ گره («امروز» این‌جا یک کوئری بود که هر
// صدازننده‌ای مثل `resolvePricingForCategory` از قبل داشت)، بعد یک `findMany` برای
// همهٔ idهای آن مسیر با هم — یک رفت‌وبرگشت *اضافه* نسبت به امروز، نه بیشتر، چون
// صدازننده‌های حساس (مثل `resolvePricingForCategory`) این فراخوان را موازیِ کوئری
// سازمان اجرا می‌کنند؛ مسیر بحرانی شبکه همچنان دو رفت‌وبرگشت است، نه سه.
import { db } from '@/lib/db'
import type { InheritableCategoryColumns } from '@/lib/pricing/pricing-settings'
import type { PricingColumns } from '@/lib/pricing/pricing-settings'
import { parsePath } from './path'

/** یک حلقهٔ زنجیره — همهٔ ستون‌های ارثی (قیمت + تخفیف/مالیات/حساب/حداقل‌موجودی) یک‌جا. */
export type CategoryChainRow = PricingColumns & InheritableCategoryColumns & { id: string }

/** یک‌جا تعریف شده تا select زنجیره و select‌های دیگر این فایل‌ها از هم درنروند. */
export const CATEGORY_CHAIN_SELECT = {
  id: true,
  pricingMarkupPercent: true,
  pricingThreshold: true,
  pricingStepBelow: true,
  pricingStepAtOrAbove: true,
  discountPercent: true,
  taxRatePercent: true,
  isTaxExempt: true,
  minStockQty: true,
  isProducible: true,
  salesAccountId: true,
  cogsAccountId: true,
  inventoryAccountId: true,
  vatAccountId: true,
} as const

/**
 * زنجیرهٔ نیاکان یک دسته (خودش + همهٔ نیاکان تا ریشه)، **نزدیک‌ترین-اول** — یعنی
 * خودِ دسته همیشه عضو نخست است، ریشه آخرین. دسته‌ای که یافت نشود (سازمان غلط یا id
 * نامعتبر) آرایهٔ خالی می‌دهد، نه throw — فراخوان‌ها (مثل `resolvePricingForCategory`
 * با `categoryId` اختیاری) از قبل با «بدون دسته» کنار می‌آیند.
 */
export async function loadAncestorChain(
  organizationId: string,
  categoryId: string,
): Promise<CategoryChainRow[]> {
  const leaf = await db.category.findFirst({
    where: { id: categoryId, organizationId },
    select: { path: true },
  })
  if (!leaf) return []

  const ids = parsePath(leaf.path) // نیاکان-اول/خود-آخر (parsePath همیشه این ترتیب را می‌دهد)
  if (ids.length === 0) return []

  const rows = await db.category.findMany({
    where: { id: { in: ids }, organizationId },
    select: CATEGORY_CHAIN_SELECT,
  })
  const byId = new Map(rows.map((row) => [row.id, row]))

  const chain: CategoryChainRow[] = []
  for (let i = ids.length - 1; i >= 0; i--) {
    const row = byId.get(ids[i]!)
    if (row) chain.push(row)
  }
  return chain
}
