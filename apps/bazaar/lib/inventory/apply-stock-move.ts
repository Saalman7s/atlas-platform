// فاز ۱۰ (docs/bazaar/features/inventory.md بند ۳): ثبت حرکت انبار + به‌روزرسانی کش
// Product.stockQty، هر دو در یک تراکنش. کسر/افزایش هرگز با خواندن-و-نوشتن انجام نمی‌شود —
// دقیقاً همان الگوی Category.localBarcodeSeq در apps/bazaar/lib/barcode/ean13.ts:
// UPDATE اتمیک (col = col + qty) که خودش قفل ردیف می‌گیرد، نه pg_advisory_xact_lock.
import type { $Enums, Prisma } from '@prisma/bazaar-client'

type Tx = Prisma.TransactionClient

// ⚠️ فاز ۱۷ گام ۳: این تایپ قبلاً یک union دست‌نویس بود که مقادیر enum را تکرار می‌کرد،
// و با افزوده‌شدن PRODUCTION_IN/PRODUCTION_OUT بی‌صدا از اسکیما عقب افتاد. حالا مستقیم
// از Prisma مشتق می‌شود تا این drift دیگر ممکن نباشد.
export type StockMoveType = $Enums.StockMoveType

export interface ApplyStockMoveInput {
  organizationId: string
  productId: string
  type: StockMoveType
  /** مثبت = ورود، منفی = خروج — هرگز صفر */
  qty: number
  unitCost?: number | null
  invoiceId?: string | null
  salesReturnId?: string | null
  importBatchId?: string | null
  /** فاز ۱۷: فاکتور خرید تأییدشده — لینک سند مبدأ در کاردکس */
  purchaseInvoiceId?: string | null
  note?: string | null
  createdById: string
}

/**
 * باید داخل یک $transaction صدا زده شود (پاس‌دادن tx الزامی است). فروش هرگز به‌خاطر
 * موجودی بلاک نمی‌شود (تصمیم فاز ۰) — این تابع خودش هیچ بررسی موجودی کافی انجام نمی‌دهد؛
 * stockQty نهایی می‌تواند منفی شود، این خطا نیست.
 */
export async function applyStockMove(tx: Tx, input: ApplyStockMoveInput): Promise<number> {
  if (input.qty === 0) throw new Error('applyStockMove: qty نمی‌تواند صفر باشد')

  await tx.stockMove.create({
    data: {
      organizationId: input.organizationId,
      productId: input.productId,
      type: input.type,
      qty: input.qty,
      unitCost: input.unitCost ?? null,
      invoiceId: input.invoiceId ?? null,
      salesReturnId: input.salesReturnId ?? null,
      importBatchId: input.importBatchId ?? null,
      purchaseInvoiceId: input.purchaseInvoiceId ?? null,
      note: input.note ?? null,
      createdById: input.createdById,
    },
  })

  const rows = await tx.$queryRaw<{ stockQty: number }[]>`
    UPDATE "Product"
    SET "stockQty" = COALESCE("stockQty", 0) + ${input.qty}
    WHERE "id" = ${input.productId} AND "organizationId" = ${input.organizationId}
    RETURNING "stockQty"
  `
  const row = rows[0]
  if (!row) throw new Error('applyStockMove: کالا یافت نشد')
  return row.stockQty
}
