// فاز ۲۷ کارت ۲۲ (Q32=الف «شمارش به‌ازای پارتی»، Q34=الف، Q35/Q37=الف؛
// docs/bazaar/tasks/phase-27/cards/22.md؛ ../PACK.md §A5/§A7): هستهٔ تراکنشیِ POST
// /api/inventory/count — جدا از route.ts تا بدون session واقعی هم تست‌پذیر باشد
// (همان الگوی «*.server.ts کنار route» که کارت‌های ۱۰/۱۵/۲۹ به کار برده‌اند: این
// مخزن هیچ راهی برای mock کردن requireSession ندارد).
//
// سه مسیرِ یک قلم شمارش:
//   ۱) کالای بدون ردیابی، یا کالای ردیابی‌شده‌ای که کلید سراسری featureTracing خاموش
//      است (Q37=الف: «خاموش‌کردن کلید فقط نمایش را خاموش می‌کند») — دقیقاً رفتار امروز:
//      یک ADJUSTMENT بدون batchId + یک ردیف مغایرت بدون batchId.
//   ۲) کالای ردیابی‌شدهٔ با کلید روشن، شمارش **به‌ازای پارتی** (Q32) — هر خط پارتی
//      دیفِ خودش را دارد، هر خط مغایرِ خودش یک ردیف InventoryDiscrepancy جدا با
//      batchId خودش باز می‌کند (کارت: «یک ردیف item-level که چند پارتی را جمع بزند هر
//      هشت نوع نتیجه را مبهم می‌کرد»).
//   ۳) کالای ردیابی‌شدهٔ با کلید روشن، شمارش **سطح‌کالا** (اپراتور کل قفسه را شمرده، نه
//      پارتی‌به‌پارتی) — کارت صریحاً مجاز می‌داند، ولی هیچ batchId ای برای attribute
//      کردن وجود ندارد. 🔴 تلهٔ واقعی: `applyStockMove` (کارت ۱۸) برای کالای
//      BATCH/SERIAL با featureTracing روشن، نبودِ batchId را رد می‌کند (ناوردای چهارحالتی
//      خودش) — یعنی این مسیر اصلاً نمی‌تواند حرکت انبار بنویسد بدون یک پارتیِ حدسی، و
//      حدس‌زدن دقیقاً همان کلاس باگی است که این فاز هشدار می‌دهد. پس این مسیر **فقط**
//      یک ردیف مغایرتِ بدون‌پارتی (batchId=null) با پیام فارسیِ سند کارت باز می‌کند؛
//      موجودی را دست‌نمی‌زند (`stockAdjusted=false`) — اصلاح واقعی باید یا از شمارش
//      به‌ازای پارتی بیاید، یا از عملیات تقسیمِ پارتیِ نامعلوم (split-unknown-batch).
//      این یک تصمیم طراحی است که از ناوردای قفل‌شدهٔ کارت ۱۸ گرفته شده، نه حدسی آزاد —
//      در گزارش کارت هم نام برده شده.
import type { Tx } from '@/lib/db'
import { applyStockMove } from '@/lib/inventory/apply-stock-move'
import { computeAdjustment } from '@/lib/inventory/compute-adjustment'
import { openStockCountDiscrepancy, resolveCountAdjustmentUnitCost } from '@/lib/inventory/count-discrepancy'

export interface CountBatchLine {
  batchId: string
  countedQty: number
}

export interface CountSubmissionItem {
  productId: string
  /** شمارش سطح‌کالا — با `batches` هم‌زمان نمی‌آید (zod در route.ts همین را رد می‌کند). */
  countedQty?: number
  /** فاز ۲۷ کارت ۲۲ (Q32=الف): شمارش به‌ازای پارتی. */
  batches?: CountBatchLine[]
}

export interface SubmitCountInput {
  organizationId: string
  actorId: string
  note: string
  items: CountSubmissionItem[]
  /** «الان» واحد — route.ts پیش از باز شدن تراکنش می‌گیرد (همان الگوی امروز). */
  now: Date
}

export type CountLineAttribution = 'NONE' | 'BATCH' | 'ITEM_LEVEL_UNATTRIBUTED'

export interface SubmitCountLineResult {
  productId: string
  batchId: string | null
  attribution: CountLineAttribution
  /** false فقط برای ITEM_LEVEL_UNATTRIBUTED — سند کارت: موجودی دست‌نخورده می‌ماند. */
  stockAdjusted: boolean
  from: number
  to: number
  /** AdjustmentDiff.qty خام — مثبت یعنی ورود اصلاحی */
  qty: number
  /** فقط برای ITEM_LEVEL_UNATTRIBUTED */
  message?: string
}

export const UNATTRIBUTED_BATCH_MESSAGE =
  'این مغایرت به پارتی مشخصی قابل‌انتساب نیست — شمارش به‌صورت کل کالا ثبت شد؛ موجودی اصلاح نشد'

export class CountProductNotFoundError extends Error {
  constructor(public readonly productId: string) {
    super(`کالا با شناسهٔ ${productId} یافت نشد`)
  }
}

export class CountBatchNotFoundError extends Error {
  constructor(public readonly productId: string, public readonly batchId: string) {
    super(`پارتی با شناسهٔ ${batchId} برای این کالا یافت نشد`)
  }
}

export class CountBatchLevelOnUntrackedProductError extends Error {
  constructor(public readonly productId: string) {
    super('این کالا ردیابی پارتی/سریال ندارد؛ شمارش به‌ازای پارتی روی آن ممکن نیست')
  }
}

/** یک خط شمارش (کل کالا یا یک پارتی) را می‌بندد: دیف را حساب می‌کند، اگر مغایرتی بود
 *  هم حرکت اصلاحی هم ردیف دفتر مغایرت را می‌نویسد. `batchId=null` یعنی سطح‌کالا. */
async function applyCountedLine(
  tx: Tx,
  input: {
    organizationId: string
    productId: string
    batchId: string | null
    systemQty: number
    countedQty: number
    note: string
    actorId: string
    now: Date
  },
): Promise<SubmitCountLineResult | null> {
  const diff = computeAdjustment(input.systemQty, input.countedQty)
  if (!diff.hasDifference) return null

  // فقط جهت ورودی بها می‌گیرد (OQ-2 الف) — همان الگوی route.ts امروز.
  const unitCost = diff.qty > 0
    ? await resolveCountAdjustmentUnitCost(tx, input.organizationId, input.productId, input.now)
    : null

  await applyStockMove(tx, {
    organizationId: input.organizationId,
    productId: input.productId,
    type: 'ADJUSTMENT',
    qty: diff.qty,
    unitCost,
    note: input.note,
    createdById: input.actorId,
    batchId: input.batchId,
  })

  await openStockCountDiscrepancy(tx, {
    organizationId: input.organizationId,
    productId: input.productId,
    qty: -diff.qty, // ق۲: عکسِ AdjustmentDiff.qty
    systemQtyAtDiscovery: input.systemQty,
    stockMoveId: null,
    createdById: input.actorId,
    batchId: input.batchId,
  })

  // «to» واقعی — برای سطح‌کالا از Product.stockQty پس از UPDATE اتمیک می‌خوانیم (دقیقاً
  // رفتار امروز: ممکن است فروش هم‌زمان دیگری آن را جابه‌جا کرده باشد)؛ برای یک پارتی
  // مشخص، ProductBatch.qty را دوباره می‌خوانیم تا زیر رقابت هم درست باشد (applyStockMove
  // فقط stockQty کل را برمی‌گرداند، نه qty پارتی).
  let to: number
  if (input.batchId) {
    const batch = await tx.productBatch.findUniqueOrThrow({
      where: { id: input.batchId },
      select: { qty: true },
    })
    to = batch.qty
  } else {
    const product = await tx.product.findUniqueOrThrow({
      where: { id: input.productId },
      select: { stockQty: true },
    })
    to = product.stockQty ?? 0
  }

  return {
    productId: input.productId,
    batchId: input.batchId,
    attribution: input.batchId ? 'BATCH' : 'NONE',
    stockAdjusted: true,
    from: input.systemQty,
    to,
    qty: diff.qty,
  }
}

/**
 * هستهٔ POST /api/inventory/count — باید داخل یک `$transaction` صدا زده شود، *بعد* از
 * `assertPeriodOpen` (route.ts همان ترتیب امروز را نگه می‌دارد). به ترتیب هر قلم ورودی
 * را می‌خواند، کالا را واکشی می‌کند و یکی از سه مسیر سر فایل را می‌رود.
 */
export async function submitCount(tx: Tx, input: SubmitCountInput): Promise<SubmitCountLineResult[]> {
  const organization = await tx.organization.findUniqueOrThrow({
    where: { id: input.organizationId },
    select: { featureTracing: true },
  })

  const results: SubmitCountLineResult[] = []

  for (const item of input.items) {
    const product = await tx.product.findFirst({
      where: { id: item.productId, organizationId: input.organizationId },
      select: { stockQty: true, tracingMode: true },
    })
    if (!product) throw new CountProductNotFoundError(item.productId)

    const isTracked = product.tracingMode !== 'NONE'

    if (item.batches && item.batches.length > 0) {
      // ── مسیر ۲: شمارش به‌ازای پارتی (Q32) ────────────────────────────────────
      if (!isTracked) throw new CountBatchLevelOnUntrackedProductError(item.productId)

      for (const line of item.batches) {
        const batch = await tx.productBatch.findFirst({
          where: { id: line.batchId, productId: item.productId, organizationId: input.organizationId },
          select: { id: true, qty: true },
        })
        if (!batch) throw new CountBatchNotFoundError(item.productId, line.batchId)

        const result = await applyCountedLine(tx, {
          organizationId: input.organizationId,
          productId: item.productId,
          batchId: batch.id,
          systemQty: batch.qty,
          countedQty: line.countedQty,
          note: input.note,
          actorId: input.actorId,
          now: input.now,
        })
        if (result) results.push(result)
      }
      continue
    }

    // item.countedQty — سطح‌کالا (zod تضمین می‌کند یکی از دو شکل حتماً آمده).
    const countedQty = item.countedQty!
    const systemQty = product.stockQty ?? 0

    if (isTracked && organization.featureTracing) {
      // ── مسیر ۳: سطح‌کالا روی کالای ردیابی‌شده با کلید روشن — بدون پارتی قابل‌انتساب ──
      const diff = computeAdjustment(systemQty, countedQty)
      if (!diff.hasDifference) continue

      await openStockCountDiscrepancy(tx, {
        organizationId: input.organizationId,
        productId: item.productId,
        qty: -diff.qty,
        systemQtyAtDiscovery: systemQty,
        stockMoveId: null,
        createdById: input.actorId,
        batchId: null,
      })

      results.push({
        productId: item.productId,
        batchId: null,
        attribution: 'ITEM_LEVEL_UNATTRIBUTED',
        stockAdjusted: false,
        from: systemQty,
        to: systemQty,
        qty: diff.qty,
        message: UNATTRIBUTED_BATCH_MESSAGE,
      })
      continue
    }

    // ── مسیر ۱: بدون ردیابی، یا ردیابی با کلید خاموش (Q37=الف) — دقیقاً رفتار امروز ──
    const result = await applyCountedLine(tx, {
      organizationId: input.organizationId,
      productId: item.productId,
      batchId: null,
      systemQty,
      countedQty,
      note: input.note,
      actorId: input.actorId,
      now: input.now,
    })
    if (result) results.push(result)
  }

  return results
}
