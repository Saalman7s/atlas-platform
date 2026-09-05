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

type Tx = Prisma.TransactionClient

/**
 * پیش‌فرض‌ها به‌ازای نوع سند (جدول بخش الف تسک). این‌ها فقط **پیشنهاد فرم**اند —
 * کاربر می‌تواند حذفشان کند یا ردیف دلخواه اضافه کند.
 */
export const DEFAULT_EXPENSE_LINE_NAMES = {
  /** فاکتور خرید */
  PURCHASE: ['حمل و نقل'],
  /** تولید/فرآوری */
  PRODUCTION: ['اجرت تولید'],
  /** بسته‌بندی — سه ردیف، چون سعید صریحاً هر سه را جدا خواست نه یک عدد سرجمع */
  PACKAGING: ['هزینهٔ بسته‌بندی', 'هزینهٔ ظرف', 'هزینهٔ لیبل'],
} as const

/** همهٔ نام‌های پیش‌فرض — برای seed کردن دسته‌ها سر اولین استفاده */
export const ALL_DEFAULT_EXPENSE_LINE_NAMES: readonly string[] = [
  ...DEFAULT_EXPENSE_LINE_NAMES.PURCHASE,
  ...DEFAULT_EXPENSE_LINE_NAMES.PRODUCTION,
  ...DEFAULT_EXPENSE_LINE_NAMES.PACKAGING,
]

export interface ExpenseLineInput {
  /** دستهٔ موجود. اگر خالی باشد `categoryName` استفاده می‌شود (ساخت «فیلد جدید») */
  expenseCategoryId?: string | null
  /** نام دستهٔ دلخواه — اگر نبود ساخته می‌شود. همان چیزی که «افزودن ردیف هزینه» می‌سازد */
  categoryName?: string | null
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
 * ⚠️ همیشه `PRODUCT_COST`: ردیف روی سند طبق تعریف وارد بهای تمام‌شده می‌شود. هزینهٔ دوره
 * (اجاره، حقوق، تبلیغات) روی فاکتور خرید یا سند تولید نوشته نمی‌شود و مسیر خودش را دارد.
 *
 * ⚠️ اگر دسته‌ای با همین نام از قبل هست ولی `PERIOD_COST` است، **ساکت** به
 * `PRODUCT_COST` تبدیل نمی‌شود — خطا می‌دهد. عوض‌کردن `kind` یک دسته یعنی همهٔ اسناد
 * تاریخیِ آن دسته معنایشان در گزارش سود عوض می‌شود.
 */
async function resolveExpenseCategory(
  tx: Tx,
  organizationId: string,
  line: ExpenseLineInput,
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

  const created = await tx.expenseCategory.create({
    data: { organizationId, name, kind: 'PRODUCT_COST' },
    select: { id: true },
  })
  return created.id
}

export class ExpenseLineError extends Error {}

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
  const previouslyAllocated = await tx.expenseAllocation.findMany({
    where: { expenseDoc: { organizationId, ...ownerWhere } },
    select: { purchaseInvoiceItemId: true },
  })

  await tx.expenseDoc.deleteMany({ where: { organizationId, ...ownerWhere } })

  let expenseTotal = 0
  for (const line of lines) {
    if (line.amount <= 0) throw new ExpenseLineError('AMOUNT_NOT_POSITIVE')

    const expenseCategoryId = await resolveExpenseCategory(tx, organizationId, line)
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
      // ۱۰۰٪ به همین فاکتور، ولی بین اقلامش به نسبت `netAmount` (تصمیم ۲ سند: کالای
      // گران‌تر سهم بیشتری از حمل می‌گیرد). ترتیب `id` قطعی است چون باقی‌ماندهٔ گرد
      // کردن به بزرگ‌ترین سهم می‌رود و در تساوی به اولین اندیس.
      const items = await tx.purchaseInvoiceItem.findMany({
        where: { purchaseInvoiceId: source.purchaseInvoiceId },
        select: { id: true, netAmount: true },
        orderBy: { id: 'asc' },
      })
      if (items.length === 0) throw new ExpenseLineError('NO_ITEMS')
      const base = items.reduce((sum, i) => sum + i.netAmount, 0)
      if (base <= 0) throw new ExpenseLineError('ZERO_BASE')

      const shares = splitProportional(line.amount, items.map((i) => i.netAmount))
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

/** جمع ردیف‌های هزینهٔ یک سند — از دفتر خوانده می‌شود، نه از ورودی فرم. */
export async function sumExpenseLines(
  tx: Tx,
  source: ExpenseLineSource,
): Promise<number> {
  const where =
    source.kind === 'PURCHASE_INVOICE'
      ? { purchaseInvoiceItem: { purchaseInvoiceId: source.purchaseInvoiceId } }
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
