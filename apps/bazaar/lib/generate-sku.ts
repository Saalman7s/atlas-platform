// Source: apps/bazaar/app/api/invoices/route.ts (الگوی pg_advisory_xact_lock تثبیت‌شده
// برای شماره‌گذاری هم‌زمان — پیوست ۱-۳ در docs/bazaar/PHASE2.md صراحتاً همین را می‌خواهد،
// نه راه‌حل تازه). «بیشینهٔ فعلی + ۱» بدون قفل زیر بار هم‌زمان می‌شکند.
import type { Prisma } from '@prisma/bazaar-client'

type Tx = Prisma.TransactionClient

/**
 * باید داخل یک $transaction صدا زده شود. قفل مشورتی را خودش می‌گیرد و تا پایان تراکنش
 * نگه می‌دارد، پس تولید چند Sم (مثل ت سر هم (مثل ۱۶۳ ردیف یک import) با یک قفل و یک
 * SELECT MAX انجام می‌شود، نه یکی به‌ازای هر ردیف.
 */
export async function generateSkuBatch(tx: Tx, organizationId: string, count: number): Promise<string[]> {
  if (count === 0) return []

  // کلید قفل جدا از شماره‌گذاری فاکتور (hashtext(organizationId) در invoices/route.ts) تا
  // فروش و import سازمان یکسان بی‌دلیل پشت سر هم قفل نشوند
  await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${organizationId} || '-sku'))`

  const org = await tx.organization.findUniqueOrThrow({
    where: { id: organizationId },
    select: { skuPrefix: true },
  })

  const rows = await tx.$queryRaw<{ max: bigint | null }[]>`
    SELECT MAX(CAST(regexp_replace("sku", '^.*-([0-9]+)$', '\\1') AS BIGINT)) AS max
    FROM "Product"
    WHERE "organizationId" = ${organizationId} AND "sku" ~ '-[0-9]+$'
  `
  let next = Number(rows[0]?.max ?? 0)

  const skus: string[] = []
  for (let i = 0; i < count; i++) {
    next += 1
    skus.push(`${org.skuPrefix}${String(next).padStart(5, '0')}`)
  }
  return skus
}

export async function generateSku(tx: Tx, organizationId: string): Promise<string> {
  const [sku] = await generateSkuBatch(tx, organizationId, 1)
  return sku
}
