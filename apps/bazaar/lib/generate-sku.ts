// فاز ۴ بند ۳ (docs/bazaar/features/suppliers-and-settlement.md): SKU دیگر پیشوند سراسری
// «BZ-» ندارد — به‌ازای هر (organizationId, categoryId) شمارنده و پیشوند فارسی جداست
// (Category.skuPrefix)، صفرگذاری تا ۵ رقم. الگوی قفل هم‌زمانی از همین فایل (نسخهٔ فاز ۲)
// کپی شده — pg_advisory_xact_lock، چهارمین‌بار در این پروژه، «بیشینه + ۱» بدون قفل زیر بار
// هم‌زمان می‌شکند.
//
// ⚠️ برخلاف نسخهٔ قبلی، بیشینه دیگر با regexp از رشتهٔ sku پارس نمی‌شود — از ستون عددی
// Product.skuSeq خوانده می‌شود. دلیل: بعد از عبور از ۹۹۹۹۹، padStart(5,'0') روی ۱۰۰۰۰۰
// درست کار می‌کند ولی مرتب‌سازی متنی رشتهٔ SKU به‌هم می‌ریزد؛ ستون عددی این مشکل را ندارد.
//
// فاز ۲۷ کارت ۰۷ (Q6=الف+ب) 🔴 دو تغییر هم‌بسته، هر دو لازم‌اند یا هیچ‌کدام:
//   ۱) پیشوند دیگر مال خودِ `categoryId` نیست — `skuPrefix`/`numericCode` nullable شدند
//      (کارت ۰۱) و کالا از نزدیک‌ترین نیای **کددار** (`resolveCodingAncestor`) پیشوند
//      می‌گیرد، نه از دستهٔ خودش (که معمولاً برگ است، Q1=الف).
//   ۲) شمارندهٔ MAX("skuSeq") دیگر per-`categoryId` نیست، per-**زیردرخت نیای کددار**
//      است (`Category.path LIKE ancestorPath || '%'`) — چون بعد از (۱) دو برگ خواهر
//      همان پیشوند را به ارث می‌برند؛ دو شمارندهٔ مستقل که هر دو از ۱ شروع شوند دو بار
//      «تحریر-00001» می‌سازند و اینسرت دومی روی `@@unique([organizationId, sku])`
//      می‌شکند. به همین دلیل کلید قفل مشورتی هم روی id نیای کددار است، نه categoryId
//      خودِ کالا — دو کالای زیر دو برگ خواهر باید پشت **یک** قفل صف بکشند.
import type { Tx } from '@/lib/db'
import { resolveCodingAncestor } from '@/lib/products/resolve-coding-ancestor.server'

export interface GeneratedSku {
  sku: string
  skuSeq: number
}

/**
 * باید داخل یک $transaction صدا زده شود. قفل مشورتی را خودش می‌گیرد و تا پایان تراکنش
 * نگه می‌دارد، پس تولید چند SKU سر هم (مثل ۱۶۳ ردیف یک import از همان دسته) با یک قفل و
 * یک SELECT MAX انجام می‌شود، نه یکی به‌ازای هر ردیف.
 */
export async function generateSkuBatch(
  tx: Tx,
  organizationId: string,
  categoryId: string,
  count: number,
): Promise<GeneratedSku[]> {
  if (count === 0) return []

  // پیمایش نیاکان و یافتن نزدیک‌ترین کددار — قبل از قفل، چون خودِ مقدارِ پیشوند
  // (برخلاف شمارنده) هم‌زمانی‌حساس نیست؛ فقط برای تعیین *کلید قفل* لازم است.
  const { skuPrefix } = await resolveCodingAncestor(organizationId, categoryId)
  if (!skuPrefix.ok) throw new Error(skuPrefix.error)
  const ancestorCategoryId = skuPrefix.categoryId
  const ancestorPath = skuPrefix.path

  // کلید قفل per-(سازمان، نیای کددار) — نه per-دستهٔ خودِ کالا؛ دو برگ خواهر که
  // همان نیای کددار را به ارث می‌برند باید پشت یک قفل صف بکشند (بالا، بند ۲).
  await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${organizationId} || '-' || ${ancestorCategoryId} || '-sku'))`

  // بیشینهٔ شمارنده روی کل زیردرخت نیای کددار، نه فقط دستهٔ خودِ کالا — همان دلیل بالا.
  const rows = await tx.$queryRaw<{ max: number | null }[]>`
    SELECT MAX(p."skuSeq") AS max
    FROM "Product" p
    JOIN "Category" c ON c.id = p."categoryId"
    WHERE p."organizationId" = ${organizationId}
      AND c."organizationId" = ${organizationId}
      AND c.path LIKE ${ancestorPath + '%'}
  `
  let next = rows[0]?.max ?? 0

  const result: GeneratedSku[] = []
  for (let i = 0; i < count; i++) {
    next += 1
    result.push({ sku: `${skuPrefix.value}-${String(next).padStart(5, '0')}`, skuSeq: next })
  }
  return result
}

export async function generateSku(tx: Tx, organizationId: string, categoryId: string): Promise<GeneratedSku> {
  const [sku] = await generateSkuBatch(tx, organizationId, categoryId, 1)
  return sku
}
