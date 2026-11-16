// فاز ۱۹ کارت ۰۹ (سند docs/bazaar/features/inventory-discrepancy.md §۵ پ۵ ب؛
// تصمیم‌های پک ق۳/ق۸؛ قرارداد کارت ۰۷ در resolve-discrepancy.ts): نتیجهٔ «فرمول
// نادقیق» — دو اثر مستقل:
//   ۱) جایگزینی کامل ورودی‌های `Recipe` (همان الگوی Cascade که
//      apps/bazaar/app/api/recipes/[id]/route.ts PATCH به کار می‌برد — RecipeInput
//      با onDelete: Cascade و @@unique([recipeId, productId]) است، پس «ویرایش یک
//      ورودی» همیشه «حذف همه + ساخت دوباره» است، نه UPDATE تکی، schema.prisma:1360-1372).
//   ۲) اگر موجودی کالای مغایرت **همین الان** (نه مقدار لحظهٔ باز شدن صفحه) منفی باشد،
//      یک حرکت ADJUSTMENT که دقیقاً آن را به صفر می‌رساند؛ اگر منفی نباشد، هیچ حرکتی.
//
// بهای حرکت ADJUSTMENT: میانگین موزون متحرک همان کالا (OQ-2 = الف، PACK.md ۱۴۰۵/۰۸/۰۱)
// — دقیقاً همان مبنایی که count-discrepancy.ts::resolveCountAdjustmentUnitCost برای
// جهت ورودی حرکت ADJUSTMENT به کار می‌برد. سند کارت ۰۹ می‌خواهد این مبنا از ماژول
// کارت ۰۸ (resolve-wastage.ts) گرفته شود؛ در لحظهٔ نوشتن این فایل کارت ۰۸ هنوز کامیت
// نشده (جدول مالکیت PACK.md: ⬜، و فایلش روی دیسک هم نیست)، پس اینجا مستقیماً
// `movingAverageCostAt` از valuation.ts صدا زده می‌شود — همان تابع پایه‌ای که OQ-2
// الف از قبل برای این نوع حرکت تثبیت کرده. اگر کارت ۰۸ مبنای دیگری انتخاب کند، این دو
// باید آشتی داده شوند (گزارش این کارت).
//
// 🔴 شناسهٔ StockMove تازه: applyStockMove (apply-stock-move.ts) فقط stockQty تازه را
// برمی‌گرداند، نه id — آن فایل مالک هیچ کارتی در این فاز نیست و اینجا ویرایش نمی‌شود
// (ق۸ پک: «تنها مسیر» کاردکس). برای گرفتن id همان الگویی که خودِ تست کارت ۰۷ برای
// دوبل WASTAGE به کار برده تکرار می‌شود: بلافاصله پس از applyStockMove، آخرین حرکت
// ADJUSTMENT همان کالا با orderBy(createdAt desc) خوانده می‌شود — چون این فراخوان
// تنها نویسندهٔ این تراکنش برای این کالاست، ابهامی در شناسایی نیست.
import type { Tx } from '@/lib/db'
import { applyStockMove } from './apply-stock-move'
import { movingAverageCostAt } from './valuation'
import type { RecipeInaccuratePayload, ResolutionKindHandler } from './resolve-discrepancy'


/** پ۵ ب: زنجیرهٔ productionInputId → ProductionOrder وجود ندارد یا سند تولید فرمولی
 *  ندارد (`ProductionOrder.recipeId` قابل null است — «تولید موردی بدون فرمول»،
 *  schema.prisma:1384). سند کارت: «۴۲۲ و دلیل فارسی، نه رد خالی» — یک ردیفِ دفتر که
 *  می‌گوید «فرمول اصلاح شد» بدون این‌که فرمولی لمس شده باشد از خودِ خطا بدتر است. */
export class RecipeFixMissingRecipeError extends Error {
  constructor(public readonly discrepancyId: string) {
    super('این سند تولید فرمولی ندارد؛ اصلاح فرمول روی آن ممکن نیست')
  }
}

/** گارد افزوده (سند کارت فقط زنجیرهٔ productionInputId→recipeId را منبع حقیقت
 *  می‌داند) — payload.recipeId باید دقیقاً همان فرمولی باشد که از آن زنجیره به دست
 *  می‌آید. اگر کلاینت recipeId دیگری فرستاده باشد (صفحهٔ کهنه، تب دوم، ترکیبی که در
 *  فاصلهٔ باز شدن صفحه عوض شده)، این خودش یک اصلاحِ فرمولِ اشتباه است — سکوت از آن
 *  بدتر است. */
export class RecipeFixRecipeMismatchError extends Error {
  constructor(public readonly expectedRecipeId: string, public readonly payloadRecipeId: string) {
    super('فرمول انتخاب‌شده با فرمول همین سند تولید یکی نیست')
  }
}

/** همان قاعدهٔ PATCH /api/recipes/[id] («کالای خروجی نمی‌تواند هم‌زمان ورودی همان
 *  ترکیب باشد») — اینجا تکرار می‌شود چون این مسیر از آن PATCH نمی‌گذرد، مستقیم
 *  tx.recipe.update صدا می‌زند. */
export class RecipeFixOutputAsInputError extends Error {
  constructor() {
    super('کالای خروجی نمی‌تواند هم‌زمان ورودی همان ترکیب باشد')
  }
}

/** دلیل خودِ این کارت: اگر payload.inputs شامل همان کالای مغایرت نباشد، این «اصلاح
 *  فرمول» دقیقاً همان چیزی را که باید درست کند دست‌نخورده می‌گذارد — ردیف دفتر می‌گوید
 *  فرمول اصلاح شد، ولی کالای مغایر همچنان مقدار غلط قبلی را در فرمول دارد. */
export class RecipeFixTargetProductMissingError extends Error {
  constructor(public readonly productId: string) {
    super('فرمول ارسالی شامل همان کالای مغایرت نیست')
  }
}

/** یکی از productId های ورودی فرمول در این سازمان کالایی نیست — FK واقعی هم همین را
 *  رد می‌کند، ولی با یک P2003 خام به‌جای پیام فارسی قابل فهم. */
export class RecipeFixUnknownProductError extends Error {
  constructor(public readonly productId: string) {
    super('یکی از کالاهای فرمول یافت نشد')
  }
}

/**
 * نتیجهٔ «فرمول نادقیق» (پ۵ ب). امضا دقیقاً `ResolutionKindHandler<RecipeInaccuratePayload>`
 * کارت ۰۷ — صادرشده تا کارت ۱۱w مستقیم import کند، بدون register در این فایل (تصمیم
 * کارت ۰۷: «cards 08-11 فقط export می‌کنند»).
 *
 * 🔴 اگر stockQty همین کالا در لحظهٔ این فراخوان منفی نباشد، این تابع طبق متن کارت
 * `{}` برمی‌گرداند — یعنی هیچ‌کدام از سه لینک (stockMoveId/expenseDocId/
 * purchaseInvoiceId) پر نمی‌شود. resolveDiscrepancy (کارت ۰۷، همین پوشه) این حالت را
 * `DiscrepancyResolutionEffectMissingError` می‌داند و **کل تراکنش را برمی‌گرداند**
 * (تست خودِ کارت ۰۷: «ماژول نوع نتیجه بی‌اثر … تراکنش کامل برمی‌گردد»، resolve-
 * discrepancy.test.ts:202-208) — یعنی جایگزینی RecipeInput که همین تابع یک سطر بالاتر
 * نوشته هم پاک می‌شود، با یک ۵۰۱ به کاربر، نه موفقیت. این شکاف واقعی دیسپچر است، نه
 * فرضی؛ ساختن یک لینک ساختگی اینجا (مثلاً stockMoveId جعلی) غلط‌تر است — به مدیر این
 * کارت گزارش شده، راه‌حلش داخل resolve-discrepancy.ts است که مال این کارت نیست.
 */
export const resolveRecipeFix: ResolutionKindHandler<RecipeInaccuratePayload> = async (tx, ctx) => {
  const { discrepancy, payload } = ctx

  // ── ۱) پیدا کردن فرمول از زنجیرهٔ productionInputId → ProductionOrder ──────────
  // ق۱ پک: productionInputId عمداً بدون @relation است (فقط لینک ممیزی)، پس خودمان
  // آن را دنبال می‌کنیم؛ تهی بودنش («سند تولید بدون فرمول» یا حتی ردیف STOCK_COUNT
  // که اصلاً productionInputId ندارد) هر دو همان ۴۲۲ کارت را می‌گیرند، نه رد خالی.
  const link = discrepancy.productionInputId
    ? await tx.productionInput.findFirst({
        where: { id: discrepancy.productionInputId },
        select: {
          productionOrder: {
            select: { organizationId: true, recipe: { select: { id: true, outputProductId: true } } },
          },
        },
      })
    : null

  const recipe = link?.productionOrder.recipe ?? null
  if (!recipe || link!.productionOrder.organizationId !== discrepancy.organizationId) {
    throw new RecipeFixMissingRecipeError(discrepancy.id)
  }
  if (recipe.id !== payload.recipeId) {
    throw new RecipeFixRecipeMismatchError(recipe.id, payload.recipeId)
  }
  if (payload.inputs.some((i) => i.productId === recipe.outputProductId)) {
    throw new RecipeFixOutputAsInputError()
  }
  if (!payload.inputs.some((i) => i.productId === discrepancy.productId)) {
    throw new RecipeFixTargetProductMissingError(discrepancy.productId)
  }

  const productIds = [...new Set(payload.inputs.map((i) => i.productId))]
  const foundProducts = await tx.product.findMany({
    where: { id: { in: productIds }, organizationId: discrepancy.organizationId },
    select: { id: true },
  })
  if (foundProducts.length !== productIds.length) {
    const foundIds = new Set(foundProducts.map((p) => p.id))
    const missing = productIds.find((id) => !foundIds.has(id))!
    throw new RecipeFixUnknownProductError(missing)
  }

  // ── اثر ۱: جایگزینی کامل ورودی‌های فرمول — همان ترتیب PATCH /api/recipes/[id] ──
  await tx.recipeInput.deleteMany({ where: { recipeId: recipe.id } })
  await tx.recipe.update({
    where: { id: recipe.id },
    data: { inputs: { create: payload.inputs } },
  })

  // ── اثر ۲: اصلاح انبار — فقط اگر موجودی *همین الان* منفی باشد ───────────────────
  // سند کارت/ق۳: «الان» واحدی که resolveDiscrepancy گرفته (ctx.now) برای فیلتر دفتر
  // بها استفاده می‌شود، ولی stockQty خودش کش آخرین‌لحظه‌ای روی Product است و جدا
  // خوانده می‌شود — دقیقاً همان‌جایی که app/api/inventory/count/route.ts هشدار داده:
  // بین باز شدن صفحه و ثبت نتیجه ممکن است فروش دیگری این عدد را عوض کرده باشد.
  const product = await tx.product.findFirst({
    where: { id: discrepancy.productId, organizationId: discrepancy.organizationId },
    select: { stockQty: true },
  })
  if (!product) throw new RecipeFixUnknownProductError(discrepancy.productId)

  const stockQty = product.stockQty ?? 0
  if (stockQty >= 0) {
    return {}
  }

  const qty = -stockQty // >0 تضمینی، چون شاخهٔ stockQty>=0 بالا برگشته — applyStockMove هرگز qty=0 نمی‌بیند.

  const moves = await tx.stockMove.findMany({
    where: { organizationId: discrepancy.organizationId, productId: discrepancy.productId, createdAt: { lte: ctx.now } },
    select: { productId: true, qty: true, unitCost: true, createdAt: true },
  })
  const unitCost = movingAverageCostAt(moves, ctx.now)

  await applyStockMove(tx, {
    organizationId: discrepancy.organizationId,
    productId: discrepancy.productId,
    type: 'ADJUSTMENT',
    qty,
    unitCost,
    note: ctx.note,
    createdById: ctx.actorId,
    // فاز ۲۷ کارت ۲۲: همان پارتیِ خودِ ردیف مغایرت — هیچ حدسی.
    batchId: discrepancy.batchId ?? null,
  })

  const move = await tx.stockMove.findFirstOrThrow({
    where: { organizationId: discrepancy.organizationId, productId: discrepancy.productId, type: 'ADJUSTMENT' },
    orderBy: { createdAt: 'desc' },
    select: { id: true },
  })

  // 🔴 22e (verify-results/card22-rerun.md ردیف ۲): بدون این خط inventoryDiscrepancyId
  // این حرکت NULL می‌ماند — همان الگوی resolve-wastage.ts (کارت ۰۸، پس از 22c) که بعد
  // از applyStockMove با یک UPDATE جدا لینک می‌کند، چون applyStockMove خودش id تازه را
  // برنمی‌گرداند.
  await tx.stockMove.update({ where: { id: move.id }, data: { inventoryDiscrepancyId: discrepancy.id } })

  return { stockMoveId: move.id }
}
