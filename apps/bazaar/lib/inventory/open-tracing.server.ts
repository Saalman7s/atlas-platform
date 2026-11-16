// فاز ۲۷ کارت ۱۸ (docs/bazaar/tasks/phase-27/cards/18.md؛ Q34=الف): روشن‌کردن ردیابی
// پارتی/سریال روی یک کالا — کل موجودی فعلی به پارتی افتتاحیهٔ «نامعلوم (اولیه)» می‌رود.
//
// 🔴 تلهٔ این کارت: این یک *طبقه‌بندی* است، نه یک *حرکت انبار*. موجودی جابه‌جا نمی‌شود
// (همان رقم stockQty قبل و بعد یکی است)، فقط برای اولین بار یک پارتی برایش ساخته
// می‌شود. اگر این‌جا یک StockMove هم نوشته می‌شد، stockQty دوبرابر می‌شد (یک‌بار از
// موجودی قبلی، یک‌بار از حرکت تازه). پس `applyStockMove` اصلاً این‌جا صدا زده نمی‌شود.
//
// شکل پارتی افتتاحیه از کارت ۰۹ می‌آید (`opening-batch.ts`، خالص، فقط شکل را می‌دهد)؛
// نوشتنش داخل تراکنش کار همین فایل است.
import type { Tx } from '@/lib/db'
import { openingBatch } from '@/lib/tracking/opening-batch'

/** `TracingMode` بدون `NONE` — روشن‌کردن ردیابی فقط به یکی از این دو حالت معنا دارد. */
export type OpenableTracingMode = 'BATCH' | 'SERIAL'

export interface OpenTracingForProductInput {
  organizationId: string
  productId: string
  mode: OpenableTracingMode
  createdById: string
}

export interface OpenTracingForProductResult {
  batchId: string
  /** مقداری که به پارتی «نامعلوم (اولیه)» منتقل شد — همان stockQty لحظهٔ روشن‌شدن */
  qty: number
}

export class TracingAlreadyOpenedError extends Error {
  constructor(public readonly productId: string) {
    super('openTracingForProduct: این کالا از قبل پارتی دارد یا ردیابی‌اش روشن است')
  }
}

export class OpenTracingProductNotFoundError extends Error {
  constructor(public readonly productId: string) {
    super('openTracingForProduct: کالا یافت نشد')
  }
}

/**
 * «سریال یک پارتی با مقدار یک است» (Q28=الف) — اگر موجودی فعلی کالا بیش از یک باشد،
 * روشن‌کردن حالت سریال همان لحظه یک پارتی سریال با مقدار نامعتبر می‌ساخت (ناوردایی
 * که `applyStockMove` روی هر حرکت نگه می‌دارد، ولی این مسیر از آن تابع رد نمی‌شود).
 * سند کارت این حالت را نام نبرده؛ رد کردن صریح، درست‌تر از ساختن دادهٔ ناقض ناوردا است.
 */
export class SerialOpeningQuantityInvalidError extends Error {
  constructor(public readonly productId: string, public readonly stockQty: number) {
    super('openTracingForProduct: موجودی فعلی برای شروع حالت سریال باید صفر یا یک باشد')
  }
}

/**
 * باید داخل یک `$transaction` صدا زده شود (کارت ۲۴ این تابع را از مسیر فعال‌سازی
 * ردیابی صدا می‌زند). یک تراکنش: `Product.tracingMode` تنظیم می‌شود، پارتی افتتاحیه
 * با `qty = Product.stockQty` و `isUnknown = true` ساخته می‌شود، و هیچ `StockMove`ای
 * نوشته نمی‌شود.
 *
 * 🔴 رد می‌شود وقتی کالا از قبل پارتی دارد — چه آن پارتی از یک افتتاحیهٔ قبلی مانده،
 * چه از دادهٔ دستی؛ دوبار افتتاح یعنی دو پارتی «نامعلوم (اولیه)» که با
 * `@@unique([organizationId, productId, batchNo])` هم برخورد می‌کرد، ولی این‌جا با
 * پیام فارسی روشن رد می‌شود، نه با یک خطای یکتایی گنگ از پایگاه‌داده. همچنین رد
 * می‌شود اگر `tracingMode` کالا از قبل `NONE` نباشد — سخت‌گیرتر از سند کارت (که فقط
 * «وقتی پارتی دارد» را گفته)، چون `tracingMode` روشن بدون هیچ پارتی یک حالت ناسازگار
 * است که بهتر است همین‌جا رد شود، نه این‌که بعداً در جای دیگری کشف شود.
 */
export async function openTracingForProduct(
  tx: Tx,
  input: OpenTracingForProductInput,
): Promise<OpenTracingForProductResult> {
  const product = await tx.product.findFirst({
    where: { id: input.productId, organizationId: input.organizationId },
    select: { stockQty: true, tracingMode: true },
  })
  if (!product) throw new OpenTracingProductNotFoundError(input.productId)
  if (product.tracingMode !== 'NONE') throw new TracingAlreadyOpenedError(input.productId)

  const existingBatchCount = await tx.productBatch.count({
    where: { organizationId: input.organizationId, productId: input.productId },
  })
  if (existingBatchCount > 0) throw new TracingAlreadyOpenedError(input.productId)

  const opening = openingBatch({ stockQty: product.stockQty ?? 0 })

  if (input.mode === 'SERIAL' && (opening.qty < 0 || opening.qty > 1)) {
    throw new SerialOpeningQuantityInvalidError(input.productId, opening.qty)
  }

  await tx.product.update({
    where: { id: input.productId },
    data: { tracingMode: input.mode },
  })

  const batch = await tx.productBatch.create({
    data: {
      organizationId: input.organizationId,
      productId: input.productId,
      batchNo: opening.batchNo,
      kind: input.mode,
      expiresAt: opening.expiresAt,
      qty: opening.qty,
      isUnknown: opening.isUnknown,
      createdById: input.createdById,
    },
    select: { id: true },
  })

  return { batchId: batch.id, qty: opening.qty }
}
