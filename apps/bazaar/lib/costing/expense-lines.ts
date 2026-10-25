// فاز ۱۷ گام ۳ بخش الف — «ردیف‌های هزینهٔ پویا روی خودِ سند».
//
// سعید (۱۴۰۵/۰۶/۱۴): «به نظرم فیلد هزینه مشخص بشه برای هر فاکتور، مثلاً در خرید اولیه
// فیلد یک بشه حمل و نقل، و امکان اضافه کردن فیلد هزینه باشه به صورت پویا. برای تولید هم
// فیلدهای هزینهٔ خودش را داشته باشه، برای بسته‌بندی هم هزینهٔ بسته‌بندی، هزینهٔ ظرف،
// هزینهٔ لیبل — که در هر مرحله قیمت تمام‌شده مشخص بشه به صورت خودکار.»
//
// 🔴 **قید معماری الزامی: ذخیره‌سازی یکی می‌ماند.**
//
// ردیف هزینهٔ روی سند یک مکانیزم *موازی* با `ExpenseDoc` نیست — یک **میان‌بر UI** روی
// همان است. هر ردیف یک `ExpenseDoc` با `kind = PRODUCT_COST` است که ۱۰۰٪ به همان سند
// تخصیص می‌خورد، و «افزودن فیلد» یعنی انتخاب یا ساخت یک `ExpenseCategory`.
//
// اگر جدول جدایی برای این ردیف‌ها ساخته می‌شد، گزارش سود دوره باید هر دو مکانیزم را جمع
// می‌زد و روزی یکی از قلم می‌افتاد — همان کلاس باگی که ماه‌ها بعد پیدا می‌شود و اعتماد به
// کل سامانه را می‌برد. با این ساختار، **هر هزینه دقیقاً یک ردیف `ExpenseDoc` دارد**،
// چه از فرم «هزینهٔ جدید» آمده باشد چه از ردیف روی فاکتور.
//
// تفاوت ردیفِ روی سند با سند هزینهٔ مستقل فقط دو چیز است:
//   • `sourcePurchaseInvoiceId` / `sourceProductionOrderId` پر است (مالکیت)
//   • چون به همان سند گره خورده، لازم نیست هدفش CONFIRMED باشد — انحراف ۹ سند برای
//     جلوگیری از «سرشکن به قلمی که با ویرایش پیش‌نویس حذف شده» بود، و این‌جا آن ریسک
//     وجود ندارد چون با هر ویرایش خودکار بازسرشکن می‌شود.
import type { Prisma } from '@prisma/bazaar-client'
import { splitProportional } from '@/lib/money/allocate'
import { recomputeLandedCost } from '@/lib/costing/recompute-landed-cost'
import {
  DEFAULT_STAGE_FOR_SOURCE,
  type ExpenseStage,
  expenseKindForStage,
} from '@/lib/costing/expense-stage'

type Tx = Prisma.TransactionClient

// ⚠️ اصلاح ۱۴۰۵/۰۶/۱۵: پیش‌فرض ردیف‌ها دیگر یک **فهرست هاردکدِ نام** نیست. فرم هر سند
// دسته‌های همان `stage` را پیشنهاد می‌دهد (`DEFAULT_STAGE_FOR_SOURCE` در
// `lib/costing/expense-stage.ts`). تمیزتر است: سازمانی که دستهٔ دلخواه «هزینهٔ
// سلفون‌کشی» با مرحلهٔ PACKAGING بسازد خودبه‌خود در فرم بسته‌بندی پیشنهاد می‌شود، بدون
// آنکه کسی فهرست کد را به‌روز کند.

export interface ExpenseLineInput {
  /** دستهٔ موجود. اگر خالی باشد `categoryName` استفاده می‌شود (ساخت «فیلد جدید») */
  expenseCategoryId?: string | null
  /** نام دستهٔ دلخواه — اگر نبود ساخته می‌شود. همان چیزی که «افزودن ردیف هزینه» می‌سازد */
  categoryName?: string | null
  /**
   * مرحلهٔ دستهٔ **تازه‌ساخته‌شده**. نبودنش یعنی مرحلهٔ طبیعی همان نوع سند
   * (`DEFAULT_STAGE_FOR_SOURCE`). لازم است چون یک سند تولید می‌تواند هم ردیف
   * PRODUCTION داشته باشد (اجرت) و هم PACKAGING (ظرف و لیبل) — همان سند «بسته‌بندی»
   * که سعید توصیف کرد. روی دستهٔ **موجود** بی‌اثر است.
   */
  categoryStage?: ExpenseStage | null
  /** عنوان این ردیف روی این سند. خالی یعنی نام دسته */
  title?: string | null
  amount: number
  note?: string | null
}

export type ExpenseLineSource =
  | { kind: 'PURCHASE_INVOICE'; purchaseInvoiceId: string }
  | { kind: 'PRODUCTION_ORDER'; productionOrderId: string }

/**
 * دستهٔ هزینه را پیدا یا می‌سازد.
 *
 * ⚠️ ردیف روی سند طبق تعریف وارد بهای تمام‌شده می‌شود، پس دسته‌اش باید `PRODUCT_COST`
 * باشد — یعنی مرحله‌اش یکی از PURCHASE/PRODUCTION/PACKAGING. هزینهٔ دوره (اجاره، حقوق،
 * تبلیغات، حمل فروش) روی فاکتور خرید یا سند تولید نوشته نمی‌شود و مسیر «سند هزینهٔ
 * مستقل» را دارد.
 *
 * ⚠️ اگر دسته‌ای با همین نام از قبل هست ولی مرحله‌اش `PERIOD_COST` می‌دهد، **ساکت**
 * تبدیل نمی‌شود — خطا می‌دهد. عوض‌کردن مرحلهٔ یک دسته یعنی معنای همهٔ اسناد تاریخیِ آن
 * دسته در گزارش سود عوض می‌شود.
 *
 * دستهٔ تازه با `defaultStage` ساخته می‌شود — مرحلهٔ طبیعیِ همان نوع سند.
 */
async function resolveExpenseCategory(
  tx: Tx,
  organizationId: string,
  line: ExpenseLineInput,
  defaultStage: ExpenseStage,
): Promise<string> {
  if (line.expenseCategoryId) {
    const found = await tx.expenseCategory.findFirst({
      where: { id: line.expenseCategoryId, organizationId },
      select: { id: true, kind: true, isActive: true },
    })
    if (!found) throw new ExpenseLineError('CATEGORY_NOT_FOUND')
    if (!found.isActive) throw new ExpenseLineError('CATEGORY_INACTIVE')
    if (found.kind !== 'PRODUCT_COST') throw new ExpenseLineError('CATEGORY_NOT_PRODUCT_COST')
    return found.id
  }

  const name = line.categoryName?.trim()
  if (!name) throw new ExpenseLineError('CATEGORY_MISSING')

  const existing = await tx.expenseCategory.findFirst({
    where: { organizationId, name },
    select: { id: true, kind: true },
  })
  if (existing) {
    if (existing.kind !== 'PRODUCT_COST') throw new ExpenseLineError('CATEGORY_NOT_PRODUCT_COST')
    return existing.id
  }

  // مرحلهٔ صریحِ ردیف بر پیش‌فرضِ نوع سند اولویت دارد — ولی فقط اگر PRODUCT_COST بدهد،
  // چون این تابع فقط ردیف‌های روی سند را می‌سازد و آن‌ها طبق تعریف وارد بها می‌شوند.
  const stage = line.categoryStage ?? defaultStage
  if (expenseKindForStage(stage) !== 'PRODUCT_COST') {
    throw new ExpenseLineError('CATEGORY_NOT_PRODUCT_COST')
  }

  // 🔴 `kind` هرگز مستقیم نوشته نمی‌شود — همیشه از `stage` مشتق می‌شود. دیتابیس هم با
  // CHECK constraint همین را تضمین می‌کند، پس تناقض حتی با UPDATE دستی ممکن نیست.
  const created = await tx.expenseCategory.create({
    data: {
      organizationId,
      name,
      stage,
      kind: expenseKindForStage(stage),
    },
    select: { id: true },
  })
  return created.id
}

export class ExpenseLineError extends Error {}

/**
 * وزن سرشکن هزینه برای اقلام یک فاکتور خرید (فاز ۱۹ OQ-7 = ج، PACK.md ۱۴۰۵/۰۸/۰۱).
 *
 * قاعده: اگر فاکتور دست‌کم یک قلم `isFreebie` دارد، وزن **مقدار** (`qty`) است — قلم
 * اشانتیون همیشه `netAmount = 0` دارد، و وزن صفر یعنی سهم صفر از حمل/گمرک با آنکه آن
 * کالا واقعاً جابه‌جا شده و واقعاً انباری/فروشی مصرف می‌کند؛ یعنی `landedUnitCost` آن
 * قلم برای همیشه صفر می‌ماند حتی وقتی فاکتور هزینهٔ حمل واقعی دارد. برای فاکتورهای
 * بدون اشانتیون وزن همان `netAmount` فاز ۱۷ می‌ماند (کالای گران‌تر سهم بیشتری از حمل
 * می‌گیرد) — این رفتار قبلی عوض نمی‌شود. هر دو مسیر سرشکن (`replaceExpenseLines` و
 * `reallocatePurchaseInvoiceExpenseLines`) همین یک تابع را صدا می‌زنند تا هیچ‌وقت از
 * هم جدا نیفتند.
 */
function expenseSplitWeights(
  items: { netAmount: number; qty: number; isFreebie: boolean }[],
): number[] {
  const hasFreebie = items.some((i) => i.isFreebie)
  return hasFreebie ? items.map((i) => i.qty) : items.map((i) => i.netAmount)
}

/**
 * ردیف‌های هزینهٔ یک سند را **جایگزین** می‌کند (نه اضافه).
 *
 * چرا جایگزینی و نه ویرایش تک‌تک: دقیقاً همان الگوی `PurchaseInvoiceItem` روی فاکتور
 * پیش‌نویس. فرم کل مجموعه را می‌فرستد و سرور مجموعهٔ قبلی را دور می‌ریزد؛ این‌طوری
 * «ردیفی که کاربر حذف کرد» نیازی به ردیابی جدا ندارد و حالت ناسازگار ممکن نمی‌شود.
 *
 * حذف `ExpenseDoc` سرشکنش را هم می‌برد (Cascade) و بعدش بها بازمحاسبه می‌شود، پس
 * ردیف حذف‌شده هیچ رد پایی در `landedUnitCost` یا `totalCost` نمی‌گذارد.
 *
 * ⚠️ باید داخل همان `$transaction`ِ ثبت/ویرایش سند صدا زده شود.
 */
export async function replaceExpenseLines(
  tx: Tx,
  params: {
    organizationId: string
    source: ExpenseLineSource
    lines: ExpenseLineInput[]
    /** تاریخ سند مبدأ — ردیف هزینه هم‌تاریخ خودِ سند است، نه تاریخ ثبت (تلهٔ ۶-۵) */
    occurredAt: Date
    createdById: string
    supplierId?: string | null
  },
): Promise<{ expenseTotal: number }> {
  const { organizationId, source, lines, occurredAt, createdById } = params

  const ownerWhere =
    source.kind === 'PURCHASE_INVOICE'
      ? { sourcePurchaseInvoiceId: source.purchaseInvoiceId }
      : { sourceProductionOrderId: source.productionOrderId }

  // اقلامی که سرشکن قبلی رویشان بوده — بعد از حذف باید بهایشان بازمحاسبه شود، حتی اگر
  // ردیف جدیدی جایشان نیاید (کاربر ممکن است همهٔ ردیف‌ها را پاک کرده باشد).
  // ⚠️ `is:` اجباری است — این نسخهٔ Prisma برای فیلتر روی رابطهٔ to-one شکل تودرتوی
  // مستقیم را نمی‌پذیرد و با `Unknown argument` می‌شکند (سر تست پذیرش گرفته شد).
  const previouslyAllocated = await tx.expenseAllocation.findMany({
    where: { expenseDoc: { is: { organizationId, ...ownerWhere } } },
    select: { purchaseInvoiceItemId: true },
  })

  await tx.expenseDoc.deleteMany({ where: { organizationId, ...ownerWhere } })

  let expenseTotal = 0
  for (const line of lines) {
    if (line.amount <= 0) throw new ExpenseLineError('AMOUNT_NOT_POSITIVE')

    const expenseCategoryId = await resolveExpenseCategory(
      tx,
      organizationId,
      line,
      DEFAULT_STAGE_FOR_SOURCE[source.kind],
    )
    const category = await tx.expenseCategory.findUniqueOrThrow({
      where: { id: expenseCategoryId },
      select: { name: true },
    })

    const doc = await tx.expenseDoc.create({
      data: {
        organizationId,
        expenseCategoryId,
        title: line.title?.trim() || category.name,
        amount: line.amount,
        occurredAt,
        supplierId: params.supplierId ?? null,
        note: line.note?.trim() || null,
        createdById,
        ...ownerWhere,
      },
      select: { id: true },
    })

    if (source.kind === 'PURCHASE_INVOICE') {
      // ۱۰۰٪ به همین فاکتور، ولی بین اقلامش به نسبت وزن `expenseSplitWeights` (فاز ۱۹
      // OQ-7 = ج: netAmount برای فاکتور معمولی، qty وقتی قلم اشانتیون هست — شرح بالا).
      // ترتیب `id` قطعی است چون باقی‌ماندهٔ گرد کردن به بزرگ‌ترین سهم می‌رود و در
      // تساوی به اولین اندیس.
      const items = await tx.purchaseInvoiceItem.findMany({
        where: { purchaseInvoiceId: source.purchaseInvoiceId },
        select: { id: true, netAmount: true, qty: true, isFreebie: true },
        orderBy: { id: 'asc' },
      })
      if (items.length === 0) throw new ExpenseLineError('NO_ITEMS')
      const weights = expenseSplitWeights(items)
      const base = weights.reduce((sum, w) => sum + w, 0)
      if (base <= 0) throw new ExpenseLineError('ZERO_BASE')

      const shares = splitProportional(line.amount, weights)
      await tx.expenseAllocation.createMany({
        data: items.map((item, i) => ({
          expenseDocId: doc.id,
          purchaseInvoiceItemId: item.id,
          amount: shares[i]!,
        })),
      })
    } else {
      // سند تولید یک هدف واحد است — هیچ تقسیمی لازم نیست و هیچ باقی‌مانده‌ای هم
      // نمی‌ماند. کل مبلغ یکجا وارد `totalCost` می‌شود.
      await tx.expenseAllocation.create({
        data: {
          expenseDocId: doc.id,
          productionOrderId: source.productionOrderId,
          amount: line.amount,
        },
      })
    }

    expenseTotal += line.amount
  }

  if (source.kind === 'PURCHASE_INVOICE') {
    const affected = new Set<string>()
    for (const a of previouslyAllocated) if (a.purchaseInvoiceItemId) affected.add(a.purchaseInvoiceItemId)
    const current = await tx.purchaseInvoiceItem.findMany({
      where: { purchaseInvoiceId: source.purchaseInvoiceId },
      select: { id: true },
    })
    for (const item of current) affected.add(item.id)
    await recomputeLandedCost(tx, [...affected])
  }

  return { expenseTotal }
}

/**
 * 🔴 سرشکن ردیف‌های هزینهٔ **موجود** یک فاکتور را دوباره می‌سازد، بدون تغییر خود ردیف‌ها.
 *
 * چرا لازم است: ویرایش فاکتور پیش‌نویس اقلامش را **حذف و از نو می‌سازد**
 * (`deleteMany` + `create`). هر `ExpenseAllocation` که به آن اقلام اشاره داشت با
 * `onDelete: Cascade` می‌رود — و اگر همان‌جا دوباره ساخته نشود، ردیف هزینه سر جایش
 * می‌ماند ولی `landedUnitCost` صفر برمی‌گردد و آن مبلغ **از بهای تمام‌شده غیب می‌شود**،
 * بدون هیچ خطایی. دقیقاً همان کلاس باگ خاموشی که این فاز باید ببندد.
 *
 * پس هر مسیری که اقلام یک فاکتور را عوض می‌کند، **باید** این را در همان تراکنش صدا بزند.
 */
export async function reallocatePurchaseInvoiceExpenseLines(
  tx: Tx,
  params: { organizationId: string; purchaseInvoiceId: string },
): Promise<{ expenseTotal: number }> {
  const { organizationId, purchaseInvoiceId } = params

  const docs = await tx.expenseDoc.findMany({
    where: { organizationId, sourcePurchaseInvoiceId: purchaseInvoiceId },
    select: { id: true, amount: true },
    orderBy: { id: 'asc' },
  })
  if (docs.length === 0) {
    await recomputeLandedCost(tx, await currentItemIds(tx, purchaseInvoiceId))
    return { expenseTotal: 0 }
  }

  const items = await tx.purchaseInvoiceItem.findMany({
    where: { purchaseInvoiceId },
    select: { id: true, netAmount: true, qty: true, isFreebie: true },
    orderBy: { id: 'asc' },
  })
  if (items.length === 0) throw new ExpenseLineError('NO_ITEMS')
  const weights = expenseSplitWeights(items)
  const base = weights.reduce((sum, w) => sum + w, 0)
  if (base <= 0) throw new ExpenseLineError('ZERO_BASE')

  let expenseTotal = 0
  for (const doc of docs) {
    // سرشکن قدیمی ممکن است هنوز باشد (اگر اقلام عوض نشده بودند) — پاک و از نو، تا
    // نتیجه به «آیا اقلام عوض شدند یا نه» وابسته نباشد.
    await tx.expenseAllocation.deleteMany({ where: { expenseDocId: doc.id } })
    const shares = splitProportional(doc.amount, weights)
    await tx.expenseAllocation.createMany({
      data: items.map((item, i) => ({
        expenseDocId: doc.id,
        purchaseInvoiceItemId: item.id,
        amount: shares[i]!,
      })),
    })
    expenseTotal += doc.amount
  }

  await recomputeLandedCost(tx, items.map((i) => i.id))
  return { expenseTotal }
}

async function currentItemIds(tx: Tx, purchaseInvoiceId: string): Promise<string[]> {
  const items = await tx.purchaseInvoiceItem.findMany({
    where: { purchaseInvoiceId },
    select: { id: true },
  })
  return items.map((i) => i.id)
}

/** جمع ردیف‌های هزینهٔ یک سند — از دفتر خوانده می‌شود، نه از ورودی فرم. */
export async function sumExpenseLines(
  tx: Tx,
  source: ExpenseLineSource,
): Promise<number> {
  const where =
    source.kind === 'PURCHASE_INVOICE'
      ? { purchaseInvoiceItem: { is: { purchaseInvoiceId: source.purchaseInvoiceId } } }
      : { productionOrderId: source.productionOrderId }

  const agg = await tx.expenseAllocation.aggregate({ where, _sum: { amount: true } })
  return agg._sum.amount ?? 0
}

/** پیام فارسی خطاهای این ماژول — یک جا تا route handlerها از هم درنروند. */
export const EXPENSE_LINE_ERROR_MESSAGES: Record<string, string> = {
  CATEGORY_NOT_FOUND: 'دستهٔ هزینهٔ انتخاب‌شده یافت نشد',
  CATEGORY_INACTIVE: 'دستهٔ هزینهٔ انتخاب‌شده غیرفعال است',
  CATEGORY_NOT_PRODUCT_COST:
    'این دسته «هزینهٔ دورهٔ مالی» است و وارد بهای تمام‌شده نمی‌شود — ردیف هزینهٔ روی سند باید «هزینهٔ محصول» باشد',
  CATEGORY_MISSING: 'برای هر ردیف هزینه باید دسته انتخاب یا نام آن وارد شود',
  AMOUNT_NOT_POSITIVE: 'مبلغ ردیف هزینه باید بزرگ‌تر از صفر باشد',
  NO_ITEMS: 'تا وقتی فاکتور هیچ قلمی ندارد، ردیف هزینه روی آن سرشکن نمی‌شود',
  ZERO_BASE: 'مبلغ خالص اقلام فاکتور صفر است و سرشکن به نسبت ممکن نیست',
}
