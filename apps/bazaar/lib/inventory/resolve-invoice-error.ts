// فاز ۱۹ کارت ۱۲ (سند docs/bazaar/features/inventory-discrepancy.md §۵ پ۴ دورهٔ باز،
// پ۶ = ب؛ تصمیم‌های پک ق۵/ق۶/ق۷/ق۸؛ OQ-3 = الف — PACK.md ۱۴۰۵/۰۸/۰۱ دور دوم):
// نتیجهٔ «اشتباه فاکتور خرید» — اصلاح مقدار (و اختیاری قیمت واحد، سند خودِ کارت ۱۲:
// «one correction of one line's qty (and optionally unitPrice)») یک قلم از یک فاکتور
// خریدِ CONFIRMED، در دورهٔ باز.
//
// 🔴 OQ-3 = الف — نوشتن دقیقاً محدود به چهار چیز است:
//   PurchaseInvoiceItem.qty/amount/netAmount + landedUnitCost (بازمحاسبه‌شده روی همهٔ
//   اقلام فاکتور، lib/costing/recompute-landed-cost.ts) + حرکت PURCHASE همان قلم +
//   PurchaseInvoice.total. هرچه دیگر که ق۶ شمرده — Product.purchasePrice/
//   currentUnitCost، CapitalMoveهای openCreditForInvoice — **و** سه اسنپ‌شات پایین‌دست
//   (InvoiceItem.purchaseUnitCost، ProductionInput.unitCost، InventoryValuationLine)
//   عمداً دست‌نخورده می‌مانند؛ فقط شمرده و در resolutionNote/پاسخ گزارش می‌شوند
//   («ناهم‌خوانی دیده می‌شود، نه پنهان» — سند کارت).
//
// subtotal/discount سرصفحهٔ فاکتور هم عمداً دست‌نخورده می‌مانند — نوشتهٔ کارت فقط
// `total` را می‌شمارد، نه این دو؛ از این به بعد subtotal دیگر Σ amount اقلام نیست
// (یک ناهم‌خوانی نمایشی دیگر که همین‌جا گزارش می‌شود، نه ساخته).
//
// ۲-راهه: هسته (`correctPurchaseInvoiceLine`) هم از مسیر دیسپچر مغایرت
// (`resolveInvoiceError` — registry کارت ۰۷/۱۱w در resolve-discrepancy.ts) هم از یک
// مسیر مستقل (app/api/purchase-invoices/[id]/correct/route.ts) صدا زده می‌شود —
// اصلاح یک فاکتور همیشه معنا دارد، حتی وقتی از دفتر مغایرت کشف نشده باشد (مثلاً خودِ
// حسابدار دوباره فاکتور را چک کرده و تایپوی مقدار دیده، بدون آنکه کسی یک شمارش انبار
// یا سند تولید باز کرده باشد).
//
// الگو: .../confirm/route.ts (چه چیزهایی باید دوباره دیده شود، و این‌که محافظ دورهٔ
// بسته روی خودِ invoiceDate گرفته می‌شود — نه «الان»، همان چیزی که confirm هم می‌کند)
// + recompute-landed-cost.ts (بازمحاسبه، نه افزایشی) + ق۸ (فقط applyStockMove) +
// resolve-supplier-freebie.ts (الگوی یادداشتِ‌یکتا برای پیداکردن شناسهٔ حرکت تازه،
// چون applyStockMove شناسه برنمی‌گرداند).
import type { Tx } from '@/lib/db'
import { applyStockMove } from './apply-stock-move'
import { recomputeLandedCost } from '@/lib/costing/recompute-landed-cost'
import { getUnit } from '@/lib/units/catalog'
import { assertPeriodOpen } from '@/lib/periods/closed-period-guard'
import type {
  PurchaseInvoiceErrorPayload,
  ResolutionContext,
  ResolutionEffectResult,
  ResolutionKindHandler,
} from './resolve-discrepancy'


/** فاکتور خرید با این شناسه در این سازمان یافت نشد. */
export class PurchaseInvoiceErrorInvoiceNotFoundError extends Error {
  constructor(public readonly purchaseInvoiceId: string) {
    super(`PURCHASE_INVOICE_ERROR_INVOICE_NOT_FOUND:${purchaseInvoiceId}`)
  }
}

/** پ۴/ق۶ سند: این مسیر یک اصلاح محدود روی فاکتور از-پیش-تأییدشده است. فاکتور DRAFT از
 *  راه PATCH معمولی ویرایش می‌شود (app/api/purchase-invoices/[id]/route.ts)، نه این‌جا —
 *  و فاکتور CANCELLED اصلاً قابل اصلاح نیست. ۴۰۹ عمومی PATCH («فقط فاکتور پیش‌نویس
 *  قابل ویرایش است») دست‌نخورده می‌ماند؛ این کلاس گارد همین مسیر تازه است، نه آن. */
export class PurchaseInvoiceErrorNotConfirmedError extends Error {
  constructor(public readonly purchaseInvoiceId: string) {
    super(`PURCHASE_INVOICE_ERROR_NOT_CONFIRMED:${purchaseInvoiceId}`)
  }
}

/** قلم با این شناسه روی این فاکتور نیست (یا اصلاً وجود ندارد). */
export class PurchaseInvoiceErrorItemNotFoundError extends Error {
  constructor(public readonly purchaseInvoiceItemId: string) {
    super(`PURCHASE_INVOICE_ERROR_ITEM_NOT_FOUND:${purchaseInvoiceItemId}`)
  }
}

/** گارد سخت‌گیرتر از سند کارت (سند دربارهٔ این حالت ساکت است): اگر اصلاح، تخفیفِ
 *  ثابت‌ماندهٔ قلم را از مبلغ تازه‌اش بیشتر کند، netAmount منفی می‌شد — رد می‌شود،
 *  چیزی نوشته نمی‌شود. */
export class PurchaseInvoiceErrorDiscountExceedsAmountError extends Error {
  constructor(public readonly purchaseInvoiceItemId: string) {
    super(`PURCHASE_INVOICE_ERROR_DISCOUNT_EXCEEDS_AMOUNT:${purchaseInvoiceItemId}`)
  }
}

/** شمارش/شناسهٔ اسنپ‌شات‌های پایین‌دستی که OQ-3 الف عمداً بازنویسی نمی‌کند — فهرست
 *  هرکدام تا DOWNSTREAM_REPORT_LIMIT ردیف، به‌علاوهٔ شمار واقعی کامل، تا گزارش هیچ‌وقت
 *  بی‌صدا کوتاه دیده نشود. */
export interface DownstreamSnapshotReport {
  invoiceItemIds: string[]
  invoiceItemCount: number
  productionInputIds: string[]
  productionInputCount: number
  valuationLineIds: string[]
  valuationLineCount: number
}

export interface CorrectPurchaseInvoiceLineInput {
  organizationId: string
  purchaseInvoiceId: string
  purchaseInvoiceItemId: string
  /** مقدار پایه — همان واحد ستون PurchaseInvoiceItem.qty، نه واحد نمایشی اعشاری. */
  correctedQty: number
  correctedUnitPrice?: number | null
  actorId: string
  now: Date
  /** یادداشت ممیزی حرکت اصلاحی انبار. */
  note: string
  /** اگر این اصلاح از دفتر مغایرت می‌آید، حرکت تازه به همان ردیف لینک می‌شود. */
  discrepancyId?: string | null
  /**
   * فاز ۲۷ کارت ۲۲ (Q32=الف): پارتیِ ردیف مغایرتی که این اصلاح از آن می‌آید، اگر مغایرت
   * یکی داشت. مسیر مستقل `.../purchase-invoices/[id]/correct/route.ts` (بدون دفتر
   * مغایرت) این را نمی‌دهد و `null` می‌ماند — همان رفتار امروزِ آن مسیر، دست‌نخورده.
   */
  batchId?: string | null
}

export interface CorrectPurchaseInvoiceLineResult {
  purchaseInvoiceId: string
  purchaseInvoiceItemId: string
  productId: string
  /** null یعنی مقدار تغییر نکرد (فقط قیمت واحد اصلاح شد) — دلتای صفر یعنی هیچ حرکتی
   *  ساخته نشد، applyStockMove خودش qty=0 را رد می‌کند. */
  stockMoveId: string | null
  qtyBefore: number
  qtyAfter: number
  totalBefore: number
  totalAfter: number
  landedUnitCostAfter: number
  excludedDownstream: DownstreamSnapshotReport
}

const DOWNSTREAM_REPORT_LIMIT = 50

/** سه اسنپ‌شات پایین‌دستِ ق۶ را برای همین کالا می‌شمارد — فقط خواندن، هیچ‌کدام بازنویسی
 *  نمی‌شود (OQ-3 الف). شمار کامل همیشه برمی‌گردد؛ فهرست شناسه‌ها تا سقفی محدود، تا
 *  پاسخ API برای یک کالای پرفروش بی‌اندازه بزرگ نشود. */
async function buildDownstreamReport(tx: Tx, organizationId: string, productId: string): Promise<DownstreamSnapshotReport> {
  const [invoiceItemIds, invoiceItemCount, productionInputIds, productionInputCount, valuationLineIds, valuationLineCount] =
    await Promise.all([
      tx.invoiceItem.findMany({
        where: { productId, invoice: { organizationId } },
        select: { id: true },
        take: DOWNSTREAM_REPORT_LIMIT,
      }),
      tx.invoiceItem.count({ where: { productId, invoice: { organizationId } } }),
      tx.productionInput.findMany({
        where: { productId, productionOrder: { organizationId } },
        select: { id: true },
        take: DOWNSTREAM_REPORT_LIMIT,
      }),
      tx.productionInput.count({ where: { productId, productionOrder: { organizationId } } }),
      tx.inventoryValuationLine.findMany({
        where: { productId, snapshot: { organizationId } },
        select: { id: true },
        take: DOWNSTREAM_REPORT_LIMIT,
      }),
      tx.inventoryValuationLine.count({ where: { productId, snapshot: { organizationId } } }),
    ])

  return {
    invoiceItemIds: invoiceItemIds.map((r) => r.id),
    invoiceItemCount,
    productionInputIds: productionInputIds.map((r) => r.id),
    productionInputCount,
    valuationLineIds: valuationLineIds.map((r) => r.id),
    valuationLineCount,
  }
}

/** متن فارسی قابل‌چسباندن به resolutionNote — null یعنی هیچ اسنپ‌شات پایین‌دستی برای
 *  این کالا نیست (چیزی برای گزارش نیست، نه خطا). */
export function summarizeExcludedDownstream(report: DownstreamSnapshotReport): string | null {
  if (report.invoiceItemCount === 0 && report.productionInputCount === 0 && report.valuationLineCount === 0) return null
  return [
    'اسنپ‌شات‌های پایین‌دست بازنویسی‌نشده (OQ-3 الف):',
    `— InvoiceItem.purchaseUnitCost: ${report.invoiceItemCount} ردیف`,
    `— ProductionInput.unitCost: ${report.productionInputCount} ردیف`,
    `— InventoryValuationLine: ${report.valuationLineCount} ردیف`,
  ].join('\n')
}

/**
 * هسته — باید داخل یک `$transaction` صدا زده شود (`tx`، نه `db`).
 *
 * ترتیب: فاکتور CONFIRMED (وگرنه این مسیر معنا ندارد) → assertPeriodOpen روی
 * `invoice.invoiceDate` (دقیقاً همان اولین کار confirm/route.ts — نه روی «الان»؛ پ۴
 * «دورهٔ باز/بسته» خودِ فاکتور را می‌پرسد) → قلم همین فاکتور → amount/netAmount تازه با
 * همان factor واحد نمایش محصول → بازمحاسبهٔ landedUnitCost روی **همهٔ** اقلام فاکتور
 * (recompute-landed-cost.ts، نه افزایشی) → total فاکتور به اندازهٔ دلتای netAmount
 * (ناوردای compute-items.ts: total === Σ netAmount) → دلتای مقدار از راه applyStockMove
 * (ق۸، تنها راه مجاز) → گزارش اسنپ‌شات‌های پایین‌دست بازنویسی‌نشده.
 */
export async function correctPurchaseInvoiceLine(
  tx: Tx,
  input: CorrectPurchaseInvoiceLineInput,
): Promise<CorrectPurchaseInvoiceLineResult> {
  const invoice = await tx.purchaseInvoice.findFirst({
    where: { id: input.purchaseInvoiceId, organizationId: input.organizationId },
    select: { id: true, number: true, status: true, invoiceDate: true, total: true },
  })
  if (!invoice) throw new PurchaseInvoiceErrorInvoiceNotFoundError(input.purchaseInvoiceId)
  if (invoice.status !== 'CONFIRMED') throw new PurchaseInvoiceErrorNotConfirmedError(input.purchaseInvoiceId)

  // 🔴 پ۴: اصلاح مستقیم فقط دورهٔ باز — روی invoiceDate، نه «الان» (confirm/route.ts
  // همین را می‌کند). دورهٔ بسته = پ۴ ب، کار کارت ۱۳ (OQ-4)، نه این‌جا — ClosedPeriodError
  // بدون هیچ نوشتن قبلی پرتاب می‌شود.
  await assertPeriodOpen(tx, input.organizationId, invoice.invoiceDate)

  const item = await tx.purchaseInvoiceItem.findFirst({
    where: { id: input.purchaseInvoiceItemId, purchaseInvoiceId: invoice.id },
    include: { product: { select: { id: true, unitCode: true } } },
  })
  if (!item) throw new PurchaseInvoiceErrorItemNotFoundError(input.purchaseInvoiceItemId)

  // ⚠️ همان فرمول compute-items.ts::computePurchaseItems — qty پایه × unitPrice نمایشی،
  // تقسیم بر factor واحد خودِ محصول (کالای COUNT/بدون‌واحد → factor=1، بی‌تغییر).
  const factor = getUnit(item.product.unitCode).factor
  const newQty = input.correctedQty
  const newUnitPrice = input.correctedUnitPrice ?? item.unitPrice
  const newAmount = newQty > 0 ? Math.round((newQty * newUnitPrice) / factor) : 0
  if (item.discountAmount > newAmount) {
    throw new PurchaseInvoiceErrorDiscountExceedsAmountError(item.id)
  }
  const newNetAmount = newAmount - item.discountAmount
  const qtyDelta = newQty - item.qty
  const netAmountDelta = newNetAmount - item.netAmount

  // از این خط به پایین نوشتن شروع می‌شود.
  await tx.purchaseInvoiceItem.update({
    where: { id: item.id },
    data: { qty: newQty, unitPrice: newUnitPrice, amount: newAmount, netAmount: newNetAmount },
  })

  // ق۶: landedUnitCost «بازمحاسبه، نه افزایشی» — روی همهٔ اقلام همین فاکتور. قلم‌های
  // دیگر چیزی عوض نشده، پس عددشان همان می‌ماند؛ این فراخوان خودش همین را تضمین می‌کند
  // (recompute-landed-cost.ts: Σ allocations دوباره خوانده می‌شود، افزایشی نیست).
  const allItems = await tx.purchaseInvoiceItem.findMany({
    where: { purchaseInvoiceId: invoice.id },
    select: { id: true },
  })
  await recomputeLandedCost(tx, allItems.map((i) => i.id))

  const totalBefore = invoice.total
  const totalAfter = totalBefore + netAmountDelta
  await tx.purchaseInvoice.update({ where: { id: invoice.id }, data: { total: totalAfter } })

  const correctedItem = await tx.purchaseInvoiceItem.findUniqueOrThrow({
    where: { id: item.id },
    select: { landedUnitCost: true },
  })

  // ق۸: فقط از applyStockMove، با unitCost صریح (همان landedUnitCost تازهٔ قلم).
  // qtyDelta=0 (فقط unitPrice اصلاح شد) یعنی هیچ حرکتی لازم نیست — applyStockMove خودش
  // qty=0 را رد می‌کند، پس این مسیر اصلاً صدایش نمی‌زند.
  let stockMoveId: string | null = null
  if (qtyDelta !== 0) {
    // یادداشتِ یکتا (الگوی resolve-supplier-freebie.ts) — apply-stock-move.ts شناسهٔ
    // ردیف تازه را برنمی‌گرداند، فقط stockQty به‌روزشده را؛ پیداکردنش بعداً با همین
    // یادداشت یکتا (شاملِ زمان) است، نه با purchaseInvoiceId تنها (آن فاکتور ممکن است
    // از قبل یک حرکت PURCHASE دیگر هم داشته باشد).
    const moveNote = `${input.note} — اصلاح فاکتور خرید #${invoice.number}، قلم ${item.id}، ${input.now.toISOString()}`
    await applyStockMove(tx, {
      organizationId: input.organizationId,
      productId: item.productId,
      type: 'PURCHASE',
      qty: qtyDelta,
      unitCost: correctedItem.landedUnitCost,
      purchaseInvoiceId: invoice.id,
      note: moveNote,
      createdById: input.actorId,
      batchId: input.batchId ?? null,
    })
    const move = await tx.stockMove.findFirstOrThrow({
      where: { organizationId: input.organizationId, productId: item.productId, note: moveNote },
      orderBy: { createdAt: 'desc' },
      select: { id: true },
    })
    if (input.discrepancyId) {
      await tx.stockMove.update({ where: { id: move.id }, data: { inventoryDiscrepancyId: input.discrepancyId } })
    }
    stockMoveId = move.id
  }

  const excludedDownstream = await buildDownstreamReport(tx, input.organizationId, item.productId)

  return {
    purchaseInvoiceId: invoice.id,
    purchaseInvoiceItemId: item.id,
    productId: item.productId,
    stockMoveId,
    qtyBefore: item.qty,
    qtyAfter: newQty,
    totalBefore,
    totalAfter,
    landedUnitCostAfter: correctedItem.landedUnitCost,
    excludedDownstream,
  }
}

/** دیسپچر مغایرت (resolve-discrepancy.ts، registry کارت ۰۷/۱۱w) —
 *  PURCHASE_INVOICE_ERROR. اسنپ‌شات‌های پایین‌دستِ بازنویسی‌نشده را به resolutionNote
 *  همان ردیف مغایرت می‌چسباند (سند کارت: «گزارش شود، نه پنهان»، resolveDiscrepancy خودش
 *  resolutionNote را پیش از دیسپچ با متن کاربر پر می‌کند — این‌جا فقط الحاق می‌کند، آن
 *  متن اولیه را حذف نمی‌کند). */
export const resolveInvoiceError: ResolutionKindHandler<PurchaseInvoiceErrorPayload> = async (
  tx: Tx,
  ctx: ResolutionContext<PurchaseInvoiceErrorPayload>,
): Promise<ResolutionEffectResult> => {
  const { discrepancy, payload, actorId, now, note } = ctx

  const result = await correctPurchaseInvoiceLine(tx, {
    organizationId: discrepancy.organizationId,
    purchaseInvoiceId: payload.purchaseInvoiceId,
    purchaseInvoiceItemId: payload.purchaseInvoiceItemId,
    correctedQty: payload.correctedQty,
    correctedUnitPrice: payload.correctedUnitPrice,
    actorId,
    now,
    note,
    discrepancyId: discrepancy.id,
    batchId: discrepancy.batchId,
  })

  const excludedSummary = summarizeExcludedDownstream(result.excludedDownstream)
  if (excludedSummary) {
    await tx.inventoryDiscrepancy.update({
      where: { id: discrepancy.id },
      data: { resolutionNote: `${note}\n\n${excludedSummary}` },
    })
  }

  return { stockMoveId: result.stockMoveId, purchaseInvoiceId: result.purchaseInvoiceId }
}
