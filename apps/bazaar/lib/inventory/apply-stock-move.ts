// فاز ۱۰ (docs/bazaar/features/inventory.md بند ۳): ثبت حرکت انبار + به‌روزرسانی کش
// Product.stockQty، هر دو در یک تراکنش. کسر/افزایش هرگز با خواندن-و-نوشتن انجام نمی‌شود —
// دقیقاً همان الگوی Category.localBarcodeSeq در apps/bazaar/lib/barcode/ean13.ts:
// UPDATE اتمیک (col = col + qty) که خودش قفل ردیف می‌گیرد، نه pg_advisory_xact_lock.
//
// فاز ۲۷ کارت ۱۸ (docs/bazaar/tasks/phase-27/cards/18.md؛ Q12=ب/Q28=الف/Q32=الف/
// Q33=الف/Q35،Q37=الف): بُعد پارتی روی همین دفتر. `batchId` اختیاری می‌ماند و نبودنش
// همچنان حالت رایج است (../PACK.md §۴) — هر صداکنندهٔ موجود بدون این فیلد دقیقاً مثل
// امروز رفتار می‌کند. `ProductBatch.qty` همان الگوی اتمیک بالا را می‌گیرد: همیشه یک
// UPDATE که خودش قفل ردیف می‌گیرد، هرگز خواندن جداگانه و بعد نوشتن.
//
// 🔴 Q33=الف: بها به پارتی منتقل نمی‌شود — این فایل به lib/inventory/valuation.ts و
// lib/periods/** دست نمی‌زند و نباید بزند؛ پارتی فقط بُعد مقدار/انقضاست.
import type { $Enums } from '@prisma/bazaar-client'
import type { Tx } from '@/lib/db'

// ⚠️ فاز ۱۷ گام ۳: این تایپ قبلاً یک union دست‌نویس بود که مقادیر enum را تکرار می‌کرد،
// و با افزوده‌شدن PRODUCTION_IN/PRODUCTION_OUT بی‌صدا از اسکیما عقب افتاد. حالا مستقیم
// از Prisma مشتق می‌شود تا این drift دیگر ممکن نباشد.
export type StockMoveType = $Enums.StockMoveType
export type TracingMode = $Enums.TracingMode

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
  /**
   * کارت ۱۸ (Q12=ب): پارتی/سریالی که این حرکت از آن کم/به آن اضافه می‌کند.
   * 🔴 اختیاری، و `null`/نبودن همچنان حالت رایج است — صداکننده‌های امروز بدون این
   * فیلد کامپایل و رفتار می‌کنند. ترکیب (حالت ردیابی کالا × کلید سازمان × حضور این
   * فیلد) را `validateBatchRequirement` پایین همین فایل بررسی می‌کند.
   */
  batchId?: string | null
}

/** ورودی خالص `validateBatchRequirement` — بدون DB قابل تست. */
export interface ValidateBatchRequirementInput {
  /** حالت ردیابی خودِ کالا (Product.tracingMode) */
  tracingMode: TracingMode
  /** کلید سراسری سازمان (Organization.featureTracing) */
  featureTracing: boolean
  /** آیا این حرکت `batchId` دارد */
  hasBatchId: boolean
}

/**
 * Q35/Q37=الف: جدول چهارحالتی که کارت صریح کرده —
 *
 * | tracingMode   | featureTracing | batchId | نتیجه |
 * |---------------|----------------|---------|-------|
 * | NONE          | هر دو          | دارد    | خطا   |
 * | BATCH/SERIAL  | روشن           | ندارد   | خطا   |
 * | BATCH/SERIAL  | روشن           | دارد    | مجاز  |
 * | BATCH/SERIAL  | خاموش          | ندارد   | مجاز (Q37=الف) |
 *
 * (حالت پنجم عمداً مجاز می‌ماند: `batchId` حاضر وقتی کلید خاموش است — یعنی یک حرکت
 * می‌تواند پیش از روشن‌شدن سراسری کلید هم پارتی حمل کند؛ کارت هیچ خطایی برایش نخواسته.)
 */
export function validateBatchRequirement({
  tracingMode,
  featureTracing,
  hasBatchId,
}: ValidateBatchRequirementInput): string | null {
  if (tracingMode === 'NONE') {
    if (hasBatchId) {
      return 'applyStockMove: کالای بدون ردیابی نمی‌تواند حرکتی با پارتی داشته باشد'
    }
    return null
  }
  // BATCH یا SERIAL
  if (!hasBatchId && featureTracing) {
    return 'applyStockMove: این کالا ردیابی پارتی/سریال دارد؛ شناسهٔ پارتی الزامی است'
  }
  return null
}

/**
 * باید داخل یک $transaction صدا زده شود (پاس‌دادن tx الزامی است). فروش هرگز به‌خاطر
 * موجودی بلاک نمی‌شود (تصمیم فاز ۰) — این تابع خودش هیچ بررسی موجودی کافی انجام نمی‌دهد؛
 * stockQty نهایی می‌تواند منفی شود، این خطا نیست.
 */
export async function applyStockMove(tx: Tx, input: ApplyStockMoveInput): Promise<number> {
  if (input.qty === 0) throw new Error('applyStockMove: qty نمی‌تواند صفر باشد')

  // کارت ۱۸: کلید سراسری سازمان، فقط یک SELECT سبک روی PK — جدا از UPDATE اتمیک پایین
  // تا اعتبارسنجی ترکیب هیچ اثری روی ضمانت رقابت stockQty نگذارد.
  const orgRows = await tx.$queryRaw<{ featureTracing: boolean }[]>`
    SELECT "featureTracing" FROM "Organization" WHERE "id" = ${input.organizationId}
  `
  const featureTracing = orgRows[0]?.featureTracing ?? false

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
      batchId: input.batchId ?? null,
      note: input.note ?? null,
      createdById: input.createdById,
    },
  })

  const rows = await tx.$queryRaw<{ stockQty: number; tracingMode: TracingMode }[]>`
    UPDATE "Product"
    SET "stockQty" = COALESCE("stockQty", 0) + ${input.qty}
    WHERE "id" = ${input.productId} AND "organizationId" = ${input.organizationId}
    RETURNING "stockQty", "tracingMode"
  `
  const row = rows[0]
  if (!row) throw new Error('applyStockMove: کالا یافت نشد')

  const validationError = validateBatchRequirement({
    tracingMode: row.tracingMode,
    featureTracing,
    hasBatchId: input.batchId != null,
  })
  if (validationError) throw new Error(validationError)

  if (input.batchId) {
    const batchRows = await tx.$queryRaw<{ qty: number; kind: TracingMode }[]>`
      UPDATE "ProductBatch"
      SET "qty" = "qty" + ${input.qty}
      WHERE "id" = ${input.batchId} AND "productId" = ${input.productId} AND "organizationId" = ${input.organizationId}
      RETURNING "qty", "kind"
    `
    const batchRow = batchRows[0]
    if (!batchRow) {
      // کالای اشتباه یا سازمان اشتباه — هرگز بی‌صدا نادیده گرفته نمی‌شود.
      throw new Error('applyStockMove: پارتی یافت نشد یا به این کالا/سازمان تعلق ندارد')
    }
    // «سریال یک پارتی با مقدار یک است» (Q28=الف) — این ناوردا همین‌جا ضمانت می‌شود،
    // چون جایی است که مقدار پارتی واقعاً تغییر می‌کند.
    if (batchRow.kind === 'SERIAL' && (batchRow.qty < 0 || batchRow.qty > 1)) {
      throw new Error('applyStockMove: مقدار سریال فقط می‌تواند صفر یا یک باشد')
    }
  }

  return row.stockQty
}
