// معیار پذیرش کارت ۱۲ (docs/bazaar/tasks/phase-19/cards/12.md) — موارد نام‌دار:
// (۱) مقدار اصلاح‌شده هم به قلم هم به حرکت PURCHASE می‌رسد،
// (۲) total و ماندهٔ مشتق‌شده دقیقاً به اندازهٔ دلتای netAmount حرکت می‌کنند،
// (۳) landedUnitCost روی همهٔ اقلام فاکتور بازمحاسبه می‌شود (قلم دست‌نخورده عوض نمی‌شود)،
// (۴) هر اسنپ‌شات پایین‌دستی که OQ-3 الف بازنویسی نمی‌کند، در گزارش برگشتی شمرده می‌شود،
// (۵) اصلاح به دورهٔ بسته با ۴۰۹/ClosedPeriodError رد می‌شود، هیچ‌چیزی نوشته نمی‌شود.
//
// بدون mock روی Prisma — همان الگوی resolve-unrecorded-purchase.test.ts/
// resolve-supplier-freebie.test.ts: دیتابیس واقعی، تراکنش واقعی. correctPurchaseInvoiceLine
// مستقیم صدا زده می‌شود (هسته)؛ resolveInvoiceError هم جدا، برای الحاق resolutionNote.
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest'
import { PrismaPg } from '@prisma/adapter-pg'
import { PrismaClient } from '@prisma/bazaar-client'
import { applyMoneyExtension } from '@/lib/db'
import { sumRial } from '@/lib/money/decimal'
import {
  PurchaseInvoiceErrorDiscountExceedsAmountError,
  PurchaseInvoiceErrorInvoiceNotFoundError,
  PurchaseInvoiceErrorItemNotFoundError,
  PurchaseInvoiceErrorNotConfirmedError,
  correctPurchaseInvoiceLine,
  resolveInvoiceError,
} from './resolve-invoice-error'
import { ClosedPeriodError } from '@/lib/periods/closed-period-guard'
import { computeCategoryPath } from '@/app/api/categories/path'
import type { DiscrepancyRecordSnapshot, PurchaseInvoiceErrorPayload, ResolutionContext } from './resolve-discrepancy'

const DATABASE_URL = process.env.BAZAAR_DATABASE_URL
if (!DATABASE_URL) throw new Error('BAZAAR_DATABASE_URL لازم است — روی یک دیتابیس scratch اجرا کنید')
const db = applyMoneyExtension(new PrismaClient({ adapter: new PrismaPg({ connectionString: DATABASE_URL }) }))

describe('correctPurchaseInvoiceLine / resolveInvoiceError (فاز ۱۹ کارت ۱۲)', () => {
  let organizationId: string
  let userId: string
  let supplierId: string
  let categoryId: string

  beforeAll(async () => {
    const tag = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`
    const org = await db.organization.create({
      data: { name: `سازمان تست کارت ۱۲ ${tag}`, slug: `phase19-card12-${tag}` },
    })
    organizationId = org.id

    const category = await db.category.create({
      data: {
        ...(await computeCategoryPath(db, null)),
        organizationId,
        name: 'دستهٔ تست ۱۲',
        slug: `phase19-c12-cat-${tag}`,
        skuPrefix: 'P19',
        numericCode: 1219,
      },
    })
    categoryId = category.id

    const supplier = await db.supplier.create({ data: { organizationId, name: 'تأمین‌کنندهٔ تست ۱۲' } })
    supplierId = supplier.id

    const user = await db.user.create({
      data: {
        organizationId,
        email: `phase19-card12-${tag}@test.local`,
        password: 'x',
        name: 'کاربر تست ۱۲',
        role: 'ADMIN',
      },
    })
    userId = user.id
  })

  afterAll(async () => {
    await db.inventoryDiscrepancy.deleteMany({ where: { organizationId } })
    await db.stockMove.deleteMany({ where: { organizationId } })
    await db.inventoryValuationLine.deleteMany({ where: { snapshot: { is: { organizationId } } } })
    await db.inventoryValuationSnapshot.deleteMany({ where: { organizationId } })
    await db.productionInput.deleteMany({ where: { productionOrder: { is: { organizationId } } } })
    await db.productionOrder.deleteMany({ where: { organizationId } })
    await db.invoiceItem.deleteMany({ where: { invoice: { is: { organizationId } } } })
    await db.invoice.deleteMany({ where: { organizationId } })
    await db.expenseAllocation.deleteMany({ where: { expenseDoc: { is: { organizationId } } } })
    await db.expenseDoc.deleteMany({ where: { organizationId } })
    await db.expenseCategory.deleteMany({ where: { organizationId } })
    await db.purchaseInvoiceItem.deleteMany({ where: { purchaseInvoice: { is: { organizationId } } } })
    await db.purchaseInvoice.deleteMany({ where: { organizationId } })
    await db.accountingPeriod.deleteMany({ where: { organizationId } })
    await db.product.deleteMany({ where: { organizationId } })
    await db.user.deleteMany({ where: { organizationId } })
    await db.supplier.deleteMany({ where: { organizationId } })
    await db.category.deleteMany({ where: { organizationId } })
    await db.organization.delete({ where: { id: organizationId } })
    await db.$disconnect()
  })

  let productId: string
  let invoiceId: string
  let invoiceNumber: string
  let itemAId: string // qty=10, unitPrice=1000, allocatedExpense=2000 → landedUnitCost=1200
  let itemBId: string // qty=5, unitPrice=2000, allocatedExpense=1000 → landedUnitCost=2200
  const invoiceDate = new Date('2026-01-10T00:00:00.000Z')

  // تست «دورهٔ بسته» یک AccountingPeriod می‌سازد که invoiceDate مشترک همهٔ تست‌های این
  // فایل را می‌پوشاند — بدون این پاک‌سازی، آن دوره روی تست‌های بعدی هم می‌ماند و
  // assertPeriodOpen را برای همه رد می‌کند.
  afterEach(async () => {
    await db.accountingPeriod.deleteMany({ where: { organizationId } })
  })

  beforeEach(async () => {
    const tag = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`
    const product = await db.product.create({
      data: {
        organizationId,
        name: `کالای تست کارت ۱۲ ${tag}`,
        nameNormalized: `کالای تست کارت ۱۲ ${tag}`,
        sku: `P19-12-${tag}`,
        price: 10_000,
        categoryId,
        supplierId,
        skuSeq: 1,
        trackInventory: true,
        stockQty: 10,
        noBarcode: true,
      },
    })
    productId = product.id

    invoiceNumber = `INV-12-${tag}`
    const invoice = await db.purchaseInvoice.create({
      data: {
        organizationId,
        supplierId,
        number: invoiceNumber,
        invoiceDate,
        subtotal: 20_000,
        discount: 0,
        total: 20_000, // Σ netAmount: 10,000 + 10,000
        status: 'CONFIRMED',
        confirmedAt: invoiceDate,
        createdById: userId,
      },
      select: { id: true },
    })
    invoiceId = invoice.id

    const itemA = await db.purchaseInvoiceItem.create({
      data: {
        purchaseInvoiceId: invoiceId,
        productId,
        qty: 10,
        unitPrice: 1_000,
        amount: 10_000,
        discountAmount: 0,
        netAmount: 10_000,
        allocatedExpense: 2_000,
        landedUnitCost: 1_200, // (10,000+2,000)/10
      },
      select: { id: true },
    })
    itemAId = itemA.id

    const itemB = await db.purchaseInvoiceItem.create({
      data: {
        purchaseInvoiceId: invoiceId,
        productId,
        qty: 5,
        unitPrice: 2_000,
        amount: 10_000,
        discountAmount: 0,
        netAmount: 10_000,
        allocatedExpense: 1_000,
        landedUnitCost: 2_200, // (10,000+1,000)/5
      },
      select: { id: true },
    })
    itemBId = itemB.id

    // recompute-landed-cost.ts بازمحاسبه می‌کند از Σ ExpenseAllocation، نه از ستون
    // allocatedExpense بالا — پس باید ردیف هزینه/تخصیص واقعی باشد، وگرنه هر بازمحاسبه
    // آن را صفر می‌کند (دقیقاً همان رفتاری که این فایل هم باید بسنجد).
    const expenseCategory = await db.expenseCategory.create({
      data: { organizationId, name: `حمل — تست کارت ۱۲ ${tag}`, stage: 'PURCHASE', kind: 'PRODUCT_COST' },
    })
    const expenseDoc = await db.expenseDoc.create({
      data: {
        organizationId,
        expenseCategoryId: expenseCategory.id,
        title: 'حمل فاکتور تست کارت ۱۲',
        amount: 3_000,
        occurredAt: invoiceDate,
        sourcePurchaseInvoiceId: invoiceId,
        createdById: userId,
      },
      select: { id: true },
    })
    await db.expenseAllocation.create({
      data: { expenseDocId: expenseDoc.id, purchaseInvoiceItemId: itemAId, amount: 2_000 },
    })
    await db.expenseAllocation.create({
      data: { expenseDocId: expenseDoc.id, purchaseInvoiceItemId: itemBId, amount: 1_000 },
    })

    await db.stockMove.create({
      data: {
        organizationId,
        productId,
        type: 'PURCHASE',
        qty: 10,
        unitCost: 1_200,
        purchaseInvoiceId: invoiceId,
        note: `فاکتور خرید #${invoiceNumber} — قلم الف`,
        createdById: userId,
      },
    })
    await db.stockMove.create({
      data: {
        organizationId,
        productId,
        type: 'PURCHASE',
        qty: 5,
        unitCost: 2_200,
        purchaseInvoiceId: invoiceId,
        note: `فاکتور خرید #${invoiceNumber} — قلم ب`,
        createdById: userId,
      },
    })
  })

  it('مقدار اصلاح‌شده به قلم و به حرکت PURCHASE می‌رسد؛ total و موجودی به اندازهٔ دلتا حرکت می‌کنند', async () => {
    const result = await db.$transaction((tx) =>
      correctPurchaseInvoiceLine(tx, {
        organizationId,
        purchaseInvoiceId: invoiceId,
        purchaseInvoiceItemId: itemAId,
        correctedQty: 15, // از ۱۰ به ۱۵ — +۵
        actorId: userId,
        now: new Date(),
        note: 'تست کارت ۱۲ — تایپوی مقدار',
      }),
    )

    expect(result.qtyBefore).toBe(10)
    expect(result.qtyAfter).toBe(15)
    expect(result.totalBefore).toBe(20_000)
    expect(result.totalAfter).toBe(25_000) // netAmount قلم الف از ۱۰٬۰۰۰ به ۱۵٬۰۰۰
    expect(result.landedUnitCostAfter).toBe(1_133) // round((15,000+2,000)/15) = round(1133.33)
    expect(result.stockMoveId).toBeTruthy()

    const item = await db.purchaseInvoiceItem.findUniqueOrThrow({ where: { id: itemAId } })
    expect(item.qty).toBe(15)
    expect(item.amount).toBe(15_000)
    expect(item.netAmount).toBe(15_000)
    expect(item.landedUnitCost).toBe(1_133)

    const invoice = await db.purchaseInvoice.findUniqueOrThrow({ where: { id: invoiceId } })
    expect(invoice.total).toBe(25_000)
    // ق۷: مانده مشتق است، total − Σ PaymentOut.amount — بدون پرداخت، مانده = total.
    const paid = await db.paymentOut.aggregate({ where: { purchaseInvoiceId: invoiceId }, _sum: { amount: true } })
    const balanceAfter = invoice.total - sumRial(paid._sum.amount)
    expect(balanceAfter).toBe(25_000)

    const move = await db.stockMove.findUniqueOrThrow({ where: { id: result.stockMoveId! } })
    expect(move.qty).toBe(5)
    expect(move.unitCost).toBe(1_133)
    expect(move.type).toBe('PURCHASE')
    expect(move.purchaseInvoiceId).toBe(invoiceId)

    const product = await db.product.findUniqueOrThrow({ where: { id: productId } })
    expect(product.stockQty).toBe(15) // ۱۰ قبلی + ۵ دلتا، از راه applyStockMove

    // قلم ب دست‌نخورده — بازمحاسبهٔ landedUnitCost افزایشی نیست، Σ allocations را
    // دوباره می‌خواند، نه چیزی را به قلم‌های دیگر اضافه می‌کند.
    const itemB = await db.purchaseInvoiceItem.findUniqueOrThrow({ where: { id: itemBId } })
    expect(itemB.landedUnitCost).toBe(2_200)
    expect(itemB.netAmount).toBe(10_000)
  })

  it('فقط قیمت واحد اصلاح شود (مقدار ثابت): هیچ حرکت انباری ساخته نمی‌شود، total/landedUnitCost همچنان به‌روز می‌شوند', async () => {
    const result = await db.$transaction((tx) =>
      correctPurchaseInvoiceLine(tx, {
        organizationId,
        purchaseInvoiceId: invoiceId,
        purchaseInvoiceItemId: itemAId,
        correctedQty: 10, // بدون تغییر
        correctedUnitPrice: 1_200, // از ۱۰۰۰ به ۱۲۰۰
        actorId: userId,
        now: new Date(),
        note: 'تست کارت ۱۲ — فقط قیمت',
      }),
    )

    expect(result.stockMoveId).toBeNull()
    expect(result.totalAfter).toBe(22_000) // netAmount قلم الف ۱۰٬۰۰۰ → ۱۲٬۰۰۰

    const movesForInvoice = await db.stockMove.count({ where: { purchaseInvoiceId: invoiceId } })
    expect(movesForInvoice).toBe(2) // همان دو حرکت اولیه، چیزی اضافه نشد
  })

  it('اسنپ‌شات‌های پایین‌دستِ بازنویسی‌نشده (OQ-3 الف) در گزارش برگشتی شمرده می‌شوند', async () => {
    // InvoiceItem.purchaseUnitCost — یک فاکتور فروش با قلم همین کالا
    const invoice2 = await db.invoice.create({
      data: {
        organizationId,
        number: `SALE-12-${Date.now()}`,
        status: 'CONFIRMED',
        subtotal: 10_000,
        discount: 0,
        total: 10_000,
        createdById: userId,
      },
      select: { id: true },
    })
    const invoiceItem = await db.invoiceItem.create({
      data: {
        invoiceId: invoice2.id,
        productId,
        productName: 'کالای تست کارت ۱۲',
        unitPrice: 10_000,
        qty: 1,
        lineTotal: 10_000,
        supplierId,
        purchaseUnitCost: 1_200,
      },
      select: { id: true },
    })

    // ProductionInput.unitCost — یک سند تولید که همین کالا را به‌عنوان ورودی مصرف کرده
    const otherProduct = await db.product.create({
      data: {
        organizationId,
        name: 'کالای خروجی تست کارت ۱۲',
        nameNormalized: 'کالای خروجی تست کارت ۱۲',
        sku: `P19-12-OUT-${Date.now()}`,
        price: 5_000,
        categoryId,
        supplierId,
        skuSeq: 2,
        trackInventory: true,
        stockQty: 0,
        noBarcode: true,
      },
      select: { id: true },
    })
    const productionOrder = await db.productionOrder.create({
      data: {
        organizationId,
        outputProductId: otherProduct.id,
        outputQty: 1,
        producedAt: new Date(),
        createdById: userId,
      },
      select: { id: true },
    })
    const productionInput = await db.productionInput.create({
      data: { productionOrderId: productionOrder.id, productId, qty: 2, unitCost: 1_200, amount: 2_400 },
      select: { id: true },
    })

    // InventoryValuationLine — یک اسنپ‌شات ارزش‌گذاری ثبت‌شده
    const snapshot = await db.inventoryValuationSnapshot.create({
      data: { organizationId, asOf: new Date(), basis: 'MONTH_END', totalValue: 12_000, createdById: userId },
      select: { id: true },
    })
    const valuationLine = await db.inventoryValuationLine.create({
      data: { snapshotId: snapshot.id, productId, qty: 10, unitCost: 1_200, value: 12_000 },
      select: { id: true },
    })

    const result = await db.$transaction((tx) =>
      correctPurchaseInvoiceLine(tx, {
        organizationId,
        purchaseInvoiceId: invoiceId,
        purchaseInvoiceItemId: itemAId,
        correctedQty: 12,
        actorId: userId,
        now: new Date(),
        note: 'تست کارت ۱۲ — گزارش پایین‌دست',
      }),
    )

    expect(result.excludedDownstream.invoiceItemCount).toBe(1)
    expect(result.excludedDownstream.invoiceItemIds).toEqual([invoiceItem.id])
    expect(result.excludedDownstream.productionInputCount).toBe(1)
    expect(result.excludedDownstream.productionInputIds).toEqual([productionInput.id])
    expect(result.excludedDownstream.valuationLineCount).toBe(1)
    expect(result.excludedDownstream.valuationLineIds).toEqual([valuationLine.id])

    // این سه ردیف هیچ‌کدام بازنویسی نشدند — ناوردای OQ-3 الف.
    const invoiceItemAfter = await db.invoiceItem.findUniqueOrThrow({ where: { id: invoiceItem.id } })
    expect(invoiceItemAfter.purchaseUnitCost).toBe(1_200)
    const productionInputAfter = await db.productionInput.findUniqueOrThrow({ where: { id: productionInput.id } })
    expect(productionInputAfter.unitCost).toBe(1_200)
    const valuationLineAfter = await db.inventoryValuationLine.findUniqueOrThrow({ where: { id: valuationLine.id } })
    expect(valuationLineAfter.unitCost).toBe(1_200)
  })

  it('اصلاح به دورهٔ بسته با ۴۰۹/ClosedPeriodError رد می‌شود، هیچ‌چیزی نوشته نمی‌شود', async () => {
    await db.accountingPeriod.create({
      data: {
        organizationId,
        jalaliYear: 1404,
        quarter: 4,
        startDate: new Date('2025-12-01T00:00:00.000Z'),
        endDate: new Date('2026-02-28T00:00:00.000Z'),
        status: 'CLOSED',
      },
    })

    await expect(
      db.$transaction((tx) =>
        correctPurchaseInvoiceLine(tx, {
          organizationId,
          purchaseInvoiceId: invoiceId,
          purchaseInvoiceItemId: itemAId,
          correctedQty: 20,
          actorId: userId,
          now: new Date(),
          note: 'تست کارت ۱۲ — دورهٔ بسته',
        }),
      ),
    ).rejects.toThrow(ClosedPeriodError)

    const item = await db.purchaseInvoiceItem.findUniqueOrThrow({ where: { id: itemAId } })
    expect(item.qty).toBe(10) // دست‌نخورده
    const invoice = await db.purchaseInvoice.findUniqueOrThrow({ where: { id: invoiceId } })
    expect(invoice.total).toBe(20_000) // دست‌نخورده
    const movesForInvoice = await db.stockMove.count({ where: { purchaseInvoiceId: invoiceId } })
    expect(movesForInvoice).toBe(2) // همان دو حرکت اولیه، هیچ حرکت تازه‌ای نوشته نشد
  })

  it('فاکتور DRAFT با این مسیر اصلاح نمی‌شود', async () => {
    await db.purchaseInvoice.update({ where: { id: invoiceId }, data: { status: 'DRAFT' } })

    await expect(
      db.$transaction((tx) =>
        correctPurchaseInvoiceLine(tx, {
          organizationId,
          purchaseInvoiceId: invoiceId,
          purchaseInvoiceItemId: itemAId,
          correctedQty: 20,
          actorId: userId,
          now: new Date(),
          note: 'تست کارت ۱۲ — پیش‌نویس',
        }),
      ),
    ).rejects.toThrow(PurchaseInvoiceErrorNotConfirmedError)
  })

  it('فاکتور/قلم ناموجود، و تخفیفی بیشتر از مبلغ تازه، هر سه رد می‌شوند', async () => {
    await expect(
      db.$transaction((tx) =>
        correctPurchaseInvoiceLine(tx, {
          organizationId,
          purchaseInvoiceId: 'no-such-invoice',
          purchaseInvoiceItemId: itemAId,
          correctedQty: 5,
          actorId: userId,
          now: new Date(),
          note: 'تست',
        }),
      ),
    ).rejects.toThrow(PurchaseInvoiceErrorInvoiceNotFoundError)

    await expect(
      db.$transaction((tx) =>
        correctPurchaseInvoiceLine(tx, {
          organizationId,
          purchaseInvoiceId: invoiceId,
          purchaseInvoiceItemId: 'no-such-item',
          correctedQty: 5,
          actorId: userId,
          now: new Date(),
          note: 'تست',
        }),
      ),
    ).rejects.toThrow(PurchaseInvoiceErrorItemNotFoundError)

    await db.purchaseInvoiceItem.update({ where: { id: itemAId }, data: { discountAmount: 9_999 } })
    await expect(
      db.$transaction((tx) =>
        correctPurchaseInvoiceLine(tx, {
          organizationId,
          purchaseInvoiceId: invoiceId,
          purchaseInvoiceItemId: itemAId,
          correctedQty: 1, // amount = 1×1000 = 1,000 < discountAmount=9,999
          actorId: userId,
          now: new Date(),
          note: 'تست',
        }),
      ),
    ).rejects.toThrow(PurchaseInvoiceErrorDiscountExceedsAmountError)
  })

  it('resolveInvoiceError (دیسپچر کارت ۰۷/۱۱w): همان اصلاح را انجام می‌دهد و اسنپ‌شات‌های بازنویسی‌نشده را به resolutionNote می‌چسباند', async () => {
    const invoice2 = await db.invoice.create({
      data: {
        organizationId,
        number: `SALE-12-DISP-${Date.now()}`,
        status: 'CONFIRMED',
        subtotal: 10_000,
        discount: 0,
        total: 10_000,
        createdById: userId,
      },
      select: { id: true },
    })
    await db.invoiceItem.create({
      data: {
        invoiceId: invoice2.id,
        productId,
        productName: 'کالای تست کارت ۱۲',
        unitPrice: 10_000,
        qty: 1,
        lineTotal: 10_000,
        supplierId,
        purchaseUnitCost: 1_200,
      },
    })

    const discrepancy = (await db.inventoryDiscrepancy.create({
      data: {
        organizationId,
        productId,
        source: 'STOCK_COUNT',
        qty: 2,
        systemQtyAtDiscovery: 10,
        status: 'OPEN',
        resolutionNote: 'یادداشت اولیهٔ کاربر',
        createdById: userId,
      },
      select: { id: true, organizationId: true, productId: true, qty: true, source: true, systemQtyAtDiscovery: true, productionInputId: true },
    })) as DiscrepancyRecordSnapshot

    const payload: PurchaseInvoiceErrorPayload = {
      purchaseInvoiceId: invoiceId,
      purchaseInvoiceItemId: itemAId,
      correctedQty: 12,
    }
    const ctx: ResolutionContext<PurchaseInvoiceErrorPayload> = {
      discrepancy,
      actorId: userId,
      note: 'یادداشت اولیهٔ کاربر',
      now: new Date(),
      payload,
    }

    const effect = await db.$transaction((tx) => resolveInvoiceError(tx, ctx))
    expect(effect.purchaseInvoiceId).toBe(invoiceId)
    expect(effect.stockMoveId).toBeTruthy()

    const updatedDiscrepancy = await db.inventoryDiscrepancy.findUniqueOrThrow({ where: { id: discrepancy.id } })
    expect(updatedDiscrepancy.resolutionNote).toContain('یادداشت اولیهٔ کاربر')
    expect(updatedDiscrepancy.resolutionNote).toContain('InvoiceItem.purchaseUnitCost: 1 ردیف')
  })
})
