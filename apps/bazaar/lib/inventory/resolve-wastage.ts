// فاز ۱۹ کارت ۰۸ (سند docs/bazaar/features/inventory-discrepancy.md §۵ پ۱۱؛ تصمیم‌های
// پک ق۳/ق۸/ق۹/ق۱۰، و کارت ۰۷ برای قراردادِ `ResolutionKindHandler`): نتیجهٔ «ضایعات».
// یک ردیف `InventoryDiscrepancy` (هر منبعی — `STOCK_COUNT` یا `PRODUCTION_SHORTAGE`) به
// دو اثر تبدیل می‌شود، هر دو داخل همان تراکنشِ `resolveDiscrepancy`:
//   ۱) یک حرکت انبار `ADJUSTMENT` (از راه `applyStockMove`، ق۸) که موجودی را به رقم
//      واقعی/شمارش‌شده می‌رساند.
//   ۲) یک `ExpenseDoc` به همان ارزش، دستهٔ سیستمی «ضایعات انبار» (پ۱۱ سند: «اصلاح
//      انبار + هزینهٔ دوره»).
//
// 🔴 ق۲ (schema.prisma:2440-2442): `discrepancy.qty` علامت‌دار است — مثبت یعنی کسری
// (چیزی کم است، سیستم بیشتر از واقعیت نشان می‌داد)، منفی یعنی اضافه.
//
// 🔴 کارت 22c (۰۴ ۱۴۰۵/۰۸/۰۴، BZR-M26 — تصمیم‌های ۱ و ۲ — تصحیح کارت ۰۸): این فایل تا
// پیش از این کارت برای هر دو source یکسان `adjustmentQty = -discrepancy.qty` می‌نوشت.
// کارت ۲۲ (`verify-results/card22.md`) دو باگ متفاوت پیدا کرد که هر دو از همین یک خط
// می‌آمدند:
//   ۱) STOCK_COUNT: خودِ شمارش (`app/api/inventory/count/route.ts`، کارت ۰۶) از قبل یک
//      ADJUSTMENT نوشته که موجودی را به رقم شمارش‌شده رسانده — این فایل روی همان ردیف
//      یک ADJUSTMENT *دوم* می‌نوشت، یعنی موجودی دوبار جابه‌جا می‌شد (دوغ ۷۵→۹۵ به‌جای
//      ماندن روی ۷۵). تصمیم ۱: «حل مغایرت هرگز مقدار موجودی را عوض نمی‌کند» — برای
//      ضایعات یعنی **هیچ حرکت انباری نوشته نمی‌شود**، فقط سند هزینه؛ بهای میانگین هم
//      عددی تازه حمل نمی‌کند (ضایعات قیمت تازه‌ای به سیستم نمی‌آورد، فقط هزینه‌اش را
//      می‌شناسد) پس چیزی برای واردکردن به دفتر ارزش‌گذاری نیست.
//   ۲) PRODUCTION_SHORTAGE: کسری تولید از قبل با یک PRODUCTION_OUT در موجودی نشسته
//      (موجودی را منفی کرده)؛ `-discrepancy.qty` روی آن یک کسری *دوم* می‌نوشت (-۴۰ به
//      -۸۰، به‌جای برگشت به ۰). تصمیم ۲: «موجودی نباید منفی‌تر شود» — ضایعات برای این
//      source موجودی را با **`+discrepancy.qty`** بالا می‌برد (دقیقاً همان مقدار کسری،
//      برگشت به رقمی که اگر کسری ثبت نشده بود موجودی داشت).
// بهای حرکت/سند هزینه (پایین‌تر) از همان میانگین موزون می‌آید، صرف‌نظر از source — فقط
// *آیا* حرکتی نوشته می‌شود و *کدام علامت* بین دو source فرق دارد.
//
// 🔴 PERIOD_COST، هرگز PRODUCT_COST (پ۱۱ سند + 🔴 کارت): ضایعات هزینهٔ دوره است. اگر
// PRODUCT_COST می‌شد، وارد `landedUnitCost` و از آن‌جا `cogs` می‌شد — دقیقاً کلاس باگی
// که کامنت `ExpenseCategory.kind` در schema.prisma هشدار می‌دهد. `kind` این‌جا هرگز
// دیده نمی‌شود چون از `ensureWastageExpenseCategory` (wastage-expense-category.ts) می‌آید
// که خودش `expenseKindForStage('OVERHEAD')` را می‌نویسد، نه literal.
//
// بهای واحد حرکت: `movingAverageCostAt` (lib/inventory/valuation.ts، کارت ۰۴b — میانگین
// متحرک دائمی واقعی، OQ-1 ج، OQ-2 الف) روی دفتر `StockMove` خودِ همین کالا تا `ctx.now`
// (ق۳: یک ساعت) — عیناً همان تابع و همان شکل کوئری که
// `resolveCountAdjustmentUnitCost` در count-discrepancy.ts (کارت ۰۶) استفاده می‌کند؛
// نه `resolveCostBasis`/`Product.currentUnitCost` (ممنوع طبق کامنت بالای valuation.ts:
// آن کش لحظه‌ای تقریبی است، نه تاریخچه). این کوئری پیش از `applyStockMove` اجرا می‌شود
// تا حرکتِ تازه‌ای که همین الان نوشته می‌شود در میانگین خودش شرکت نکند.
import type { Tx } from '@/lib/db'
import { applyStockMove } from './apply-stock-move'
import { movingAverageCostAt } from './valuation'
import { ensureWastageExpenseCategory } from './wastage-expense-category'
import type {
  ResolutionContext,
  ResolutionEffectResult,
  ResolutionKindHandler,
  WastagePayload,
} from './resolve-discrepancy'


/**
 * پرتاب می‌شود اگر بهای واحد کالا در لحظهٔ اصلاح هنوز شناخته نیست (هیچ ورودی باقیمتی در
 * دفتر `StockMove` تا این لحظه — `movingAverageCostAt` به‌جای آن `null` می‌دهد).
 *
 * 🔴 بی‌صدا صفر یا حدس‌زدن اینجا دقیقاً همان کلاس باگی است که ق۱۰ پک هشدار می‌دهد («۰ و
 * `null` دو بهای متفاوت‌اند»): یک `ExpenseDoc` با مبلغ ۰ برای کالایی با بهای ناشناخته
 * یعنی رقمی که منتشر می‌شود دروغ است، نه محافظه‌کارانه. بهتر است نتیجهٔ ثبت رد شود
 * (تراکنش `resolveDiscrepancy` کامل برمی‌گردد) تا کاربر اول بهای کالا را مشخص کند.
 */
export class WastageUnitCostUnknownError extends Error {
  constructor(public readonly productId: string) {
    super(`WASTAGE_UNIT_COST_UNKNOWN:${productId}`)
  }
}

/**
 * نتیجهٔ «ضایعات» (پ۱۱ سند): `ResolutionKindHandler<WastagePayload>` — صادرشده برای
 * کارت ۱۱w (resolve-discrepancy.ts) که آن را static-import می‌کند؛ این فایل خودش هیچ
 * `registerResolutionKindHandler` صدا نمی‌زند (تصمیم wiring کارت ۰۷/PACK.md).
 */
export const resolveWastage: ResolutionKindHandler<WastagePayload> = async (
  tx: Tx,
  ctx: ResolutionContext<WastagePayload>,
): Promise<ResolutionEffectResult> => {
  const { discrepancy, now, actorId } = ctx

  // بهای واحد — میانگین متحرک دائمی همین کالا تا «الان» واحد (ق۳)، از روی دفتر خودش.
  // همان شکل کوئری resolveCountAdjustmentUnitCost (count-discrepancy.ts، کارت ۰۶).
  const moves = await tx.stockMove.findMany({
    where: {
      organizationId: discrepancy.organizationId,
      productId: discrepancy.productId,
      createdAt: { lte: now },
    },
    select: { productId: true, qty: true, unitCost: true, createdAt: true },
  })
  const unitCost = movingAverageCostAt(moves, now)
  if (unitCost === null) throw new WastageUnitCostUnknownError(discrepancy.productId)

  // 🔴 کارت 22c تصمیم‌های ۱/۲ (کامنت سر فایل): جهتِ حرکت — اگر حرکتی باید نوشته شود —
  // به source بستگی دارد، نه به علامت خام qty به‌تنهایی.
  //   STOCK_COUNT: هیچ حرکتی نوشته نمی‌شود — شمارش از قبل موجودی را به رقم واقعی رساند.
  //   PRODUCTION_SHORTAGE: `+discrepancy.qty` (qty این source همیشه مثبت، open-
  //     discrepancy.ts:37) — موجودی را به رقمی برمی‌گرداند که اگر کسری ثبت نشده بود
  //     داشت؛ هرگز منفی‌تر نمی‌شود.
  let stockMoveId: string | null = null

  if (discrepancy.source === 'PRODUCTION_SHORTAGE') {
    const moveNote = `ضایعات — نتیجهٔ مغایرت ${discrepancy.id}`
    await applyStockMove(tx, {
      organizationId: discrepancy.organizationId,
      productId: discrepancy.productId,
      type: 'ADJUSTMENT',
      qty: discrepancy.qty,
      unitCost,
      note: moveNote,
      createdById: actorId,
      // فاز ۲۷ کارت ۲۲: همیشه از خودِ ردیف مغایرت — هیچ ماژول نوع نتیجه پارتی دیگری
      // حدس نمی‌زند. `null` یعنی مغایرت سطح‌کالا بود؛ اگر کالا پارتی/سریال با کلید
      // روشن داشته باشد، applyStockMove خودش همین‌جا رد می‌کند (کارت ۱۸).
      batchId: discrepancy.batchId ?? null,
    })

    // applyStockMove شناسهٔ حرکتِ تازه‌ساخته را برنمی‌گرداند (فقط stockQty تازه) —
    // دوباره‌خوانی با یادداشتِ یکتا، درون همان تراکنش، همان الگوی resolve-supplier-
    // freebie.ts/resolve-invoice-error.ts.
    const move = await tx.stockMove.findFirstOrThrow({
      where: { organizationId: discrepancy.organizationId, productId: discrepancy.productId, note: moveNote },
      orderBy: { createdAt: 'desc' },
      select: { id: true },
    })
    await tx.stockMove.update({ where: { id: move.id }, data: { inventoryDiscrepancyId: discrepancy.id } })
    stockMoveId = move.id
  }

  const category = await ensureWastageExpenseCategory(tx, discrepancy.organizationId)

  const product = await tx.product.findUniqueOrThrow({
    where: { id: discrepancy.productId },
    select: { name: true },
  })

  // 🔴 سند کارت: amount = |qty| × unitCost حرکت اصلاحی — نه adjustmentQty خام (علامت‌دار)
  // چون هزینه هرگز منفی نیست، صرف‌نظر از جهت.
  const amount = Math.abs(discrepancy.qty) * unitCost

  const expenseDoc = await tx.expenseDoc.create({
    data: {
      organizationId: discrepancy.organizationId,
      expenseCategoryId: category.id,
      title: `ضایعات ${product.name}`,
      amount,
      // ق۳: همان «الان» واحدی که resolveDiscrepancy به assertPeriodOpen/resolvedAt داد.
      occurredAt: now,
      note: `نتیجهٔ ضایعات — ردیف دفتر مغایرت ${discrepancy.id}`,
      createdById: actorId,
    },
    select: { id: true },
  })

  return { stockMoveId, expenseDocId: expenseDoc.id }
}
