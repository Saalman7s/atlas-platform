// فاز ۱۹ کارت ۱۰ (سند docs/bazaar/features/inventory-discrepancy.md §۱، §۵ پ۳؛
// تصمیم‌های پک ق۴/ق۸/ق۱۰؛ OQ-7 = ج — PACK.md ۱۴۰۵/۰۸/۰۱) + کارت ۱۰c (بازسرشکن پس از
// نتیجه): نتیجهٔ بررسی «اشانتیون تأمین‌کننده» — «جنس بیشتر از فاکتور آمده و هیچ‌وقت
// ثبت نشده» (سند §۱). قلم اشانتیون با قیمت ۰ روی همان فاکتور خریدِ تأییدشده‌ای که کالای
// کسری از آن آمده ثبت می‌شود، و سیستم بهایش را با میانگین‌گیری از کل گردش حساب می‌کند
// (۰۴، §۵ پ۳).
//
// `SupplierFreebiePayload` (resolve-discrepancy.ts، کارت ۱۱w) از قبل `purchaseInvoiceId:
// string` اجباری دارد — کارت ۱۰ این فیلد را لازم داشت و کارت ۱۱w آن را مستقیم به تایپ ۰۷
// اضافه کرد تا تایپ محلی این فایل زائد شود (دیدن تاریخچه: `git log -p` همین فایل در
// کامیت ۶۸۵۹۳۴۸۹ برای توضیح کامل چرا snapshot/supplierId کافی نبودند). پس اینجا دیگر
// adapter/گسترش جدا لازم نیست — `resolveSupplierFreebie` مستقیم `ResolutionKindHandler
// <SupplierFreebiePayload>` است و بدون تبدیل در registry (resolve-discrepancy.ts) جا
// می‌گیرد.
//
// 🔴 OQ-7 = ج (PACK.md): فاکتوری که قلم اشانتیون دارد باید هزینهٔ حمل/گمرکش را به نسبت
// **مقدار** سرشکن کند، نه netAmount — `expenseSplitWeights` در lib/costing/
// expense-lines.ts (کارت ۱۰b) همین قاعده را در هر دو مسیر سرشکن پیاده کرده. کارت ۱۰
// فقط `recomputeLandedCost` را صدا می‌زد که هیچ‌وقت تخصیص‌های موجود را دوباره تقسیم
// نمی‌کند (lib/costing/recompute-landed-cost.ts:۱۳) — یعنی مسیر تنها جایی که فاکتورِ
// حاوی اشانتیون *ساخته* می‌شود هیچ‌وقت پاسخ ۰۴ را واقعاً اجرا نمی‌کرد: اشانتیون همیشه
// `landedUnitCost = 0` می‌ماند و قلم پرداختی هم سهم netAmount-محور قبلی را حفظ می‌کرد.
//
// کارت ۱۰c این شکاف را می‌بندد: بعد از ساخت قلم اشانتیون، همان تراکنش
// `reallocatePurchaseInvoiceExpenseLines` (lib/costing/expense-lines.ts) را روی همین
// فاکتور صدا می‌زند — آن تابع خودش `recomputeLandedCost` را هم در انتها صدا می‌زند، پس
// فراخوان مستقیم قبلی این فایل به `recomputeLandedCost` حذف شد (تکراری/قدیمی بود).
// اگر فاکتور هیچ `ExpenseDoc`ای نداشته باشد، آن تابع زود برمی‌گردد و فقط بها را بدون
// تغییر بازمحاسبه می‌کند — یعنی «بدون حمل، چیزی برای تقسیم نیست» درست همان رفتار قبلی
// (اشانتیون صفر) را بی هیچ کد جدا نتیجه می‌دهد.
//
// 🔴 StockMove.unitCost اشانتیون: `applyStockMove` دیگر عدد `0` را هاردکد نمی‌کند —
// بعد از بازسرشکن، `landedUnitCost` تازهٔ همان قلم را دوباره می‌خواند و همان را به‌عنوان
// unitCost حرکت انبار می‌نویسد. دلیل، با الگوی خودِ کدبیس: `.../purchase-invoices/[id]/
// confirm/route.ts` (خط ~۷۹) دقیقاً همین قاعده را دارد — «تمام‌شده = هر چه در لحظهٔ ثبت
// این حرکت شناخته است»، و کاردکس بعداً هیچ‌وقت بازنویسی نمی‌شود، چون میانگین موزونِ
// **دوره‌ای** (بند ۴-۳) دقیقاً برای همین انتخاب شده، نه عدد جاری. اینجا، در لحظهٔ ثبتِ
// همین حرکت، حمل/گمرکِ فاکتور از قبل موجود است و با همین فراخوان بازسرشکن می‌شود — پس
// «شناخته‌شده در لحظهٔ ثبت» برای اشانتیون دیگر صفر نیست، سهمِ آن از حمل است (اگر فاکتور
// حملی داشته باشد). با فاکتور بدون حمل، سهم همچنان صفر است و چیزی در رفتار قبلی عوض
// نمی‌شود. ق۱۰ (پایین‌تر) دست‌نخورده می‌ماند: عدد همچنان **صریح** است (۰ وقتی بدون حمل)
// نه `null` — فقط منبع عدد از «هاردکد» به «خوانده‌شده از قلم بعد از بازسرشکن» عوض شده.
//
// 🔴 `Product.purchasePrice`/`currentUnitCost` عمداً دست‌نخورده می‌مانند — سند کارت:
// نوشتن بهای صفر در آن دو ستون به صندوق/تولید می‌گوید «این کالا رایگان است»، که غلط است؛
// بهای واقعی کالا همان میانگین موزونی است که `valueStockAt` از دفتر بازمی‌سازد.
//
// 🔴 کارت 22c (۰۴ ۱۴۰۵/۰۸/۰۴، BZR-M26 — تصمیم ۱): روی یک ردیف STOCK_COUNT، شمارش
// (`app/api/inventory/count/route.ts`، کارت ۰۶) از قبل یک ADJUSTMENT نوشته که موجودی
// را به رقم شمارش‌شده رساند — این فایل تا پیش از این کارت بدون قید source یک ADJUSTMENT
// *دوم* `+freebieQty` می‌نوشت، یعنی موجودی دوبار بالا می‌رفت (طعم‌دهنده شمارش‌شده ۰ →
// ۸۰، به‌جای ماندن روی ۰؛ کارت 22c: «حل مغایرت هرگز مقدار موجودی را عوض نمی‌کند»). ولی
// بهای اشانتیون (صفر یا سهم حمل پس از بازسرشکن) باید همچنان وارد میانگین موزون دفتر
// شود — رسیدی با بهای واقعی واقعاً اتفاق افتاده. راه‌حل: برای STOCK_COUNT، بعد از حرکت
// ورودی معمولی، یک ADJUSTMENT خنثی‌کنندهٔ معادل (`-freebieQty`) هم نوشته می‌شود — Σqty
// این دو حرکت صفر است (موجودی همان رقم شمارش‌شدهٔ قبلی می‌ماند)، ولی ورودیِ باقیمت اول
// در دفتر باقی است و `movingAverageCostAt` همچنان آن را می‌بیند (تابع از حرکت‌های
// qty<0 هیچ بهایی نمی‌خواند، پس خنثی‌کننده میانگین را دست‌نمی‌زند). روی PRODUCTION_SHORTAGE
// (تصمیم ۲: «موجودی نباید منفی‌تر شود») خودِ `+freebieQty` از قبل همان بالابردنی است
// که آن تصمیم می‌خواهد — خنثی‌کننده لازم نیست؛ freebieQty برای این source همیشه برابر
// خودِ discrepancy.qty است (قدرمطلق مقدار مثبت تغییری نمی‌کند).
//
// 🔴 `apply-stock-move.ts` (خارج از مسیرهای این کارت) فقط `stockQty` تازه را برمی‌گرداند،
// نه شناسهٔ ردیف `StockMove` ساخته‌شده، و پارامتر `inventoryDiscrepancyId` هم ندارد —
// دقیقاً همان شکافی که کارت ۰۶ (count-discrepancy.ts) و تست خودِ کارت ۰۷
// (resolve-discrepancy.test.ts) با آن روبرو شده‌اند. همان الگو اینجا تکرار می‌شود:
// حرکت را با applyStockMove بساز (ق۸ — تنها راه مجاز)، بعد با یک یادداشتِ محدودِ-به-همین-
// مغایرت (freebieNote) درون همان تراکنش دوباره پیدایش کن و `inventoryDiscrepancyId` را
// روی آن بنویس.
import type { Tx } from '@/lib/db'
import { reallocatePurchaseInvoiceExpenseLines } from '@/lib/costing/expense-lines'
import { applyStockMove } from './apply-stock-move'
import type { ResolutionContext, ResolutionEffectResult, ResolutionKindHandler, SupplierFreebiePayload } from './resolve-discrepancy'


export class SupplierFreebieInvoiceNotFoundError extends Error {
  constructor(public readonly purchaseInvoiceId: string) {
    super(`SUPPLIER_FREEBIE_INVOICE_NOT_FOUND:${purchaseInvoiceId}`)
  }
}

/** پ۴/ق۶ سند: این مسیر یک الحاق محدود روی فاکتور از-پیش-تأییدشده است، نه ساخت/ویرایش
 *  یک پیش‌نویس — یک فاکتور DRAFT از راه PATCH معمولی ویرایش می‌شود، نه این مسیر. */
export class SupplierFreebieInvoiceNotConfirmedError extends Error {
  constructor(public readonly purchaseInvoiceId: string) {
    super(`SUPPLIER_FREEBIE_INVOICE_NOT_CONFIRMED:${purchaseInvoiceId}`)
  }
}

/** CHECK دیتابیس `qty <> 0` ناوردای ردیف مغایرت است، ولی مقدار اشانتیون باید **مثبت**
 *  باشد (مقدار فیزیکی یک قلم فاکتور) — قدرمطلق گرفته می‌شود (پایین)؛ این فقط دفاع
 *  دومِ qty=0 است که عملاً رخ نمی‌دهد. */
export class SupplierFreebieQtyError extends Error {
  constructor() {
    super('SUPPLIER_FREEBIE_QTY_NOT_POSITIVE')
  }
}

/** باید داخل همان `$transaction`ِ `resolveDiscrepancy` صدا زده شود. */
export const resolveSupplierFreebie: ResolutionKindHandler<SupplierFreebiePayload> = async (
  tx: Tx,
  ctx: ResolutionContext<SupplierFreebiePayload>,
): Promise<ResolutionEffectResult> => {
  const { discrepancy, payload, actorId } = ctx

  // مقدار اشانتیون: قدرمطلق qty مغایرت — «کمبود تولید» همیشه مثبت است (شرط
  // shortageQty<=0 در open-discrepancy.ts اصلاً ردیفی نمی‌سازد)، ولی اگر این نوع نتیجه
  // روی یک ردیف STOCK_COUNT با علامت منفی (اضافهٔ شمارش) هم به کار رود، قدرمطلق همان
  // «چند واحد کالای رایگان» درست را می‌دهد، نه علامت خام ستون.
  const freebieQty = Math.abs(discrepancy.qty)
  if (freebieQty <= 0) throw new SupplierFreebieQtyError()

  const invoice = await tx.purchaseInvoice.findFirst({
    where: { id: payload.purchaseInvoiceId, organizationId: discrepancy.organizationId },
    select: { id: true, status: true },
  })
  if (!invoice) throw new SupplierFreebieInvoiceNotFoundError(payload.purchaseInvoiceId)
  if (invoice.status !== 'CONFIRMED') throw new SupplierFreebieInvoiceNotConfirmedError(payload.purchaseInvoiceId)

  // الحاق محدود — `subtotal`/`total`/`status`/`confirmedAt` فاکتور دست‌نخورده می‌مانند
  // (سند کارت: اشانتیون مجانی است، پس مانده نباید تکان بخورد — ق۷). amount/netAmount/
  // discountAmount صریحاً ۰، نه مشتق.
  const item = await tx.purchaseInvoiceItem.create({
    data: {
      purchaseInvoiceId: invoice.id,
      productId: discrepancy.productId,
      qty: freebieQty,
      unitPrice: 0,
      amount: 0,
      discountAmount: 0,
      netAmount: 0,
      isFreebie: true,
    },
    select: { id: true },
  })

  // OQ-7 = ج: اقلام این فاکتور الان یک `isFreebie: true` دارند، پس `expenseSplitWeights`
  // (expense-lines.ts) از netAmount به qty سوئیچ می‌کند و حمل/گمرکِ موجود را به نسبت
  // مقدار دوباره بین قلم پرداختی و اشانتیون تقسیم می‌کند — بدون حمل، زود برمی‌گردد و
  // فقط بها را (بدون تغییر) بازمحاسبه می‌کند.
  await reallocatePurchaseInvoiceExpenseLines(tx, {
    organizationId: discrepancy.organizationId,
    purchaseInvoiceId: invoice.id,
  })

  // بالا توضیح داد چرا: unitCost حرکت انبار «شناخته‌شده در لحظهٔ ثبت» است، و این لحظه
  // *بعد از* بازسرشکن است، پس landedUnitCost تازهٔ خودِ قلم اشانتیون خوانده می‌شود، نه
  // صفر هاردکد.
  const freebieAfterSplit = await tx.purchaseInvoiceItem.findUniqueOrThrow({
    where: { id: item.id },
    select: { landedUnitCost: true },
  })

  // ق۸: حرکت انبار فقط از applyStockMove می‌گذرد. ق۱۰: unitCost صریحاً عدد شناخته‌شده
  // (هیچ‌وقت null) — یک رسید با بهای ۰ فقط میانگین را پایین می‌کشد (valuation.ts)، کل
  // موجودی را صفر نمی‌کند؛ با حمل، همان قاعده با عددی غیر صفر.
  const freebieNote = `اشانتیون تأمین‌کننده — ردیف مغایرت ${discrepancy.id}`
  await applyStockMove(tx, {
    organizationId: discrepancy.organizationId,
    productId: discrepancy.productId,
    type: 'ADJUSTMENT',
    qty: freebieQty,
    unitCost: freebieAfterSplit.landedUnitCost,
    purchaseInvoiceId: invoice.id,
    note: freebieNote,
    createdById: actorId,
    // فاز ۲۷ کارت ۲۲: همان پارتیِ ردیف مغایرت — هیچ ماژول نوع نتیجه پارتی دیگری انتخاب
    // نمی‌کند.
    batchId: discrepancy.batchId ?? null,
  })

  // apply-stock-move.ts شناسهٔ ردیف تازه را برنمی‌گرداند و `inventoryDiscrepancyId` هم
  // نمی‌پذیرد (کامنت سر فایل) — دوباره‌خوانی با یادداشتِ محدود-به-همین-مغایرت، درون
  // همان تراکنش (الگوی دقیقاً هم‌شکل fakeWastageHandler در resolve-discrepancy.test.ts).
  const move = await tx.stockMove.findFirstOrThrow({
    where: {
      organizationId: discrepancy.organizationId,
      productId: discrepancy.productId,
      note: freebieNote,
    },
    orderBy: { createdAt: 'desc' },
    select: { id: true },
  })
  await tx.stockMove.update({
    where: { id: move.id },
    data: { inventoryDiscrepancyId: discrepancy.id },
  })

  // کارت 22c تصمیم ۱ (کامنت سر فایل): روی STOCK_COUNT، همین مقدار را با یک ADJUSTMENT
  // خنثی‌کننده پس می‌دهیم — شمارش از قبل موجودی را به رقم واقعی رسانده بود؛ بهای
  // اشانتیون بالا در دفتر ماند (movingAverageCostAt از حرکت منفی هیچ بهایی نمی‌خواند)،
  // فقط Σqty این دو حرکت صفر است.
  if (discrepancy.source === 'STOCK_COUNT') {
    const offsetNote = `اشانتیون تأمین‌کننده — خنثی‌سازی اثر موجودیِ شمارش، ردیف مغایرت ${discrepancy.id}`
    await applyStockMove(tx, {
      organizationId: discrepancy.organizationId,
      productId: discrepancy.productId,
      type: 'ADJUSTMENT',
      qty: -freebieQty,
      note: offsetNote,
      createdById: actorId,
      // همان پارتی — این حرکت خنثی‌کننده هم روی همان پارتیِ ردیف مغایرت می‌نشیند، نه
      // «بدون پارتی»، وگرنه Σqty همان پارتی دیگر صفر نمی‌شد.
      batchId: discrepancy.batchId ?? null,
    })
    const offsetMove = await tx.stockMove.findFirstOrThrow({
      where: { organizationId: discrepancy.organizationId, productId: discrepancy.productId, note: offsetNote },
      orderBy: { createdAt: 'desc' },
      select: { id: true },
    })
    await tx.stockMove.update({ where: { id: offsetMove.id }, data: { inventoryDiscrepancyId: discrepancy.id } })
  }

  void item.id // قلم ساخته شد و کافی است؛ این تابع شناسهٔ خودِ قلم فاکتور را برنمی‌گرداند
  // (ResolutionEffectResult سه لینک دارد: stockMove/expenseDoc/purchaseInvoice — سند کارت ۰۷).

  return { stockMoveId: move.id, purchaseInvoiceId: invoice.id }
}
