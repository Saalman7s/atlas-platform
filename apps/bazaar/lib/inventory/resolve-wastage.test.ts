// معیار پذیرش کارت ۰۸ (docs/bazaar/tasks/phase-19/cards/08.md؛ سند §۵ پ۱۱):
//   · مبلغ سند هزینه = مقدار × بها (میانگین موزون متحرک همان کالا)
//   · kind دستهٔ هزینه = PERIOD_COST، هرگز PRODUCT_COST
//   · wastageExpense (collect-period-inputs.ts) فقط اسناد داخل بازهٔ دوره و فقط دستهٔ
//     سیستمی را جمع می‌زند — سند دستی با همان عنوان کنار گذاشته می‌شود (کلید روی id دسته)
//   · periodExpenses همان سند ضایعات را دقیقاً یک‌بار دارد (بدون جمع دوباره)
//
// بدون mock روی Prisma — همان الگوی resolve-discrepancy.test.ts/count-discrepancy.test.ts:
// StockMove/ExpenseDoc/ExpenseCategory هر سه FK واقعی و @@unique واقعی دارند.
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { PrismaPg } from '@prisma/adapter-pg'
import { PrismaClient } from '@prisma/bazaar-client'
import { applyMoneyExtension } from '@/lib/db'
import { applyStockMove } from './apply-stock-move'
import { resolveWastage, WastageUnitCostUnknownError } from './resolve-wastage'
import { ensureWastageExpenseCategory, WASTAGE_EXPENSE_CATEGORY_NAME } from './wastage-expense-category'
import type { ResolutionContext, WastagePayload } from './resolve-discrepancy'
import { collectPeriodInputs } from '@/lib/periods/collect-period-inputs'
import { sumRial } from '@/lib/money/decimal'
import { jalaliQuarterOf, jalaliQuarterRange } from '@/lib/periods/jalali-quarter'
import { computeCategoryPath } from '@/app/api/categories/path'

const DATABASE_URL = process.env.BAZAAR_DATABASE_URL ?? 'postgresql://atlas:atlas@localhost:5432/bazaar_db'
const db = applyMoneyExtension(new PrismaClient({ adapter: new PrismaPg({ connectionString: DATABASE_URL }) }))

describe('resolveWastage (فاز ۱۹ کارت ۰۸)', () => {
  let organizationId: string
  let categoryId: string
  let supplierId: string
  let userId: string

  async function makeProduct(stockQty: number) {
    const product = await db.product.create({
      data: {
        organizationId,
        name: `کالای تست ۰۸ ${Date.now()}-${Math.random()}`,
        nameNormalized: `کالای تست ۰۸ ${Date.now()}-${Math.random()}`,
        sku: `P19C08-${Date.now()}-${Math.floor(Math.random() * 1_000_000)}`,
        price: 10_000,
        categoryId,
        supplierId,
        skuSeq: 1,
        trackInventory: true,
        stockQty,
        noBarcode: true,
      },
    })
    return product.id
  }

  function ctx(discrepancy: ResolutionContext<WastagePayload>['discrepancy'], now: Date): ResolutionContext<WastagePayload> {
    return { discrepancy, actorId: userId, note: 'تست کارت ۰۸', now, payload: {} }
  }

  beforeAll(async () => {
    const org = await db.organization.create({
      data: { name: 'سازمان تست فاز ۱۹ کارت ۰۸', slug: `phase19-resolve-wastage-${Date.now()}` },
    })
    organizationId = org.id

    const category = await db.category.create({
      data: {
        ...(await computeCategoryPath(db, null)),
        organizationId,
        name: 'دستهٔ تست',
        slug: `phase19-c08-cat-${Date.now()}`,
        skuPrefix: 'P19C08',
        numericCode: 996,
      },
    })
    categoryId = category.id

    const supplier = await db.supplier.create({ data: { organizationId, name: 'تأمین‌کنندهٔ تست فاز ۱۹ کارت ۰۸' } })
    supplierId = supplier.id

    const user = await db.user.create({
      data: {
        organizationId,
        email: `phase19-resolve-wastage-${Date.now()}@test.local`,
        password: 'x',
        name: 'کاربر تست',
        role: 'ADMIN',
      },
    })
    userId = user.id
  })

  afterAll(async () => {
    await db.expenseDoc.deleteMany({ where: { organizationId } })
    await db.expenseCategory.deleteMany({ where: { organizationId } })
    await db.inventoryDiscrepancy.deleteMany({ where: { organizationId } })
    await db.stockMove.deleteMany({ where: { organizationId } })
    await db.product.deleteMany({ where: { organizationId } })
    await db.user.deleteMany({ where: { organizationId } })
    await db.supplier.deleteMany({ where: { organizationId } })
    await db.category.deleteMany({ where: { organizationId } })
    await db.organization.delete({ where: { id: organizationId } })
    await db.$disconnect()
  })

  it('STOCK_COUNT (کارت 22c تصمیم ۱): هیچ حرکت انباری نوشته نمی‌شود، فقط سند هزینه = qty×بها، kind=PERIOD_COST', async () => {
    const productId = await makeProduct(16) // شمارش از قبل موجودی را به رقم واقعی رساند

    // دو ورودی باقیمت قبلی — میانگین موزون دستی‌حساب‌شده (همان فرمول valuation.test.ts):
    // (10×10,000 + 10×12,000) ÷ 20 = 11,000
    await db.$transaction((tx) => applyStockMove(tx, { organizationId, productId, type: 'PURCHASE', qty: 10, unitCost: 10_000, createdById: userId }))
    await db.$transaction((tx) => applyStockMove(tx, { organizationId, productId, type: 'PURCHASE', qty: 10, unitCost: 12_000, createdById: userId }))

    const now = new Date()

    const discrepancy = await db.inventoryDiscrepancy.create({
      data: { organizationId, productId, source: 'STOCK_COUNT', qty: 4, systemQtyAtDiscovery: 20, status: 'OPEN', createdById: userId },
      select: { id: true, organizationId: true, productId: true, qty: true, source: true, systemQtyAtDiscovery: true, productionInputId: true },
    })

    const result = await db.$transaction((tx) => resolveWastage(tx, ctx(discrepancy, now)))

    expect(result.expenseDocId).toBeTruthy()
    expect(result.stockMoveId).toBeNull() // کارت 22c تصمیم ۱: شمارش از قبل موجودی را درست کرده بود

    const doc = await db.expenseDoc.findUniqueOrThrow({
      where: { id: result.expenseDocId! },
      include: { expenseCategory: { select: { name: true, stage: true, kind: true, isSystem: true } } },
    })
    expect(doc.amount).toBe(44_000) // |4| × 11,000 — بها همچنان از میانگین موزون
    expect(doc.occurredAt.getTime()).toBe(now.getTime()) // ق۳: همان «الان» واحد
    expect(doc.note).toContain(discrepancy.id)
    expect(doc.title).toContain('ضایعات')
    expect(doc.expenseCategory.name).toBe(WASTAGE_EXPENSE_CATEGORY_NAME)
    expect(doc.expenseCategory.stage).toBe('OVERHEAD')
    expect(doc.expenseCategory.kind).toBe('PERIOD_COST') // 🔴 هرگز PRODUCT_COST
    expect(doc.expenseCategory.isSystem).toBe(true)

    // موجودی دست‌نخورده ماند — فقط دو حرکت PURCHASE fixture، هیچ ADJUSTMENT تازه‌ای.
    const product = await db.product.findUniqueOrThrow({ where: { id: productId } })
    expect(product.stockQty).toBe(16 + 10 + 10)
  })

  it('PRODUCTION_SHORTAGE (کارت 22c تصمیم ۲): حرکت ADJUSTMENT مثبت = +qty (بالابرنده، نه پایین‌برنده)، لینک به مغایرت', async () => {
    const productId = await makeProduct(-4) // کسری تولید از قبل موجودی را منفی کرده

    await db.$transaction((tx) => applyStockMove(tx, { organizationId, productId, type: 'PURCHASE', qty: 10, unitCost: 10_000, createdById: userId }))
    await db.$transaction((tx) => applyStockMove(tx, { organizationId, productId, type: 'PURCHASE', qty: 10, unitCost: 12_000, createdById: userId }))

    const now = new Date()
    const discrepancy = await db.inventoryDiscrepancy.create({
      data: {
        organizationId,
        productId,
        source: 'PRODUCTION_SHORTAGE',
        qty: 4,
        systemQtyAtDiscovery: -4,
        status: 'OPEN',
        createdById: userId,
        productionInputId: `fake-pi-c08-${Date.now()}`,
      },
      select: { id: true, organizationId: true, productId: true, qty: true, source: true, systemQtyAtDiscovery: true, productionInputId: true },
    })

    const result = await db.$transaction((tx) => resolveWastage(tx, ctx(discrepancy, now)))

    expect(result.expenseDocId).toBeTruthy()
    expect(result.stockMoveId).toBeTruthy()

    const move = await db.stockMove.findUniqueOrThrow({ where: { id: result.stockMoveId! } })
    expect(move.type).toBe('ADJUSTMENT')
    expect(move.qty).toBe(4) // کارت 22c تصمیم ۲: +discrepancy.qty، نه -discrepancy.qty
    expect(move.unitCost).toBe(11_000)
    expect(move.inventoryDiscrepancyId).toBe(discrepancy.id)

    const doc = await db.expenseDoc.findUniqueOrThrow({ where: { id: result.expenseDocId! } })
    expect(doc.amount).toBe(44_000) // |4| × 11,000 — همان فرمول هزینه، صرف‌نظر از source

    const product = await db.product.findUniqueOrThrow({ where: { id: productId } })
    expect(product.stockQty).toBe(-4 + 10 + 10 + 4)
  })

  it('بدون هیچ ورودی باقیمتی — WastageUnitCostUnknownError، نه صفر و نه حدس (ق۱۰)', async () => {
    const productId = await makeProduct(10)
    const now = new Date()
    const discrepancy = await db.inventoryDiscrepancy.create({
      data: { organizationId, productId, source: 'STOCK_COUNT', qty: 3, systemQtyAtDiscovery: 10, status: 'OPEN', createdById: userId },
      select: { id: true, organizationId: true, productId: true, qty: true, source: true, systemQtyAtDiscovery: true, productionInputId: true },
    })

    await expect(db.$transaction((tx) => resolveWastage(tx, ctx(discrepancy, now)))).rejects.toBeInstanceOf(
      WastageUnitCostUnknownError,
    )

    // تراکنش کامل برگشت — هیچ ExpenseDoc/StockMove تازه‌ای برای این کالا نماند.
    const moveCount = await db.stockMove.count({ where: { organizationId, productId } })
    expect(moveCount).toBe(0)
  })

  it('دو نتیجهٔ ضایعاتِ پشت‌سرهم همین سازمان — یک دستهٔ سیستمی، نه دوتا (ensureWastageExpenseCategory ایدمپوتنت)', async () => {
    const productId = await makeProduct(0)
    await db.$transaction((tx) => applyStockMove(tx, { organizationId, productId, type: 'PURCHASE', qty: 5, unitCost: 1_000, createdById: userId }))
    const now = new Date()

    const d1 = await db.inventoryDiscrepancy.create({
      data: { organizationId, productId, source: 'STOCK_COUNT', qty: 1, systemQtyAtDiscovery: 5, status: 'OPEN', createdById: userId },
      select: { id: true, organizationId: true, productId: true, qty: true, source: true, systemQtyAtDiscovery: true, productionInputId: true },
    })
    const d2 = await db.inventoryDiscrepancy.create({
      data: { organizationId, productId, source: 'STOCK_COUNT', qty: 1, systemQtyAtDiscovery: 4, status: 'OPEN', createdById: userId },
      select: { id: true, organizationId: true, productId: true, qty: true, source: true, systemQtyAtDiscovery: true, productionInputId: true },
    })

    const r1 = await db.$transaction((tx) => resolveWastage(tx, ctx(d1, now)))
    const r2 = await db.$transaction((tx) => resolveWastage(tx, ctx(d2, now)))

    const doc1 = await db.expenseDoc.findUniqueOrThrow({ where: { id: r1.expenseDocId! } })
    const doc2 = await db.expenseDoc.findUniqueOrThrow({ where: { id: r2.expenseDocId! } })
    expect(doc1.expenseCategoryId).toBe(doc2.expenseCategoryId)

    const categories = await db.expenseCategory.findMany({ where: { organizationId, name: WASTAGE_EXPENSE_CATEGORY_NAME } })
    expect(categories).toHaveLength(1)
  })

  it('مسیر P2002 (ensureWastageExpenseCategory) — رقابت واقعی، تراکنش بیرونی aborted نمی‌شود', async () => {
    // دستهٔ سیستمی را از قبل می‌سازیم تا create داخل ensureWastageExpenseCategory حتماً
    // P2002 بگیرد (سنجیده، همان الگوی open-discrepancy.test.ts «مسیر P2002»).
    const raceOrg = await db.organization.create({
      data: { name: 'سازمان رقابت کارت ۰۸', slug: `phase19-c08-race-${Date.now()}` },
    })
    try {
      const existing = await db.expenseCategory.create({
        data: { organizationId: raceOrg.id, name: WASTAGE_EXPENSE_CATEGORY_NAME, stage: 'OVERHEAD', kind: 'PERIOD_COST', isSystem: true },
        select: { id: true },
      })

      // 🔴 سنجهٔ اصلی: ensureWastageExpenseCategory از *داخل* یک تراکنش دیگر صدا زده
      // می‌شود (دقیقاً شکل واقعی resolveWastage/resolveDiscrepancy)، P2002 می‌گیرد، و
      // تراکنش بیرونی باید بعدش هم بتواند بنویسد — این دقیقاً چیزی است که بدون
      // tx.$transaction تودرتو زیر Prisma 7 + adapter-pg شکست می‌خورد («aborted»).
      const outcome = await db.$transaction(async (tx) => {
        const category = await ensureWastageExpenseCategory(tx, raceOrg.id)
        const user = await tx.user.create({
          data: { organizationId: raceOrg.id, email: `phase19-c08-race-${Date.now()}@test.local`, password: 'x', name: 'کاربر', role: 'ADMIN' },
          select: { id: true },
        })
        return { category, userId: user.id }
      })

      expect(outcome.category.id).toBe(existing.id) // re-read، نه ساخت دوباره
      const userRow = await db.user.findUnique({ where: { id: outcome.userId } })
      expect(userRow).not.toBeNull() // تراکنش بیرونی کامل commit شد — abort نشده بود
    } finally {
      await db.user.deleteMany({ where: { organizationId: raceOrg.id } })
      await db.expenseCategory.deleteMany({ where: { organizationId: raceOrg.id } })
      await db.organization.delete({ where: { id: raceOrg.id } })
    }
  })

  it('collectPeriodInputs: wastageExpense فقط سند دستهٔ سیستمی داخل بازه را می‌شمارد؛ periodExpenses همان سند را یک‌بار دارد', async () => {
    // 🔴 سازمان تازهٔ مجزا، نه سازمان مشترک بالای فایل: بازهٔ این تست باید فصل جلالی
    // *جاری* باشد (توضیح زیر — StockMove.createdAt همیشه «الان» واقعی پایگاه‌داده
    // است، کنترل‌شدنی از این فایل نیست)، و اگر سازمان مشترک بود، سند ضایعاتِ
    // test1/test3 (که هم‌زمان با این تست در همان فصل جاری با occurredAt=«الان» واقعی
    // ساخته شده‌اند) بی‌ربط وارد شمارشِ همین سازمان می‌شدند. ایزوله‌کردن سازمان، نه
    // انتخاب یک فصل گذشته، درستش می‌کند.
    const org = await db.organization.create({
      data: { name: 'سازمان تست کارت ۰۸ — جمع‌آوری دوره', slug: `phase19-c08-period-${Date.now()}` },
    })
    const orgId = org.id

    try {
      const category = await db.category.create({
        data: {
          ...(await computeCategoryPath(db, null)),
          organizationId: orgId,
          name: 'دستهٔ تست',
          slug: `phase19-c08-period-cat-${Date.now()}`,
          skuPrefix: 'P19C08P',
          numericCode: 995,
        },
      })
      const user = await db.user.create({
        data: { organizationId: orgId, email: `phase19-c08-period-${Date.now()}@test.local`, password: 'x', name: 'کاربر تست', role: 'ADMIN' },
      })
      const supplier = await db.supplier.create({ data: { organizationId: orgId, name: 'تأمین‌کنندهٔ تست کارت ۰۸ — دوره' } })
      const product = await db.product.create({
        data: {
          organizationId: orgId,
          name: `کالای تست ۰۸ دوره ${Date.now()}`,
          nameNormalized: `کالای تست ۰۸ دوره ${Date.now()}`,
          sku: `P19C08P-${Date.now()}`,
          price: 10_000,
          categoryId: category.id,
          supplierId: supplier.id,
          skuSeq: 1,
          trackInventory: true,
          stockQty: 0,
          noBarcode: true,
        },
      })
      const productId = product.id

      await db.$transaction((tx) => applyStockMove(tx, { organizationId: orgId, productId, type: 'PURCHASE', qty: 10, unitCost: 1_000, createdById: user.id }))

      // 🔴 بازهٔ فصل *جاری* — StockMove بالا با createdAt=«الان واقعی» ساخته شده، پس
      // `ctx.now` برای resolveWastage باید همان ردهٔ زمانی (>= لحظهٔ آن حرکت) بماند وگرنه
      // movingAverageCostAt هیچ ورودی باقیمتی نمی‌بیند (WastageUnitCostUnknownError) —
      // «الان» واحد (ق۳) همان کلیدی است که هم asOf میانگین هم occurredAt سند را تعیین
      // می‌کند، این فایل نمی‌تواند این دو را جدا کند.
      const currentQuarter = jalaliQuarterOf(new Date())
      const range = jalaliQuarterRange(currentQuarter.jalaliYear, currentQuarter.quarter)
      const insideDate = new Date() // همین الان — همیشه داخل فصل جاری
      const outsideDate = new Date(range.endDate.getTime() + 24 * 60 * 60 * 1000) // یک روز بعد از پایان فصل جاری

      const discrepancy = await db.inventoryDiscrepancy.create({
        data: { organizationId: orgId, productId, source: 'STOCK_COUNT', qty: 2, systemQtyAtDiscovery: 10, status: 'OPEN', createdById: user.id },
        select: { id: true, organizationId: true, productId: true, qty: true, source: true, systemQtyAtDiscovery: true, productionInputId: true },
      })
      const insideResult = await db.$transaction((tx) =>
        resolveWastage(tx, { discrepancy, actorId: user.id, note: 'تست دوره', now: insideDate, payload: {} }),
      )

      const discrepancyOutside = await db.inventoryDiscrepancy.create({
        data: { organizationId: orgId, productId, source: 'STOCK_COUNT', qty: 1, systemQtyAtDiscovery: 8, status: 'OPEN', createdById: user.id },
        select: { id: true, organizationId: true, productId: true, qty: true, source: true, systemQtyAtDiscovery: true, productionInputId: true },
      })
      await db.$transaction((tx) =>
        resolveWastage(tx, { discrepancy: discrepancyOutside, actorId: user.id, note: 'تست دوره — خارج بازه', now: outsideDate, payload: {} }),
      )

      // سند دستیِ کاربر با همان عنوان، دستهٔ غیرسیستمی — باید کنار گذاشته شود (سند کارت:
      // «کلید روی id دسته، هرگز روی عنوان»).
      const userCategory = await db.expenseCategory.create({
        data: { organizationId: orgId, name: 'دستهٔ هزینهٔ دستی تست', stage: 'OVERHEAD', kind: 'PERIOD_COST', isSystem: false },
        select: { id: true },
      })
      await db.expenseDoc.create({
        data: {
          organizationId: orgId,
          expenseCategoryId: userCategory.id,
          title: 'ضایعات انبار', // عمداً همان عنوان دستهٔ سیستمی
          amount: 999_999,
          occurredAt: insideDate,
          createdById: user.id,
        },
      })

      const inputs = await db.$transaction((tx) => collectPeriodInputs(tx, orgId, range))

      const insideDoc = await db.expenseDoc.findUniqueOrThrow({ where: { id: insideResult.expenseDocId! } })
      expect(inputs.wastageExpense).toBe(insideDoc.amount) // فقط سند داخل بازه، نه سند خارج بازه، نه سند دستی

      // periodExpenses از همان Σ expenseCategory.kind=PERIOD_COST داخل بازه می‌آید — سند
      // ضایعاتِ داخل بازه دقیقاً یک‌بار در آن نشسته (نه دوباره‌شماری از wastageExpense،
      // 🔴 PACK.md «The one thing every card must not get wrong»).
      const periodCostAgg = await db.expenseDoc.aggregate({
        where: { organizationId: orgId, occurredAt: { gte: range.startDate, lte: range.endDate }, expenseCategory: { kind: 'PERIOD_COST' } },
        _sum: { amount: true },
      })
      expect(inputs.periodExpenses).toBe(sumRial(periodCostAgg._sum.amount))
      // سند دستیِ کاربر (دستهٔ PERIOD_COST دیگر، ۹۹۹٬۹۹۹) هم واقعاً باید اینجا شمرده
      // شود — فقط از wastageExpense (breakout دستهٔ سیستمی) بیرون است. «دقیقاً یک‌بار»
      // یعنی سند ضایعات فقط همین یک‌بار این‌جا جمع شده، نه دوباره (۲ × ۲۰۰۰ + ۹۹۹٬۹۹۹
      // غلط بود).
      expect(inputs.periodExpenses).toBe(insideDoc.amount + 999_999)
    } finally {
      await db.expenseDoc.deleteMany({ where: { organizationId: orgId } })
      await db.expenseCategory.deleteMany({ where: { organizationId: orgId } })
      await db.inventoryDiscrepancy.deleteMany({ where: { organizationId: orgId } })
      await db.stockMove.deleteMany({ where: { organizationId: orgId } })
      await db.product.deleteMany({ where: { organizationId: orgId } })
      await db.user.deleteMany({ where: { organizationId: orgId } })
      await db.supplier.deleteMany({ where: { organizationId: orgId } })
      await db.category.deleteMany({ where: { organizationId: orgId } })
      await db.organization.delete({ where: { id: orgId } })
    }
  })
})
