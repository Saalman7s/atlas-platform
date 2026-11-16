// فاز ۲۷ کارت ۲۲ (Q34=الف؛ docs/bazaar/tasks/phase-27/cards/22.md — «تقسیم پارتی
// نامعلوم» است که Q34 صریحاً از صفحهٔ شمارش می‌خواهد): بخشی از پارتی افتتاحیهٔ
// «نامعلوم (اولیه)» (کارت ۰۹/۱۸، lib/tracking/opening-batch.ts) به یک پارتی تازهٔ
// نام‌دار با انقضای واقعی منتقل می‌شود.
//
// 🔴 این یک *طبقه‌بندی مجدد* است، نه یک حرکت انبار واقعی (دقیقاً همان تلهٔ
// open-tracing.server.ts سر فایلش): مقدار کل کالا نباید تغییر کند. دو `applyStockMove`
// در یک تراکنش — منفی روی پارتی نامعلوم، مثبت روی پارتی تازه، هر دو با `unitCost: null`
// (ق۳۳ پک: بها همچنان فقط به‌ازای کالاست، نه پارتی؛ اگر این‌جا یک unitCost واقعی
// می‌گذاشتیم، `movingAverageCostAt` (valuation.ts) آن را یک «ورودی باقیمت تازه» می‌خواند
// و میانگین کالا را بی‌جهت جابه‌جا می‌کرد — این حرکت هیچ خرید/هزینهٔ تازه‌ای نیست).
// Σqty این دو حرکت صفر است؛ applyStockMove خودش ناوردای «سریال فقط صفر یا یک» را
// روی هر دو پارتی نگه می‌دارد (کارت ۱۸) — این فایل آن را دوباره پیاده نمی‌کند.
import type { Tx } from '@/lib/db'
import { applyStockMove } from './apply-stock-move'

export interface SplitUnknownBatchInput {
  organizationId: string
  productId: string
  /** ۰ < splitQty ≤ موجودی پارتی نامعلوم — قدرمطلق واقعی‌ای که جابه‌جا می‌شود */
  splitQty: number
  /** شمارهٔ پارتی تازه، باید یکتا باشد (`@@unique([organizationId, productId, batchNo])`) */
  newBatchNo: string
  /** انقضای واقعی پارتی تازه — اختیاری، همان قاعدهٔ عمومی `ProductBatch.expiresAt` (ستون
   *  nullable است، سند کارت فقط «با یک انقضای واقعی» گفته، CHECK اجباری نساخته). */
  newExpiresAt?: Date | null
  actorId: string
  note: string
}

export interface SplitUnknownBatchResult {
  unknownBatchId: string
  newBatchId: string
  splitQty: number
  /** موجودی پارتی نامعلوم پس از تقسیم */
  unknownBatchQtyAfter: number
  /** موجودی پارتی تازه پس از تقسیم — همیشه برابر splitQty، از دیتابیس دوباره خوانده شده */
  newBatchQtyAfter: number
}

export class SplitProductNotFoundError extends Error {
  constructor(public readonly productId: string) {
    super(`کالا با شناسهٔ ${productId} یافت نشد`)
  }
}

export class SplitProductNotTrackedError extends Error {
  constructor(public readonly productId: string) {
    super('این کالا ردیابی پارتی/سریال ندارد؛ تقسیم پارتی نامعلوم روی آن معنا ندارد')
  }
}

export class UnknownBatchNotFoundError extends Error {
  constructor(public readonly productId: string) {
    super('این کالا پارتی «نامعلوم (اولیه)» ندارد')
  }
}

export class SplitQtyInvalidError extends Error {
  constructor(public readonly requested: number, public readonly available: number) {
    super(
      requested <= 0
        ? 'مقدار تقسیم باید بزرگ‌تر از صفر باشد'
        : `مقدار تقسیم (${requested}) از موجودی پارتی نامعلوم (${available}) بیشتر است`,
    )
  }
}

export class SplitBatchNoConflictError extends Error {
  constructor(public readonly batchNo: string) {
    super(`شمارهٔ پارتی «${batchNo}» از قبل روی این کالا وجود دارد`)
  }
}

/**
 * باید داخل یک `$transaction` صدا زده شود. ترتیب: کالا/ردیابی → پیداکردن پارتی نامعلوم
 * → اعتبارسنجی مقدار → ساخت پارتی تازه (qty=0، isUnknown=false) → دو `applyStockMove`
 * (منفی/مثبت) → بازخوانی هر دو پارتی برای گزارش.
 */
export async function splitUnknownBatch(tx: Tx, input: SplitUnknownBatchInput): Promise<SplitUnknownBatchResult> {
  const product = await tx.product.findFirst({
    where: { id: input.productId, organizationId: input.organizationId },
    select: { tracingMode: true },
  })
  if (!product) throw new SplitProductNotFoundError(input.productId)
  if (product.tracingMode === 'NONE') throw new SplitProductNotTrackedError(input.productId)

  const unknownBatch = await tx.productBatch.findFirst({
    where: { organizationId: input.organizationId, productId: input.productId, isUnknown: true },
    select: { id: true, qty: true, kind: true },
  })
  if (!unknownBatch) throw new UnknownBatchNotFoundError(input.productId)

  if (!Number.isInteger(input.splitQty) || input.splitQty <= 0 || input.splitQty > unknownBatch.qty) {
    throw new SplitQtyInvalidError(input.splitQty, unknownBatch.qty)
  }

  let newBatch: { id: string }
  try {
    newBatch = await tx.productBatch.create({
      data: {
        organizationId: input.organizationId,
        productId: input.productId,
        batchNo: input.newBatchNo,
        kind: unknownBatch.kind,
        expiresAt: input.newExpiresAt ?? null,
        qty: 0,
        isUnknown: false,
        createdById: input.actorId,
      },
      select: { id: true },
    })
  } catch (err: unknown) {
    if ((err as { code?: string }).code === 'P2002') throw new SplitBatchNoConflictError(input.newBatchNo)
    throw err
  }

  const moveNote = `${input.note} — تقسیم پارتی نامعلوم به پارتی ${input.newBatchNo}`

  // منفی روی پارتی نامعلوم — unitCost=null همیشه، چه جهت باشد (کامنت سر فایل: طبقه‌بندی
  // مجدد است، نه خرید/هزینهٔ تازه).
  await applyStockMove(tx, {
    organizationId: input.organizationId,
    productId: input.productId,
    type: 'ADJUSTMENT',
    qty: -input.splitQty,
    unitCost: null,
    note: moveNote,
    createdById: input.actorId,
    batchId: unknownBatch.id,
  })

  // مثبت روی پارتی تازه — همان دلیل، unitCost=null.
  await applyStockMove(tx, {
    organizationId: input.organizationId,
    productId: input.productId,
    type: 'ADJUSTMENT',
    qty: input.splitQty,
    unitCost: null,
    note: moveNote,
    createdById: input.actorId,
    batchId: newBatch.id,
  })

  const [unknownAfter, newAfter] = await Promise.all([
    tx.productBatch.findUniqueOrThrow({ where: { id: unknownBatch.id }, select: { qty: true } }),
    tx.productBatch.findUniqueOrThrow({ where: { id: newBatch.id }, select: { qty: true } }),
  ])

  return {
    unknownBatchId: unknownBatch.id,
    newBatchId: newBatch.id,
    splitQty: input.splitQty,
    unknownBatchQtyAfter: unknownAfter.qty,
    newBatchQtyAfter: newAfter.qty,
  }
}
