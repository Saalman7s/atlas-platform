// فاز ۴ بند ۳ (docs/bazaar/features/suppliers-and-settlement.md): SKU دیگر پیشوند سراسری
// «BZ-» ندارد — به‌ازای هر (organizationId, categoryId) شمارنده و پیشوند فارسی جداست
// (Category.skuPrefix)، صفرگذاری تا ۵ رقم. الگوی قفل هم‌زمانی از همین فایل (نسخهٔ فاز ۲)
// کپی شده — pg_advisory_xact_lock، چهارمین‌بار در این پروژه، «بیشینه + ۱» بدون قفل زیر بار
// هم‌زمان می‌شکند.
//
// ⚠️ برخلاف نسخهٔ قبلی، بیشینه دیگر با regexp از رشتهٔ sku پارس نمی‌شود — از ستون عددی
// Product.skuSeq خوانده می‌شود. دلیل: بعد از عبور از ۹۹۹۹۹، padStart(5,'0') روی ۱۰۰۰۰۰
// درست کار می‌کند ولی مرتب‌سازی متنی رشتهٔ SKU به‌هم می‌ریزد؛ ستون عددی این مشکل را ندارد.
import type { Prisma } from '@prisma/bazaar-client'

type Tx = Prisma.TransactionClient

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

  // کلید قفل per-(سازمان، دسته) — دو دستهٔ مختلف همان سازمان پشت سر هم قفل نمی‌شوند
  await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${organizationId} || '-' || ${categoryId} || '-sku'))`

  const category = await tx.category.findUniqueOrThrow({
    where: { id: categoryId },
    select: { skuPrefix: true },
  })

  const rows = await tx.$queryRaw<{ max: number | null }[]>`
    SELECT MAX("skuSeq") AS max
    FROM "Product"
    WHERE "organizationId" = ${organizationId} AND "categoryId" = ${categoryId}
  `
  let next = rows[0]?.max ?? 0

  const result: GeneratedSku[] = []
  for (let i = 0; i < count; i++) {
    next += 1
    result.push({ sku: `${category.skuPrefix}-${String(next).padStart(5, '0')}`, skuSeq: next })
  }
  return result
}

export async function generateSku(tx: Tx, organizationId: string, categoryId: string): Promise<GeneratedSku> {
  const [sku] = await generateSkuBatch(tx, organizationId, categoryId, 1)
  return sku
}
