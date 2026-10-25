// فاز ۱۹ کارت ۱۰ (سند docs/bazaar/features/inventory-discrepancy.md §۱، §۵ پ۳؛
// تصمیم‌های پک ق۴/ق۸/ق۱۰؛ OQ-7 = ج — PACK.md ۱۴۰۵/۰۸/۰۱): نتیجهٔ بررسی «اشانتیون
// تأمین‌کننده» — «جنس بیشتر از فاکتور آمده و هیچ‌وقت ثبت نشده» (سند §۱). قلم اشانتیون
// با قیمت ۰ روی همان فاکتور خریدِ تأییدشده‌ای که کالای کسری از آن آمده ثبت می‌شود، و
// سیستم بهایش را با میانگین‌گیری از کل گردش حساب می‌کند (۰۴، §۵ پ۳).
//
// 🔴 شکاف واقعی در قرارداد کارت ۰۷، باید در گزارش این کارت به مدیر گفته شود — این فایل
// آن را ویرایش نکرده، resolve-discrepancy.ts دست‌نخورده می‌ماند:
//
// `SupplierFreebiePayload` (resolve-discrepancy.ts) فقط `{ supplierId?: string | null }`
// است، و کامنت خودِ کارت ۰۷ می‌گوید supplierId «فقط برای یادداشت ممیزی حرکت است، لینک
// رسمی نیست». `DiscrepancyRecordSnapshot` هم هیچ ارجاعی به `PurchaseInvoice` ندارد
// (فقط id/organizationId/productId/qty/source/systemQtyAtDiscovery/productionInputId).
// پس هیچ راهی برای تعیین «کدام فاکتور تأییدشده» این قلم را بگیرد در دست نیست —
// نه از snapshot، نه از supplierId (یک تأمین‌کننده می‌تواند چند فاکتور تأییدشده برای
// همان کالا داشته باشد؛ حدس‌زدنِ «آخرین فاکتور» یک تصمیم کسب‌وکاری است که این کارت حق
// گرفتنش را ندارد — دقیقاً «تصمیمی که کارت گرفته را دوباره‌طراحی نکن» ولی اینجا اصلاً
// تصمیمی گرفته نشده).
//
// راه‌حل این فایل: `SupplierFreebieResolutionPayload` را **اینجا**، گسترش‌یافته از
// `SupplierFreebiePayload`، با یک `purchaseInvoiceId: string` اجباری تعریف می‌کند و
// `resolveSupplierFreebie` را روی همین تایپ گسترش‌یافته صادر می‌کند — یعنی این امضا با
// `ResolutionKindHandler<SupplierFreebiePayload>` (قرارداد ۰۷) یکی نیست و تا وقتی آن
// فایل `purchaseInvoiceId` را به `SupplierFreebiePayload` و route.ts
// (`supplierFreebieBodySchema`) اضافه نکند، کارت ۱۱w نمی‌تواند این هندلر را مستقیم به
// registry وصل کند. تست پایین این تابع را مستقیم صدا می‌زند، نه از راه `resolveDiscrepancy`.
//
// 🔴 OQ-7 = ج (PACK.md): فاکتوری که قلم اشانتیون دارد باید هزینهٔ حمل/گمرکش را به نسبت
// **مقدار** سرشکن کند، نه netAmount. آن بازسرشکن داخل `replaceExpenseLines`/
// `reallocatePurchaseInvoiceExpenseLines` (lib/costing/expense-lines.ts، خارج از مسیرهای
// این کارت) اتفاق می‌افتد، نه اینجا — `recomputeLandedCost` (پایین) فقط Σ تخصیص‌های
// **موجود** را دوباره می‌خواند و هیچ‌وقت آن‌ها را دوباره تقسیم نمی‌کند
// (lib/costing/recompute-landed-cost.ts:22). پس فراخوانش اینجا، طبق سند خودِ کارت،
// باید **چیزی عوض نکند** و همین هم باید در تست ادعا شود، نه اصلاح شود. تغییر واقعی
// OQ-7 — دو جا: `replaceExpenseLines` (خط ~۱۹۸-۲۰۶) و
// `reallocatePurchaseInvoiceExpenseLines` (خط ~۲۴۶-۲۵۴) در expense-lines.ts باید وزن
// `splitProportional` را از `netAmount` به `qty` عوض کنند **فقط وقتی** دست‌کم یک قلم آن
// فاکتور `isFreebie: true` دارد؛ بقیهٔ فاکتورها همان وزن `netAmount` می‌مانند — این فایل
// آن را نمی‌سازد چون expense-lines.ts مال هیچ کارت موج ۴ نیست.
//
// 🔴 `Product.purchasePrice`/`currentUnitCost` عمداً دست‌نخورده می‌مانند — سند کارت:
// نوشتن بهای صفر در آن دو ستون به صندوق/تولید می‌گوید «این کالا رایگان است»، که غلط است؛
// بهای واقعی کالا همان میانگین موزونی است که `valueStockAt` از دفتر بازمی‌سازد.
//
// 🔴 `apply-stock-move.ts` (خارج از مسیرهای این کارت) فقط `stockQty` تازه را برمی‌گرداند،
// نه شناسهٔ ردیف `StockMove` ساخته‌شده، و پارامتر `inventoryDiscrepancyId` هم ندارد —
// دقیقاً همان شکافی که کارت ۰۶ (count-discrepancy.ts) و تست خودِ کارت ۰۷
// (resolve-discrepancy.test.ts) با آن روبرو شده‌اند. همان الگو اینجا تکرار می‌شود:
// حرکت را با applyStockMove بساز (ق۸ — تنها راه مجاز)، بعد با یک یادداشتِ محدودِ-به-همین-
// مغایرت (freebieNote) درون همان تراکنش دوباره پیدایش کن و `inventoryDiscrepancyId` را
// روی آن بنویس.
import type { Prisma } from '@prisma/bazaar-client'
import { recomputeLandedCost } from '@/lib/costing/recompute-landed-cost'
import { applyStockMove } from './apply-stock-move'
import type { ResolutionContext, ResolutionEffectResult, SupplierFreebiePayload } from './resolve-discrepancy'

type Tx = Prisma.TransactionClient

/**
 * گسترش `SupplierFreebiePayload` (resolve-discrepancy.ts، کارت ۰۷) با فیلدی که آن
 * قرارداد کم دارد — شرح کامل در کامنت سر فایل. `supplierId` از والد به ارث می‌رسد و
 * همچنان فقط یادداشت ممیزی حرکت است، نه لینک.
 */
export interface SupplierFreebieResolutionPayload extends SupplierFreebiePayload {
  /** فاکتور خرید **تأییدشده**ای که کالای کسری از آن آمده — قلم اشانتیون همین‌جا ضمیمه می‌شود. */
  purchaseInvoiceId: string
}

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

/**
 * `ResolutionKindHandler<SupplierFreebieResolutionPayload>` (دقیقاً همان امضای دو-آرگومانی
 * کارت ۰۷، روی تایپ گسترش‌یافتهٔ این فایل — کامنت سر فایل می‌گوید چرا با رجیستری ۰۷
 * دقیقاً یکی نیست). باید داخل همان `$transaction`ِ `resolveDiscrepancy` صدا زده شود.
 */
export async function resolveSupplierFreebie(
  tx: Tx,
  ctx: ResolutionContext<SupplierFreebieResolutionPayload>,
): Promise<ResolutionEffectResult> {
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

  // سند کارت: این فراخوان باید چیزی عوض نکند (توضیح کامل در کامنت سر فایل — OQ-7).
  // همهٔ اقلام همین فاکتور را می‌دهیم، نه فقط قلم تازه، تا اگر روزی expense-lines.ts
  // بازسرشکنی کرد این خط به‌خودیِ‌خود درست عمل کند، بدون آنکه کسی یادش بیاید لیست را
  // اینجا هم به‌روز کند.
  const siblingItems = await tx.purchaseInvoiceItem.findMany({
    where: { purchaseInvoiceId: invoice.id },
    select: { id: true },
  })
  await recomputeLandedCost(tx, siblingItems.map((i) => i.id))

  // ق۸: حرکت انبار فقط از applyStockMove می‌گذرد. ق۱۰: unitCost صریحاً ۰ (بهای
  // شناخته‌شده)، نه null (بهای ناشناخته) — یک رسید ۰ فقط میانگین را پایین می‌کشد
  // (valuation.ts)، کل موجودی را صفر نمی‌کند.
  const freebieNote = `اشانتیون تأمین‌کننده — ردیف مغایرت ${discrepancy.id}`
  await applyStockMove(tx, {
    organizationId: discrepancy.organizationId,
    productId: discrepancy.productId,
    type: 'ADJUSTMENT',
    qty: freebieQty,
    unitCost: 0,
    purchaseInvoiceId: invoice.id,
    note: freebieNote,
    createdById: actorId,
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

  void item.id // قلم ساخته شد و کافی است؛ این تابع شناسهٔ خودِ قلم فاکتور را برنمی‌گرداند
  // (ResolutionEffectResult سه لینک دارد: stockMove/expenseDoc/purchaseInvoice — سند کارت ۰۷).

  return { stockMoveId: move.id, purchaseInvoiceId: invoice.id }
}
