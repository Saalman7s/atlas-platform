// فاز ۱۹ کارت ۱۰b (docs/bazaar/tasks/phase-19/cards/10b.md؛ OQ-7 = ج — PACK.md ۱۴۰۵/۰۸/۰۱):
// وزن سرشکن هزینهٔ حمل/گمرک روی فاکتور خرید.
//
// قاعده: فاکتوری که دست‌کم یک قلم `isFreebie` دارد به نسبت **مقدار (qty)** سرشکن
// می‌شود (`expenseSplitWeights` در expense-lines.ts) — چون قلم اشانتیون همیشه
// netAmount=0 دارد و وزن صفر یعنی سهم صفر از حمل با آنکه آن کالا واقعاً جابه‌جا شده.
// بقیهٔ فاکتورها (بدون اشانتیون) همان وزن `netAmount` فاز ۱۷ می‌مانند — رگرسیون (الف).
//
// بدون mock روی Prisma — همان الگوی resolve-supplier-freebie.test.ts (کارت ۱۰):
// دیتابیس واقعی scratch، تراکنش واقعی.
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest'
import { PrismaPg } from '@prisma/adapter-pg'
import { PrismaClient } from '@prisma/bazaar-client'
import { applyMoneyExtension } from '@/lib/db'
import { computeCategoryPath } from '@/app/api/categories/path'
import { replaceExpenseLines, reallocatePurchaseInvoiceExpenseLines, type ExpenseLineInput } from './expense-lines'

const DATABASE_URL = process.env.BAZAAR_DATABASE_URL
if (!DATABASE_URL) throw new Error('BAZAAR_DATABASE_URL لازم است — روی یک دیتابیس scratch اجرا کنید')
const db = applyMoneyExtension(new PrismaClient({ adapter: new PrismaPg({ connectionString: DATABASE_URL }) }))

describe('expense-lines — وزن سرشکن (فاز ۱۹ کارت ۱۰b، OQ-7 = ج)', () => {
  let organizationId: string
  let categoryId: string
  let supplierId: string
  let userId: string

  beforeAll(async () => {
    const org = await db.organization.create({
      data: { name: 'سازمان تست کارت ۱۰b', slug: `phase19-card10b-${Date.now()}` },
    })
    organizationId = org.id

    const category = await db.category.create({
      data: {
        ...(await computeCategoryPath(db, null)),
        organizationId,
        name: 'دستهٔ تست ۱۰b',
        slug: `phase19-c10b-cat-${Date.now()}`,
        skuPrefix: 'P19B',
        numericCode: 1020,
      },
    })
    categoryId = category.id

    const supplier = await db.supplier.create({ data: { organizationId, name: 'تأمین‌کنندهٔ تست ۱۰b' } })
    supplierId = supplier.id

    const user = await db.user.create({
      data: {
        organizationId,
        email: `phase19-card10b-${Date.now()}@test.local`,
        password: 'x',
        name: 'کاربر تست ۱۰b',
        role: 'ADMIN',
      },
    })
    userId = user.id
  })

  afterAll(async () => {
    await db.expenseAllocation.deleteMany({ where: { expenseDoc: { is: { organizationId } } } })
    await db.expenseDoc.deleteMany({ where: { organizationId } })
    await db.purchaseInvoiceItem.deleteMany({ where: { purchaseInvoice: { is: { organizationId } } } })
    await db.purchaseInvoice.deleteMany({ where: { organizationId } })
    await db.expenseCategory.deleteMany({ where: { organizationId } })
    await db.product.deleteMany({ where: { organizationId } })
    await db.user.deleteMany({ where: { organizationId } })
    await db.supplier.deleteMany({ where: { organizationId } })
    await db.category.deleteMany({ where: { organizationId } })
    await db.organization.delete({ where: { id: organizationId } })
    await db.$disconnect()
  })

  afterEach(async () => {
    await db.expenseAllocation.deleteMany({ where: { expenseDoc: { is: { organizationId } } } })
    await db.expenseDoc.deleteMany({ where: { organizationId } })
    await db.purchaseInvoiceItem.deleteMany({ where: { purchaseInvoice: { is: { organizationId } } } })
    await db.purchaseInvoice.deleteMany({ where: { organizationId } })
    await db.product.deleteMany({ where: { organizationId } })
  })

  async function makeProduct(name: string) {
    return db.product.create({
      data: {
        organizationId,
        name,
        nameNormalized: name,
        sku: `P19B-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
        price: 10_000,
        categoryId,
        supplierId,
        skuSeq: 1,
        trackInventory: true,
        stockQty: 0,
        noBarcode: true,
      },
    })
  }

  async function makeInvoice(number: string) {
    return db.purchaseInvoice.create({
      data: {
        organizationId,
        supplierId,
        number,
        invoiceDate: new Date(),
        subtotal: 0,
        discount: 0,
        total: 0,
        status: 'DRAFT',
        createdById: userId,
      },
      select: { id: true },
    })
  }

  const freightLine: ExpenseLineInput[] = [
    { categoryName: 'حمل ورودی — تست ۱۰b', categoryStage: 'PURCHASE', amount: 2_500, note: null },
  ]

  it('(الف) رگرسیون — بدون قلم اشانتیون، وزن همان netAmount فاز ۱۷ می‌ماند', async () => {
    const invoice = await makeInvoice(`INV-10b-A-${Date.now()}`)
    const productA = await makeProduct('کالای الف')
    const productB = await makeProduct('کالای ب')

    // netAmount 20,000 و 10,000 — نسبت ۲ به ۱، جمع ۳۰,۰۰۰. هزینهٔ حمل ۳,۰۰۰ ریال باید
    // دقیقاً ۲,۰۰۰ / ۱,۰۰۰ تقسیم شود (بدون باقی‌مانده، چون ۳۰,۰۰۰ بر ۳ بخش‌پذیر است).
    await db.purchaseInvoiceItem.createMany({
      data: [
        { purchaseInvoiceId: invoice.id, productId: productA.id, qty: 20, unitPrice: 1_000, amount: 20_000, discountAmount: 0, netAmount: 20_000 },
        { purchaseInvoiceId: invoice.id, productId: productB.id, qty: 10, unitPrice: 1_000, amount: 10_000, discountAmount: 0, netAmount: 10_000 },
      ],
    })

    await db.$transaction((tx) =>
      replaceExpenseLines(tx, {
        organizationId,
        source: { kind: 'PURCHASE_INVOICE', purchaseInvoiceId: invoice.id },
        lines: [{ categoryName: 'حمل ورودی — تست ۱۰b رگرسیون', categoryStage: 'PURCHASE', amount: 3_000, note: null }],
        occurredAt: new Date(),
        createdById: userId,
      }),
    )

    const items = await db.purchaseInvoiceItem.findMany({
      where: { purchaseInvoiceId: invoice.id },
      orderBy: { netAmount: 'desc' },
    })
    expect(items.map((i) => i.allocatedExpense)).toEqual([2_000, 1_000])
    expect(items.map((i) => i.landedUnitCost)).toEqual([1_100, 1_100])
  })

  it('(ب) فاکتور با قلم اشانتیون — وزن qty: ۲۰@۱۰۰۰ + اشانتیون ۵ تایی، حمل ۲٬۵۰۰ ⟹ سهم ۲٬۰۰۰/۵۰۰', async () => {
    const invoice = await makeInvoice(`INV-10b-B-${Date.now()}`)
    const product = await makeProduct('کالای ب — اشانتیون')

    await db.purchaseInvoiceItem.createMany({
      data: [
        { purchaseInvoiceId: invoice.id, productId: product.id, qty: 20, unitPrice: 1_000, amount: 20_000, discountAmount: 0, netAmount: 20_000, isFreebie: false },
        { purchaseInvoiceId: invoice.id, productId: product.id, qty: 5, unitPrice: 0, amount: 0, discountAmount: 0, netAmount: 0, isFreebie: true },
      ],
    })

    await db.$transaction((tx) =>
      replaceExpenseLines(tx, {
        organizationId,
        source: { kind: 'PURCHASE_INVOICE', purchaseInvoiceId: invoice.id },
        lines: freightLine,
        occurredAt: new Date(),
        createdById: userId,
      }),
    )

    const paid = await db.purchaseInvoiceItem.findFirstOrThrow({ where: { purchaseInvoiceId: invoice.id, isFreebie: false } })
    const freebie = await db.purchaseInvoiceItem.findFirstOrThrow({ where: { purchaseInvoiceId: invoice.id, isFreebie: true } })

    // وزن qty: [20, 5] از ۲٬۵۰۰ ⟹ [2000, 500] — بدون باقی‌مانده (۲۵ بخش‌پذیر بر ۲۵۰۰ است)
    expect(paid.allocatedExpense).toBe(2_000)
    expect(freebie.allocatedExpense).toBe(500)
    // landedUnitCost دیگر صفر نیست — بار اول در این کارت
    expect(freebie.landedUnitCost).toBe(100) // ۵۰۰ ÷ ۵
    expect(paid.landedUnitCost).toBe(1_100) // (۲۰٬۰۰۰ + ۲٬۰۰۰) ÷ ۲۰ = ۱٬۰۰۰ + ۱۰۰
  })

  it('(ج) باقی‌مانده به بزرگ‌ترین وزن می‌رود، قطعی و با Σ برابر مبلغ اصلی — هم روی replace هم روی reallocate', async () => {
    const invoice = await makeInvoice(`INV-10b-C-${Date.now()}`)
    const product = await makeProduct('کالای ج — باقی‌مانده')

    // qty [7, 3, 1] از ۱۰۰ ریال حمل — ۱۰۰/۱۱ بخش‌پذیر نیست، باقی‌مانده باید به بزرگ‌ترین
    // وزن (qty=7) برود.
    await db.purchaseInvoiceItem.createMany({
      data: [
        { purchaseInvoiceId: invoice.id, productId: product.id, qty: 7, unitPrice: 0, amount: 0, discountAmount: 0, netAmount: 0, isFreebie: true },
        { purchaseInvoiceId: invoice.id, productId: product.id, qty: 3, unitPrice: 0, amount: 0, discountAmount: 0, netAmount: 0, isFreebie: true },
        { purchaseInvoiceId: invoice.id, productId: product.id, qty: 1, unitPrice: 1_000, amount: 1_000, discountAmount: 0, netAmount: 1_000, isFreebie: false },
      ],
      // هر سه isFreebie=true/false — چون دست‌کم یکی true است، وزن qty برای همهٔ اقلام است.
    })

    await db.$transaction((tx) =>
      replaceExpenseLines(tx, {
        organizationId,
        source: { kind: 'PURCHASE_INVOICE', purchaseInvoiceId: invoice.id },
        lines: [{ categoryName: 'حمل ورودی — تست ۱۰b باقی‌مانده', categoryStage: 'PURCHASE', amount: 100, note: null }],
        occurredAt: new Date(),
        createdById: userId,
      }),
    )

    const afterReplace = await db.purchaseInvoiceItem.findMany({ where: { purchaseInvoiceId: invoice.id }, orderBy: { qty: 'desc' } })
    // floor(100*7/11)=63, floor(100*3/11)=27, floor(100*1/11)=9 ⟹ جمع=99، باقی‌مانده ۱ به qty=7
    expect(afterReplace.map((i) => i.allocatedExpense)).toEqual([64, 27, 9])
    expect(afterReplace.reduce((s, i) => s + i.allocatedExpense, 0)).toBe(100)

    // حالا reallocatePurchaseInvoiceExpenseLines را مستقیم صدا می‌زنیم (الگوی ویرایش
    // فاکتور پیش‌نویس: اقلام حذف/از‌نو‌ساخته شدند، سرشکن قبلی هم Cascade رفت) — نتیجه
    // باید قطعی و یکسان با بالا باشد، چون همان وزن‌ها و همان مبلغ هزینه است.
    await db.$transaction((tx) => reallocatePurchaseInvoiceExpenseLines(tx, { organizationId, purchaseInvoiceId: invoice.id }))

    const afterReallocate = await db.purchaseInvoiceItem.findMany({ where: { purchaseInvoiceId: invoice.id }, orderBy: { qty: 'desc' } })
    expect(afterReallocate.map((i) => i.allocatedExpense)).toEqual(afterReplace.map((i) => i.allocatedExpense))
    expect(afterReallocate.reduce((s, i) => s + i.allocatedExpense, 0)).toBe(100)
  })
})
