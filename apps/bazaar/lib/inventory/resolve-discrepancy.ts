// فاز ۱۹ کارت ۰۷ (سند docs/bazaar/features/inventory-discrepancy.md §۲-۳ تیرهٔ دوم،
// §۵ پ۲/پ۷/پ۹؛ تصمیم‌های پک ق۳/ق۷/ق۸/ق۹): هسته‌ی ثبت نتیجهٔ یک ردیف دفتر مغایرت.
//
// الگو: apps/bazaar/app/api/production-orders/[id]/confirm/route.ts:63-168 —
// خوانش بیرون از تراکنش، assertPeriodOpen اول هر چیز داخل تراکنش، سپس قفل خوش‌بینانهٔ
// updateMany روی status، سپس اثرها، سپس یک catch به‌ازای هر خطای نام‌دار. اینجا ستون
// قفل‌شونده status: 'OPEN' → 'RESOLVED' است، نه 'DRAFT' → 'CONFIRMED'.
//
// 🔴 یک حکم، فقط یک بار اعمال می‌شود. updateMany با شرط status: 'OPEN' تنها چیزی است
// که این را امن می‌کند: دو ADMIN که هم‌زمان همین ردیف را می‌بندند، هر دو از همان خوانشِ
// بیرون از تراکنش شروع می‌کنند، ولی فقط یکی claimed.count === 1 می‌گیرد — آن یکی اثر
// می‌سازد (StockMove/ExpenseDoc/PurchaseInvoice)، بازنده هیچ ردیفی نمی‌نویسد و
// DiscrepancyAlreadyResolvedError می‌گیرد (۴۰۹ «این مغایرت قبلاً بررسی شده است» در
// route). تست رقابت پایین همین را روی دیتابیس واقعی می‌سنجد، نه mock.
//
// ⚠️ ق۳: مغایرت ستون تاریخ رویداد ندارد (مثل StockMove، schema.prisma:992-1014) —
// دورهٔ اصلاح همان لحظهٔ نوشتن است. `now` همین‌جا، به‌عنوان نخستین دستور تابع، یک‌بار
// گرفته می‌شود و هم به assertPeriodOpen هم به resolvedAt می‌رود — هیچ خوانش دومی از
// Date.now() در طول این تابع نیست.
//
// ⚠️ ق۸: حرکت انبار فقط از apply-stock-move.ts::applyStockMove می‌گذرد. یک ماژول نوع
// نتیجه که مستقیماً tx.stockMove.create صدا بزند باگ است — Product.stockQty cache
// بی‌خبر می‌ماند (applyStockMove خودش توضیح می‌دهد چرا: UPDATE اتمیک، نه خواندن-و-نوشتن).
//
// ⚠️ این مسیر فقط دورهٔ باز را می‌پذیرد (پ۹ گزینهٔ «رد با ۴۰۹»، نه گزینهٔ منتخب ۰۴ هنوز).
// انتخاب در لحظه بین «دورهٔ جاری» و «بازگشایی» کار کارت ۱۳ است (OQ-4 = ج، PACK.md) و آن
// کارت همین فایل route.ts را دوباره صاحب می‌شود؛ این‌جا رد با پیام assertPeriodOpen کافی
// و درست است — همان پاسخی که چهار مسیر دیگر (فاکتور، تولید، هزینه، پرداخت) می‌دهند.
//
// ── دیسپچر پنج نوع نتیجه (پ۲ ب) ──────────────────────────────────────────────
//
// کارت‌های ۰۸–۱۲ هرکدام یک ماژول جدا می‌سازند (resolve-wastage.ts و مانند آن) که این
// امضا را پیاده می‌کنند:
//
//     type ResolutionKindHandler<P> = (tx, ctx: ResolutionContext<P>) => Promise<ResolutionEffectResult>
//
// 🔴 **شکاف واقعی، نه فرضی**: جدول مالکیت PACK.md فایل‌های کارت‌های ۰۸–۱۲ را فقط
// lib/inventory/resolve-<kind>.ts می‌داند؛ این فایل (resolve-discrepancy.ts) و
// route.ts (تا پیش از بازمالکیت کارت ۱۳) در فهرست مسیرهای هیچ‌کدام از ۰۸–۱۲ نیست. پس
// آن پنج فایل هنوز وجود ندارند و این فایل نمی‌تواند همین امروز از آن‌ها import کند.
// راه‌حل: یک registry کاملاً کلید‌دار (`KindHandlerRegistry`، هر پنج کلید اجباری —
// نبودن یک کلید خودش خطای کامپایل است) که با مقدار پیش‌فرض «پیاده‌سازی نشده» پر می‌شود،
// به‌علاوهٔ `registerResolutionKindHandler` برای جای‌گذاری یک پیاده‌سازی واقعی. دیسپچر
// (`runKindHandler`) خودش یک `switch` جامع روی enum است، بدون `default` — با
// `strict: true` (بدون نیاز به noImplicitReturns، سنجیده با tsc مستقیم) افزودن
// عضو ششم به enum بدون افزودن case همین‌جا خطای کامپایل TS2366 می‌دهد، دقیقاً خواستهٔ
// کارت. امضای صادرشدهٔ `resolveDiscrepancy(tx, input)` دقیقاً همان دو-آرگومانی سند کارت
// می‌ماند؛ registry یک جزء داخلی است، نه آرگومان سوم.
//
// وقتی کارت‌های ۰۸–۱۲ فایل خودشان را ساختند، یک‌خطی می‌شوند: در پایین همین فایل،
// `registerResolutionKindHandler('WASTAGE', resolveWastage)` (برای مثال) به‌جای
// placeholder. هر کارت فقط خطِ خودش را عوض می‌کند؛ پنج کارت پنج خطِ متفاوت‌اند، تصادمی
// نیست. این خط باید در گزارش این کارت به مدیر گفته شود تا جدول مالکیت PACK.md یا
// به‌روز شود یا صریحاً تأیید شود — خودِ من این فایل را مالک تنها کارت ۰۷ می‌دانم.
import type { $Enums, Prisma } from '@prisma/bazaar-client'
import { assertPeriodOpen } from '@/lib/periods/closed-period-guard'

type Tx = Prisma.TransactionClient
export type DiscrepancyResolutionKind = $Enums.DiscrepancyResolutionKind

// ─────────────────────────────────────────────────────────────────────────────
// payload به‌ازای هر نوع — discriminated روی kind (سند کارت). فیلدهای هر payload از
// روی سند/تصمیم‌های پک گرفته شده‌اند؛ افزودن فیلد تازه بعداً هزینه‌اش صفر است (payload
// فقط گسترش می‌یابد)، فقط حذف/تغییرنام یک فیلد موجود هزینه دارد.
// ─────────────────────────────────────────────────────────────────────────────

/** پ۱۱: ضایعات. مقدار/کالا از خودِ ردیف مغایرت می‌آید، بهای واحد از میانگین موزون
 *  (ق۸/OQ-1) — این payload عمداً چیزی اضافه نمی‌خواهد. */
export type WastagePayload = Record<string, never>

/** پ۵ ب: اصلاح فرمول. جایگزینی کامل ورودی‌های همان Recipe — همان الگوی Cascade
 *  RecipeInput (schema.prisma:1360-1372: ویرایش فرمول ورودی‌هایش را جایگزین می‌کند). */
export interface RecipeInaccuratePayload {
  recipeId: string
  inputs: { productId: string; qty: number }[]
}

/** پ۳/OQ-7: اشانتیون تأمین‌کننده — رسید ورودی با بهای صفر، جذب‌شده در میانگین موزون
 *  کل گردش (ق۱۰: صفر یک بهای شناخته‌شده است، نه null). supplierId فقط برای یادداشت
 *  ممیزی حرکت، لینک رسمی نیست. */
export interface SupplierFreebiePayload {
  supplierId?: string | null
}

/** پ۱۲: خرید ثبت‌نشده — از همان صفحه یک فاکتور خرید تأییدشده ساخته می‌شود. qty از
 *  ردیف مغایرت می‌آید (علامت‌دار، اضافه‌ی کشف‌شده)؛ amount مبلغ واقعی پرداختی است. */
export interface UnrecordedPurchasePayload {
  supplierId: string
  amount: number
  invoiceDate?: string | null
}

/** پ۴ الف/OQ-3 الف — فقط مسیر دورهٔ باز. اصلاح همان فاکتور و اسناد وابستهٔ همان قلم
 *  (qty/amount/netAmount + landedUnitCost + حرکت PURCHASE همان قلم + total فاکتور،
 *  ق۶). مسیر دورهٔ بسته (پ۴ ب) کار کارت ۱۳ است. */
export interface PurchaseInvoiceErrorPayload {
  purchaseInvoiceId: string
  purchaseInvoiceItemId: string
  correctedQty: number
}

interface ResolveDiscrepancyInputBase {
  discrepancyId: string
  organizationId: string
  actorId: string
  note: string
}

export type ResolveDiscrepancyInput =
  | (ResolveDiscrepancyInputBase & { kind: 'WASTAGE'; payload: WastagePayload })
  | (ResolveDiscrepancyInputBase & { kind: 'RECIPE_INACCURATE'; payload: RecipeInaccuratePayload })
  | (ResolveDiscrepancyInputBase & { kind: 'SUPPLIER_FREEBIE'; payload: SupplierFreebiePayload })
  | (ResolveDiscrepancyInputBase & { kind: 'UNRECORDED_PURCHASE'; payload: UnrecordedPurchasePayload })
  | (ResolveDiscrepancyInputBase & { kind: 'PURCHASE_INVOICE_ERROR'; payload: PurchaseInvoiceErrorPayload })

/** هر سه عمداً اختیاری — کارت ۰۱ هیچ CHECK ای اجبار نمی‌کند دقیقاً کدام پر باشد
 *  (سنجیده، migration.sql فقط resolutionKind/resolvedAt/resolvedById را اجبار
 *  می‌کند)، پس `resolveDiscrepancy` خودش پایین یک گارد اضافه می‌گذارد: دست‌کم یکی
 *  باید پر باشد وگرنه نتیجه بی‌اثر و ممیزی‌ناپذیر است. */
export interface ResolutionEffectResult {
  stockMoveId?: string | null
  expenseDocId?: string | null
  purchaseInvoiceId?: string | null
}

/** اسنپ‌شات ردیف مغایرت، همان چیزی که پیش از قفل خوش‌بینانه خوانده شده — هر ماژول نوع
 *  نتیجه قاعدتاً qty/productId را از همین‌جا می‌خواند، نه با خوانش دوباره (آن مقدار
 *  در لحظهٔ کشف اسنپ‌شات شده، سند بالای مدل در schema.prisma). */
export interface DiscrepancyRecordSnapshot {
  id: string
  organizationId: string
  productId: string
  qty: number
  source: $Enums.DiscrepancySource
  systemQtyAtDiscovery: number | null
  productionInputId: string | null
}

export interface ResolutionContext<P> {
  readonly discrepancy: DiscrepancyRecordSnapshot
  readonly actorId: string
  readonly note: string
  /** همان «الان» واحدی که assertPeriodOpen را گذراند (ق۳) — هیچ ماژول نوع نتیجه
   *  Date.now() دوباره نخواند. */
  readonly now: Date
  readonly payload: P
}

export type ResolutionKindHandler<P> = (tx: Tx, ctx: ResolutionContext<P>) => Promise<ResolutionEffectResult>

interface KindHandlerRegistry {
  WASTAGE: ResolutionKindHandler<WastagePayload>
  RECIPE_INACCURATE: ResolutionKindHandler<RecipeInaccuratePayload>
  SUPPLIER_FREEBIE: ResolutionKindHandler<SupplierFreebiePayload>
  UNRECORDED_PURCHASE: ResolutionKindHandler<UnrecordedPurchasePayload>
  PURCHASE_INVOICE_ERROR: ResolutionKindHandler<PurchaseInvoiceErrorPayload>
}

function notImplemented<P>(kind: DiscrepancyResolutionKind): ResolutionKindHandler<P> {
  return async () => {
    throw new Error(`RESOLUTION_KIND_NOT_IMPLEMENTED:${kind}`)
  }
}

// registry داخلی — کارت‌های ۰۸–۱۲ یک به یک placeholder خودشان را با import واقعی‌شان
// عوض می‌کنند (کامنت بالای فایل). نگه‌داشتن به‌صورت `let` + تابع setter، نه export مستقیم
// آبجکت، تا امکان جای‌گذاری تستی (پایین، برای تست رقابت) هم از همین مسیر عمومی بگذرد،
// نه یک API موازی فقط-برای-تست.
const handlers: KindHandlerRegistry = {
  WASTAGE: notImplemented('WASTAGE'),
  RECIPE_INACCURATE: notImplemented('RECIPE_INACCURATE'),
  SUPPLIER_FREEBIE: notImplemented('SUPPLIER_FREEBIE'),
  UNRECORDED_PURCHASE: notImplemented('UNRECORDED_PURCHASE'),
  PURCHASE_INVOICE_ERROR: notImplemented('PURCHASE_INVOICE_ERROR'),
}

/** محل واقعی اتصال ماژول‌های نوع نتیجه (کارت‌های ۰۸–۱۲) و محل تزریق دوبل تست. */
export function registerResolutionKindHandler<K extends DiscrepancyResolutionKind>(
  kind: K,
  handler: KindHandlerRegistry[K],
): void {
  handlers[kind] = handler
}

async function runKindHandler(tx: Tx, input: ResolveDiscrepancyInput, base: Omit<ResolutionContext<unknown>, 'payload'>): Promise<ResolutionEffectResult> {
  // 🔴 switch جامع روی enum، بدون default — عضو ششمی که اینجا case نگیرد زیر
  // strict:true یک خطای کامپایل TS2366 («Function lacks ending return statement»)
  // می‌دهد، سنجیده مستقیم با tsc روی این نسخهٔ TypeScript، نه حدس.
  switch (input.kind) {
    case 'WASTAGE':
      return handlers.WASTAGE(tx, { ...base, payload: input.payload })
    case 'RECIPE_INACCURATE':
      return handlers.RECIPE_INACCURATE(tx, { ...base, payload: input.payload })
    case 'SUPPLIER_FREEBIE':
      return handlers.SUPPLIER_FREEBIE(tx, { ...base, payload: input.payload })
    case 'UNRECORDED_PURCHASE':
      return handlers.UNRECORDED_PURCHASE(tx, { ...base, payload: input.payload })
    case 'PURCHASE_INVOICE_ERROR':
      return handlers.PURCHASE_INVOICE_ERROR(tx, { ...base, payload: input.payload })
  }
}

export class DiscrepancyNotFoundError extends Error {
  constructor(public readonly discrepancyId: string) {
    super(`DISCREPANCY_NOT_FOUND:${discrepancyId}`)
  }
}

/** بازندهٔ رقابت دقیقاً همین را می‌گیرد (۴۰۹ «این مغایرت قبلاً بررسی شده است» در route). */
export class DiscrepancyAlreadyResolvedError extends Error {
  constructor(public readonly discrepancyId: string) {
    super(`DISCREPANCY_ALREADY_RESOLVED:${discrepancyId}`)
  }
}

/** ماژول نوع نتیجه چیزی ممیزی‌پذیر برنگرداند — کارت ۰۱ این را با CHECK اجبار نمی‌کند
 *  (سنجیده)، پس این تابع خودش سدی سخت‌گیرتر از سند کارت می‌گذارد. */
export class DiscrepancyResolutionEffectMissingError extends Error {
  constructor(public readonly kind: DiscrepancyResolutionKind) {
    super(`RESOLUTION_EFFECT_MISSING:${kind}`)
  }
}

/** پ۲/سند کارت: «توضیح اصلاح اجباری است» برای هر پنج نوع، بی‌استثنا — همان الگوی
 *  adjustmentSubmitSchema در app/api/inventory/count/route.ts. zod در route.ts همین
 *  را رد می‌کند؛ این گارد دفاع دوم است تا هر فراخوان مستقیم تابع (مثلاً از کارت‌های
 *  آینده) هم نتواند از این الزام عبور کند. */
export class DiscrepancyResolutionNoteRequiredError extends Error {
  constructor() {
    super('RESOLUTION_NOTE_REQUIRED')
  }
}

export interface ResolveDiscrepancyResult {
  id: string
  stockMoveId: string | null
  expenseDocId: string | null
  purchaseInvoiceId: string | null
}

/**
 * باید داخل یک `$transaction` صدا زده شود (`tx`، نه `db`) — این تابع خودش کل بدنهٔ
 * تراکنش است، دقیقاً همان شکل `production-orders/[id]/confirm/route.ts:64-159`.
 *
 * ترتیب: assertPeriodOpen (اول) → خوانش ردیف (۴۰۴ اگر نبود/سازمان دیگری) → قفل
 * خوش‌بینانه روی status (۴۰۹ اگر بازنده) → دیسپچ نوع نتیجه → نوشتن سه لینک نتیجه.
 */
export async function resolveDiscrepancy(tx: Tx, input: ResolveDiscrepancyInput): Promise<ResolveDiscrepancyResult> {
  if (!input.note.trim()) throw new DiscrepancyResolutionNoteRequiredError()

  // ق۳: یک «الان» واحد، پیش از هر خوانش/نوشتن — هم به assertPeriodOpen هم به resolvedAt.
  const now = new Date()

  await assertPeriodOpen(tx, input.organizationId, now)

  const discrepancy = await tx.inventoryDiscrepancy.findFirst({
    where: { id: input.discrepancyId, organizationId: input.organizationId },
    select: {
      id: true,
      organizationId: true,
      productId: true,
      qty: true,
      source: true,
      systemQtyAtDiscovery: true,
      productionInputId: true,
    },
  })
  if (!discrepancy) throw new DiscrepancyNotFoundError(input.discrepancyId)

  // قفل خوش‌بینانه — الگوی confirm/route.ts:71-77. فقط یکی از دو درخواست هم‌زمان
  // claimed.count === 1 می‌گیرد؛ آن یکی به بعد می‌رود، بازنده همین‌جا متوقف می‌شود و
  // اصلاً وارد دیسپچ نوع نتیجه نمی‌شود — پس هیچ StockMove/ExpenseDoc/PurchaseInvoice
  // دومی نوشته نمی‌شود (سند 🔴 کارت).
  const claimed = await tx.inventoryDiscrepancy.updateMany({
    where: { id: input.discrepancyId, organizationId: input.organizationId, status: 'OPEN' },
    data: {
      status: 'RESOLVED',
      resolvedById: input.actorId,
      resolvedAt: now,
      resolutionKind: input.kind,
      resolutionNote: input.note,
    },
  })
  if (claimed.count === 0) throw new DiscrepancyAlreadyResolvedError(input.discrepancyId)

  const effect = await runKindHandler(tx, input, {
    discrepancy,
    actorId: input.actorId,
    note: input.note,
    now,
  })

  if (!effect.stockMoveId && !effect.expenseDocId && !effect.purchaseInvoiceId) {
    throw new DiscrepancyResolutionEffectMissingError(input.kind)
  }

  const updated = await tx.inventoryDiscrepancy.update({
    where: { id: input.discrepancyId },
    data: {
      stockMoveId: effect.stockMoveId ?? null,
      expenseDocId: effect.expenseDocId ?? null,
      purchaseInvoiceId: effect.purchaseInvoiceId ?? null,
    },
    select: { id: true, stockMoveId: true, expenseDocId: true, purchaseInvoiceId: true },
  })

  return updated
}
