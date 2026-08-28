// پیوست ۱-۲ در docs/bazaar/PHASE2.md — ترتیب تطبیق دقیقاً به همین ترتیب:
// ۱) (supplierId, code) → پیدا شد؟ همان کالاست.
// ۲) پیدا نشد؟ با nameNormalized بگرد → پیدا شد؟ همان کالاست (قبلاً دستی وارد شده بوده)؛
//    یک ردیف ProductSupplierCode برایش بساز.
// ۳) هیچ‌کدام؟ کالای جدید.
import type { Prisma } from '@prisma/bazaar-client'

type Tx = Prisma.TransactionClient

export interface MatchResult {
  productId: string | null
  isNew: boolean
  /** یعنی با نام پیدا شد (نه با کد فروشنده) — باید یک ProductSupplierCode تازه ساخته شود */
  needsSupplierCodeLink: boolean
}

export async function matchProduct(
  tx: Tx,
  organizationId: string,
  supplierId: string,
  supplierCode: string | null,
  nameNormalized: string,
): Promise<MatchResult> {
  if (supplierCode) {
    const bySupplierCode = await tx.productSupplierCode.findUnique({
      where: { organizationId_supplierId_code: { organizationId, supplierId, code: supplierCode } },
    })
    if (bySupplierCode) {
      return { productId: bySupplierCode.productId, isNew: false, needsSupplierCodeLink: false }
    }
  }

  const byName = await tx.product.findUnique({
    where: { organizationId_nameNormalized: { organizationId, nameNormalized } },
  })
  if (byName) {
    return { productId: byName.id, isNew: false, needsSupplierCodeLink: Boolean(supplierCode) }
  }

  return { productId: null, isNew: true, needsSupplierCodeLink: false }
}
