// فاز ۱۹ کارت ۱۱ (سند docs/bazaar/features/inventory-discrepancy.md §۵ پ۱۲؛ تصمیم‌های
// پک ق۶/ق۷/ق۸): نوع نتیجهٔ «خرید ثبت‌نشده» — از همان صفحهٔ فاکتور خرید ساخته می‌شود
// (تأمین‌کننده، مقدار، مبلغ)، و همان لحظه تأیید هم می‌شود تا موجودی و مانده هر دو
// همان آن درست باشند (کارت: «پیش‌نویس باقی‌مانده یعنی مقدار هنوز غلط است ولی دفتر
// می‌گوید RESOLVED» — دقیقاً همان چیزی که این فاز برای جلوگیری از آن ساخته شده).
//
// الگو: app/api/purchase-invoices/route.ts POST (ساخت پیش‌نویس — شمارهٔ فاکتور با
// pg_advisory_xact_lock + MAX، و lib/purchasing/compute-items.ts::computePurchaseItems
// برای حساب subtotal/discount/total/landedUnitCost) + .../[id]/confirm/route.ts
// (اثرهای تأیید: StockMove از نوع PURCHASE با applyStockMove، Product.purchasePrice/
// currentUnitCost، openCreditForInvoice وقتی featureCapital روشن است).
//
// ⚠️ **تفاوت واقعی با کارت**: کارت payload را `supplierId, qty, unitPrice, invoiceDate`
// نوشته بود، ولی قرارداد کارت ۰۷ (resolve-discrepancy.ts::UnrecordedPurchasePayload،
// و همان zod در app/api/inventory/discrepancies/[id]/resolve/route.ts) از پیش
// `supplierId, amount, invoiceDate` تثبیت شده — `qty` از خودِ ردیف مغایرت می‌آید
// (دقیقاً همان‌چیزی که کامنت بالای آن تایپ در ۰۷ می‌گوید: «qty از ردیف مغایرت می‌آید؛
// amount مبلغ واقعی پرداختی است»). طبق یادداشت مدیر («اگر payload کارت ۰۷ با کارت
// شما نمی‌خواند، بگو، resolve-discrepancy.ts را ویرایش نکن») این فایل از همان قرارداد
// موجود ۰۷ پیروی می‌کند، نه از نوشتهٔ کارت. جزئیات محاسبهٔ پیامدش پایین‌تر.
//
// ⚠️ مدل `PurchaseInvoiceItem` قیمت واحد (`unitPrice: Int`) را ذخیره می‌کند و
// `amount = qty × unitPrice` را از آن مشتق می‌کند (schema.prisma:1093، کامنت خودش).
// چون ورودی این مسیر مستقیماً «مبلغ کل پرداختی» است، نه قیمت واحد، قیمت واحد این‌جا
// معکوس ساخته می‌شود: `unitPrice = Math.round(amount / qty)`. نتیجه‌اش `amount
// محاسبه‌شده = qty × آن unitPrice گرد شده` است که می‌تواند حداکثر `qty−۱` ریال با
// همان عدد خامی که کاربر تایپ کرده فرق داشته باشد (برای مقدارهای واقعی — چند صد یا
// چند هزار واحد — این فرق چند ریال است، نه چیزی که مانده را به‌طور معنادار جابه‌جا
// کند). این دقیقاً همان گرد کردنی است که computePurchaseItems خودش برای هر فاکتور
// خرید دیگر هم انجام می‌دهد (`Math.round((qty × unitPrice) / factor)`) — این‌جا چیز
// تازه‌ای اختراع نشده، فقط جهتِ ورودی/خروجی آن معکوس شده.
//
// 🔴 کارت 22c (۰۴ ۱۴۰۵/۰۸/۰۴، BZR-M26 — تصمیم‌های ۱/۲): دو شکاف که کارت ۲۲
// (`verify-results/card22.md`) پیدا کرد، هر دو همین فایل:
//   ۱) `inventoryDiscrepancyId`: این فایل تا پیش از این کارت حرکت PURCHASE را به هیچ
//      ردیف مغایرتی لینک نمی‌کرد (کارت ۲۲: «فقط اشانتیون این را می‌کند») — پایین‌تر،
//      بعد از applyStockMove، همان الگوی یادداشتِ یکتای resolve-supplier-freebie.ts
//      تکرار شده.
//   ۲) STOCK_COUNT: شمارش از قبل موجودی را به رقم واقعی رساند؛ این حرکت PURCHASE با
//      `+absQty` روی همان ردیف یک ورودی *دوم* می‌نوشت (پنیر شمارش‌شده ۰ → ۷، به‌جای
//      ماندن روی ۰). راه‌حل — تصمیم ۱، همان شکل resolve-supplier-freebie.ts: برای
//      STOCK_COUNT، یک ADJUSTMENT خنثی‌کننده (`-absQty`) هم نوشته می‌شود؛ Σqty دو حرکت
//      صفر است، ولی بهای واقعی فاکتور (هنوز) وارد دفتر `movingAverageCostAt` شده است.
//      روی PRODUCTION_SHORTAGE (تصمیم ۲) خودِ `+absQty` از قبل همان بالابردنی است که
//      آن تصمیم می‌خواهد — خنثی‌کننده لازم نیست (absQty این source همیشه برابر خودِ
//      discrepancy.qty است).
//
// ⚠️ علامت qty ردیف مغایرت (ق۲ پک: مثبت=کسری، منفی=اضافه) این‌جا عمداً نادیده گرفته
// می‌شود — `Math.abs` — نه رد. دلیل: پ۱۲ سند و کامنت ۰۷ («اضافه‌ی کشف‌شده») هر دو روی
// تصویر «شمارش انبار بیشتر از سیستم» نوشته شده‌اند (qty منفی، طبق قرارداد ق۲)، ولی
// هیچ‌کدام صریحاً منبع PRODUCTION_SHORTAGE (qty همیشه مثبت، open-discrepancy.ts) را
// از این نوع نتیجه رد نکرده‌اند. رد کردن یک‌طرفه این‌جا یک تصمیم طراحی تازه بود، نه
// پیاده‌سازی کارت — در گزارش به مدیر گفته شده، این فایل خودش قفلش نمی‌کند.
import type { Tx } from '@/lib/db'
import { applyStockMove } from './apply-stock-move'
import { openCreditForInvoice } from '@/lib/capital/credit-moves'
import { computePurchaseItems, type PurchaseItemInput } from '@/lib/purchasing/compute-items'
import { startOfTehranDay } from '@/lib/reports/date-range'
import type { ResolutionContext, ResolutionEffectResult, ResolutionKindHandler, UnrecordedPurchasePayload } from './resolve-discrepancy'


const MAX_NUMBER_ATTEMPTS = 5

/** تأمین‌کنندهٔ payload در سازمان دیگری یافت نشد یا اصلاً وجود ندارد. */
export class UnrecordedPurchaseSupplierNotFoundError extends Error {
  constructor(public readonly supplierId: string) {
    super(`UNRECORDED_PURCHASE_SUPPLIER_NOT_FOUND:${supplierId}`)
  }
}

/** `payload.invoiceDate` رشتهٔ تاریخ معتبر نیست. */
export class UnrecordedPurchaseInvalidInvoiceDateError extends Error {
  constructor(public readonly raw: string) {
    super(`UNRECORDED_PURCHASE_INVALID_INVOICE_DATE:${raw}`)
  }
}

/**
 * `invoiceDate` داخل یک دورهٔ CLOSED سازمان می‌افتد — جدا از `assertPeriodOpen` روی
 * `now` که کارت ۰۷ پیش از دیسپچ گرفته (کارت این فایل: «آن قفل را دوباره نگیر»، ولی
 * بازگشت یک ۴۲۲ نام‌دار برای تاریخ عقب‌افتاده، نه ۴۰۹ عمومی چهار مسیر دیگر — عمداً
 * کلاس جدا از `ClosedPeriodError`، چون route.ts (کارت ۰۷/۱۳، نه این کارت) آن کلاس را
 * از قبل به ۴۰۹ نگاشته؛ نگاشتن این کلاس تازه به ۴۲۲ کار همان route.ts است، این فایل
 * فقط کلاس و جزئیات دوره را صادر می‌کند. در گزارش این کارت به مدیر گفته شده).
 */
export class UnrecordedPurchaseClosedPeriodError extends Error {
  constructor(
    public readonly jalaliYear: number,
    public readonly quarter: number,
  ) {
    super(`UNRECORDED_PURCHASE_CLOSED_PERIOD:${jalaliYear}:${quarter}`)
  }
}

interface CreatedDraftInvoice {
  id: string
  number: string
}

/**
 * پیش‌نویس فاکتور خرید را با یک قلم می‌سازد — همان الگوی عددگذاری
 * app/api/purchase-invoices/route.ts (پیش‌نویس POST): `pg_advisory_xact_lock` روی
 * کلید مشترک `purchase:${organizationId}` (همان کلید آن route، نه کلید تازه — دو
 * شمارندهٔ متفاوت برای همین سازمان یعنی شمارهٔ تکراری)، سپس `MAX(number)+1`.
 *
 * 🔴 داخل یک `tx.$transaction` تودرتو (SAVEPOINT واقعی زیر adapter-pg) صدا زده
 * می‌شود، نه مستقیم روی `tx` بیرونی — اگر رقابت روی شماره به ندرت P2002 بدهد (کلید
 * یکتا `[organizationId, number]`)، فقط همین SAVEPOINT پس می‌خورد و دوباره تلاش
 * می‌شود؛ تراکنش بیرونیِ کل `resolveDiscrepancy` را aborted نمی‌کند (همان تلهٔ Prisma
 * 7 + adapter-pg که کارت ۰۲ همین فاز رویش افتاد).
 */
async function createDraftPurchaseInvoice(
  tx: Tx,
  input: {
    organizationId: string
    supplierId: string
    invoiceDate: Date
    note: string
    createdById: string
    computed: ReturnType<typeof computePurchaseItems>
  },
): Promise<CreatedDraftInvoice> {
  if ('error' in input.computed) {
    // با یک قلم و بدون تخفیف، computePurchaseItems هیچ‌وقت این مسیر را نمی‌رود —
    // محافظ دفاعی صرف، نه یک حالت واقعی قابل‌رسیدن از این فایل.
    throw new Error(`UNRECORDED_PURCHASE_COMPUTE_ITEMS_ERROR:${input.computed.error}`)
  }
  const computed = input.computed

  let lastError: unknown = null
  for (let attempt = 0; attempt < MAX_NUMBER_ATTEMPTS; attempt++) {
    try {
      return await tx.$transaction(async (sp) => {
        await sp.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${`purchase:${input.organizationId}`}))`

        const rows = await sp.$queryRaw<{ max: bigint | null }[]>`
          SELECT MAX(CAST("number" AS BIGINT)) AS max
          FROM "PurchaseInvoice"
          WHERE "organizationId" = ${input.organizationId}
            AND "number" ~ '^[0-9]+$'
        `
        const number = String(Number(rows[0]?.max ?? 0) + 1)

        const created = await sp.purchaseInvoice.create({
          data: {
            organizationId: input.organizationId,
            supplierId: input.supplierId,
            number,
            invoiceDate: input.invoiceDate,
            subtotal: computed.subtotal,
            discount: computed.discount,
            total: computed.total,
            status: 'DRAFT',
            note: input.note,
            createdById: input.createdById,
            items: { create: computed.items },
          },
          select: { id: true, number: true },
        })
        return created
      })
    } catch (err) {
      const code = (err as { code?: string }).code
      if (code === 'P2002') {
        lastError = err
        continue
      }
      throw err
    }
  }

  throw new Error(`UNRECORDED_PURCHASE_NUMBER_CONFLICT:${String(lastError)}`)
}

/**
 * پ۱۲ (خرید ثبت‌نشده): یک فاکتور خرید یک‌قلمی برای کالای همین ردیف مغایرت می‌سازد و
 * **در همان تراکنش تأیید می‌کند** — کارت این فایل: «یک پیش‌نویس باقی‌مانده یعنی مقدار
 * هنوز غلط است ولی دفتر RESOLVED می‌گوید»، دقیقاً همان چیزی که این فاز وجودش برای
 * جلوگیری از آن است.
 *
 * ترتیب: محاسبهٔ خالص (بدون نوشتن) → محافظ دورهٔ بسته روی `invoiceDate` → تأمین‌کننده
 * معتبر → ساخت پیش‌نویس (عددگذاری) → اثرهای تأیید (ق۸: `applyStockMove`، `Product`،
 * `openCreditForInvoice` وقتی `featureCapital`) → `status: CONFIRMED`.
 */
export const resolveUnrecordedPurchase: ResolutionKindHandler<UnrecordedPurchasePayload> = async (tx, ctx) => {
  const { discrepancy, payload, actorId, note, now } = ctx
  const organizationId = discrepancy.organizationId

  // ق۱۰/پ۱۲: مقدار فاکتور از خودِ ردیف مغایرت می‌آید، بی‌علامت — رسیدِ خرید همیشه
  // ورودی است (فروش هرگز نمی‌تواند «خرید ثبت‌نشده» باشد)، پس علامت ق۲ (مثبت=کسری،
  // منفی=اضافه) این‌جا به اندازه نگاشته می‌شود، نه به جهت. محافظ `qty <> 0` دیتابیس
  // (migration.sql) تضمین می‌کند `absQty` همیشه ≥ ۱ است.
  const absQty = Math.abs(discrepancy.qty)

  // amount → unitPrice معکوس (کامنت بالای فایل) — همین‌جا هنوز هیچ نوشتنی نیست.
  const unitPrice = Math.round(payload.amount / absQty)
  const purchaseItemInput: PurchaseItemInput = {
    productId: discrepancy.productId,
    qty: absQty,
    factor: 1, // discrepancy.qty از قبل به واحد پایه است (همان مقیاس Product.stockQty)
    unitPrice,
    discountAmount: 0,
  }
  const computed = computePurchaseItems([purchaseItemInput], 0)
  if ('error' in computed) {
    throw new Error(`UNRECORDED_PURCHASE_COMPUTE_ITEMS_ERROR:${computed.error}`)
  }

  const invoiceDateRaw = payload.invoiceDate?.trim()
  const invoiceDate = invoiceDateRaw ? startOfTehranDay(new Date(invoiceDateRaw)) : startOfTehranDay(now)
  if (Number.isNaN(invoiceDate.getTime())) {
    throw new UnrecordedPurchaseInvalidInvoiceDateError(invoiceDateRaw ?? '')
  }

  // 🔴 کارت: «assertPeriodOpen را دوباره روی invoiceDate نگیر» (کارت ۰۷ همان قفل را
  // روی `now` قبلاً گرفته)، ولی تاریخ‌گذاریِ عقب‌افتاده به یک دورهٔ بسته باید رد شود —
  // همان شکل `accountingPeriod.findFirst` مسیر ارزش‌گذاری
  // (app/api/inventory/valuation/route.ts، چک پیش‌از-تراکنش)، بدون قفل advisory تازه.
  const closedPeriod = await tx.accountingPeriod.findFirst({
    where: { organizationId, status: 'CLOSED', startDate: { lte: invoiceDate }, endDate: { gte: invoiceDate } },
    select: { jalaliYear: true, quarter: true },
  })
  if (closedPeriod) {
    throw new UnrecordedPurchaseClosedPeriodError(closedPeriod.jalaliYear, closedPeriod.quarter)
  }

  const supplier = await tx.supplier.findFirst({
    where: { id: payload.supplierId, organizationId },
    select: { id: true },
  })
  if (!supplier) throw new UnrecordedPurchaseSupplierNotFoundError(payload.supplierId)

  // از این خط به پایین نوشتن شروع می‌شود.
  const invoice = await createDraftPurchaseInvoice(tx, {
    organizationId,
    supplierId: payload.supplierId,
    invoiceDate,
    note,
    createdById: actorId,
    computed,
  })

  const item = computed.items[0]!

  // ق۸: فقط از applyStockMove — دقیقاً همان چیزی که .../[id]/confirm/route.ts روی هر
  // قلم فاکتور خرید تأییدشده انجام می‌دهد.
  await applyStockMove(tx, {
    organizationId,
    productId: discrepancy.productId,
    type: 'PURCHASE',
    qty: item.qty,
    unitCost: item.landedUnitCost,
    purchaseInvoiceId: invoice.id,
    note: `نتیجهٔ مغایرت — خرید ثبت‌نشده (فاکتور #${invoice.number})`,
    createdById: actorId,
    // فاز ۲۷ کارت ۲۲: همان پارتیِ ردیف مغایرت.
    batchId: discrepancy.batchId ?? null,
  })

  // «آخرین قیمت خرید» و تمام‌شدهٔ جاری — همان دو ستونی که confirm/route.ts روی هر قلم
  // می‌نویسد (بخش د، ۱۴۰۵/۰۶/۱۹).
  await tx.product.update({
    where: { id: discrepancy.productId },
    data: { purchasePrice: item.landedUnitCost, currentUnitCost: item.landedUnitCost },
  })

  const organization = await tx.organization.findUniqueOrThrow({
    where: { id: organizationId },
    select: { featureCapital: true },
  })

  // 🔴 ق۷ پک: مانده فقط از `PurchaseInvoice.total` یا یک سند تازه می‌آید — این‌جا هر
  // دوی این مکانیزم واقعاً رخ می‌دهد (فاکتور تازه با total خودش)، پس آوردهٔ اعتباری
  // هم باید دقیقاً مثل تأیید معمولی حساب شود. `prePayments: []` چون این فاکتور از
  // صفر ساخته و همان لحظه تأیید می‌شود — هیچ `PaymentOut`ای پیش از آن روی آن ثبت
  // نشده (نمی‌توانسته، تا همین لحظه وجود نداشت).
  await openCreditForInvoice(tx, {
    organizationId,
    purchaseInvoiceId: invoice.id,
    total: computed.total,
    invoiceDate,
    createdById: actorId,
    featureCapital: organization.featureCapital,
    prePayments: [],
  })

  await tx.purchaseInvoice.update({
    where: { id: invoice.id },
    data: { status: 'CONFIRMED', confirmedAt: now },
  })

  const stockMove = await tx.stockMove.findFirstOrThrow({
    where: { purchaseInvoiceId: invoice.id },
    select: { id: true },
  })
  // کارت 22c تصمیم «هر حرکتی که یک نتیجه می‌نویسد inventoryDiscrepancyId دارد» — این
  // فایل تا پیش از این کارت این لینک را نمی‌نوشت (کارت ۲۲: «فقط اشانتیون این را
  // می‌کند»، کامنت سر فایل).
  await tx.stockMove.update({ where: { id: stockMove.id }, data: { inventoryDiscrepancyId: discrepancy.id } })

  // کارت 22c تصمیم ۱ (کامنت سر فایل): روی STOCK_COUNT، همین مقدار را با یک ADJUSTMENT
  // خنثی‌کننده پس می‌دهیم — شمارش از قبل موجودی را به رقم واقعی رسانده بود؛ بهای فاکتور
  // بالا در دفتر ماند (movingAverageCostAt از حرکت منفی هیچ بهایی نمی‌خواند)، فقط Σqty
  // این دو حرکت صفر است. `purchaseInvoiceId` روی این حرکت عمداً خالی می‌ماند — وگرنه
  // خودِ findFirst بالا پس از این اضافه‌شدن ابهام می‌گرفت.
  if (discrepancy.source === 'STOCK_COUNT') {
    const offsetNote = `خنثی‌سازی اثر موجودیِ شمارش — خرید ثبت‌نشده، ردیف مغایرت ${discrepancy.id}`
    await applyStockMove(tx, {
      organizationId,
      productId: discrepancy.productId,
      type: 'ADJUSTMENT',
      qty: -item.qty,
      note: offsetNote,
      createdById: actorId,
      // همان پارتی — خنثی‌کننده روی همان پارتی ردیف مغایرت، نه بدون پارتی.
      batchId: discrepancy.batchId ?? null,
    })
    const offsetMove = await tx.stockMove.findFirstOrThrow({
      where: { organizationId, productId: discrepancy.productId, note: offsetNote },
      orderBy: { createdAt: 'desc' },
      select: { id: true },
    })
    await tx.stockMove.update({ where: { id: offsetMove.id }, data: { inventoryDiscrepancyId: discrepancy.id } })
  }

  const result: ResolutionEffectResult = {
    stockMoveId: stockMove.id,
    purchaseInvoiceId: invoice.id,
  }
  return result
}
