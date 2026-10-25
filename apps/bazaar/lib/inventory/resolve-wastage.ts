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
// (چیزی کم است، سیستم بیشتر از واقعیت نشان می‌داد)، منفی یعنی اضافه. حرکت اصلاحی باید
// دقیقاً علامتِ معکوس را بگیرد تا موجودی را به رقم واقعی برساند:
// `adjustmentQty = -discrepancy.qty` — همان قراردادی که خودِ کارت ۰۷ در تست دوبلِ خودش
// (`resolve-discrepancy.test.ts`، `fakeWastageHandler`) به‌کار برده: `qty: -ctx.discrepancy.qty`.
// این فایل هیچ فرضی دربارهٔ اینکه کدام علامت برای «ضایعات» معنی مالی دارد نمی‌کند —
// انتخاب نوع نتیجه کار کاربری است که دفتر مغایرت را بررسی می‌کند، نه این فایل.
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
import type { Prisma } from '@prisma/bazaar-client'
import { applyStockMove } from './apply-stock-move'
import { movingAverageCostAt } from './valuation'
import { ensureWastageExpenseCategory } from './wastage-expense-category'
import type {
  ResolutionContext,
  ResolutionEffectResult,
  ResolutionKindHandler,
  WastagePayload,
} from './resolve-discrepancy'

type Tx = Prisma.TransactionClient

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

  // ق۲: qty مثبت = کسری؛ حرکت اصلاحی علامت معکوس می‌گیرد تا موجودی به رقم واقعی برسد
  // (کامنت بالای فایل).
  const adjustmentQty = -discrepancy.qty

  await applyStockMove(tx, {
    organizationId: discrepancy.organizationId,
    productId: discrepancy.productId,
    type: 'ADJUSTMENT',
    qty: adjustmentQty,
    unitCost,
    note: `ضایعات — نتیجهٔ مغایرت ${discrepancy.id}`,
    createdById: actorId,
  })

  // applyStockMove شناسهٔ حرکتِ تازه‌ساخته را برنمی‌گرداند (فقط stockQty تازه — همان
  // شکافی که کامنت count-discrepancy.ts:74-80 نام می‌برد و آن فایل مال کارت ۰۸ نیست).
  // دوباره‌خوانی امن است: دقیقاً همان الگویی که خودِ تست دوبلِ کارت ۰۷
  // (`resolve-discrepancy.test.ts`، `fakeWastageHandler`) به‌کار می‌برد — در همین
  // تراکنش، بلافاصله پس از نوشتن، تنها حرکتِ ADJUSTMENT این کالا که همین الان نوشته شد.
  const move = await tx.stockMove.findFirstOrThrow({
    where: { organizationId: discrepancy.organizationId, productId: discrepancy.productId, type: 'ADJUSTMENT' },
    orderBy: { createdAt: 'desc' },
    select: { id: true },
  })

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

  return { stockMoveId: move.id, expenseDocId: expenseDoc.id }
}
