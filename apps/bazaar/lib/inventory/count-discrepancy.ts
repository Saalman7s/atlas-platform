// فاز ۱۹ کارت ۰۶ (سند docs/bazaar/features/inventory-discrepancy.md §۰-۳ پ۱ ب، §۵؛
// تصمیم‌های پک ق۲/ق۸/ق۱۰؛ OQ-2 = الف — PACK.md ۱۴۰۵/۰۸/۰۱): مسیر شمارش انبار — دو چیز
// که `app/api/inventory/count/route.ts` به ازای هر کالای مغایر باید انجام دهد.
//
// ۱) resolveCountAdjustmentUnitCost — فقط برای جهت ورودی (diff.qty > 0): بهای حرکت
//    ADJUSTMENT را از میانگین موزون متحرک **همان کالا** می‌گیرد — دقیقاً خروجی
//    valueStockAt (کارت ۰۴) در همین لحظه، از روی دفتر StockMove خودِ آن کالا. امضای
//    عمومی valueStockAt فراخوانی می‌شود، خودِ تابع اینجا دوباره نوشته یا ویرایش نمی‌شود
//    (آن فایل را کارت دیگری دارد اصلاح می‌کند؛ امضا عوض نمی‌شود).
// ۲) openStockCountDiscrepancy — یک ردیف InventoryDiscrepancy با source=STOCK_COUNT به
//    ازای هر کالایی که computeAdjustment(...).hasDifference است (آن شرط در route.ts
//    می‌ماند، اینجا تکرار نمی‌شود — یک حقیقت، یک جا).
//
// الگو: apps/bazaar/lib/inventory/open-discrepancy.ts (کارت ۰۲) — همان شکل کمکی، همان
// امضای tx-first. برخلاف آن فایل، اینجا P2002/دوباره‌خوانی نیست: @@unique روی مدل فقط
// [productionInputId] است (schema.prisma) و چون productionInputId همیشه null می‌ماند
// برای ردیف‌های STOCK_COUNT، و NULL در ایندکس یکتای Postgres با NULL دیگر برخورد
// نمی‌کند، هیچ رقابتی روی ساخت دوبرابر این ردیف‌ها از این مسیر وجود ندارد — برخلاف
// کمبود تولید (کارت ۰۲) که رقابتش از یک تأیید *دوبارهٔ* همان سند تولید می‌آمد.
import type { Prisma } from '@prisma/bazaar-client'
import { valueStockAt } from './valuation'

type Tx = Prisma.TransactionClient

/**
 * بهای واحدِ حرکت ADJUSTMENT ورودی شمارش — OQ-2 الف: میانگین موزون متحرک همان کالا در
 * لحظهٔ `asOf`، از دفتر StockMove خودش (نه `resolveCostBasis`، نه صفر، نه ثابت).
 *
 * فقط دفتر همان یک کالا خوانده می‌شود (نه کل سازمان مثل computeStockValuation در
 * write-valuation-snapshot.ts) چون اینجا فقط بهای همان یک کالا لازم است، نه ارزش‌گذاری
 * کل موجودی — valueStockAt با هر زیرمجموعه‌ای از حرکت‌های یک کالا درست کار می‌کند، چون
 * گروه‌بندی‌اش per-productId است.
 *
 * حرکت تازه‌ای که همین الان قرار است برای این شمارش ساخته شود در این پرس‌وجو نیست —
 * فراخوان باید پیش از applyStockMove صدا بزند، نه بعد (حلقهٔ محاسبهٔ بها، سپس نوشتن حرکت).
 *
 * اگر کالا هیچ حرکت ورودی باقیمتی تا asOf نداشته باشد (کالای تازه، یا فقط ADJUSTMENT/
 * خروج تا امروز)، نتیجه `null` است — همان رفتار امروزِ کارت (سند کارت: «یک شمارش بدون
 * تاریخچهٔ ورودی باقیمت unitCost=null می‌دهد»). این شامل حالت مرزی‌ای هم می‌شود که
 * valueStockAt خودش به‌عمد به آن می‌رسد: اگر Σqty فعلی کالا دقیقاً صفر باشد (مثلاً کالا
 * قبلاً تا صفر فروخته شده)، آن کالا حتی وارد نقشهٔ per-product هم نمی‌شود (قبل از محاسبهٔ
 * میانگین `continue` می‌خورد — valuation.ts) و نتیجه همچنان `null` می‌شود، حتی اگر
 * تاریخچهٔ ورودی باقیمت داشته باشد. این رفتار خودِ valueStockAt است که این کارت اجازهٔ
 * ویرایشش را ندارد (کارت جداگانه‌ای روی averaging در راه است)، نه چیزی که اینجا ساخته شد.
 */
export async function resolveCountAdjustmentUnitCost(
  tx: Tx,
  organizationId: string,
  productId: string,
  asOf: Date,
): Promise<number | null> {
  const moves = await tx.stockMove.findMany({
    where: { organizationId, productId, createdAt: { lte: asOf } },
    select: { productId: true, qty: true, unitCost: true, createdAt: true },
  })
  const valuation = valueStockAt(moves, asOf)
  return valuation.lines.find((line) => line.productId === productId)?.unitCost ?? null
}

export interface OpenStockCountDiscrepancyInput {
  organizationId: string
  productId: string
  /** علامت‌دار، قرارداد ق۲: مثبت = کسری (سیستم بیشتر از شمارش بود)، منفی = اضافه
   * (شمارش بیشتر از سیستم بود) — دقیقاً عکسِ AdjustmentDiff.qty که route.ts از
   * computeAdjustment می‌گیرد؛ فراخوان باید `-diff.qty` را بدهد، نه `diff.qty`. */
  qty: number
  /** موجودی سیستمی لحظهٔ کشف — همان systemQty که route.ts برای محاسبهٔ diff خواند */
  systemQtyAtDiscovery: number | null
  /** حرکت اصلاحی همین شمارش، اگر شناسه‌اش موجود باشد؛ وگرنه null و کارت ۰۷ پر می‌کند
   * (پایین‌تر در فایل توضیح داده شده چرا اینجا همیشه null می‌رسد) */
  stockMoveId: string | null
  createdById: string
}

/**
 * یک ردیف دفتر مغایرت با source=STOCK_COUNT می‌سازد. فراخوان مسئول شرط
 * `hasDifference` است (در route.ts، همان‌جا که diff ساخته می‌شود) — این تابع خودش
 * چک نمی‌کند qty صفر نباشد چون CHECK دیتابیس (`qty <> 0`) ناوردای واقعی است و فراخوانی
 * با qty=0 باید همان‌جا که diff ساخته می‌شود رد شود، نه اینکه این تابع آن را بلعد.
 *
 * 🔴 `stockMoveId` همیشه از فراخوان همین کارت `null` می‌رسد: `applyStockMove`
 * (apps/bazaar/lib/inventory/apply-stock-move.ts) فقط stockQty تازه را برمی‌گرداند، نه
 * شناسهٔ ردیف StockMove ساخته‌شده، و آن فایل مال این کارت نیست (جدول مالکیت PACK —
 * owned paths کارت ۰۶ فقط همین فایل + route.ts شمارش است). پس گزینهٔ «بدون تغییر رفتار
 * فراخوان‌های موجود» عملاً ممکن نیست؛ طبق متن خودِ کارت، لینک حرکت را کارت ۰۷ (resolver)
 * بعداً پر می‌کند. ستون فقط برای همین حالت nullable است (schema.prisma، بدون @relation،
 * فقط لینک ممیزی).
 */
export async function openStockCountDiscrepancy(
  tx: Tx,
  input: OpenStockCountDiscrepancyInput,
): Promise<{ id: string }> {
  return tx.inventoryDiscrepancy.create({
    data: {
      organizationId: input.organizationId,
      productId: input.productId,
      source: 'STOCK_COUNT',
      productionInputId: null,
      qty: input.qty,
      systemQtyAtDiscovery: input.systemQtyAtDiscovery,
      status: 'OPEN',
      stockMoveId: input.stockMoveId,
      createdById: input.createdById,
    },
    select: { id: true },
  })
}
