// معیار پذیرش کارت ۱۱ (docs/bazaar/tasks/phase-19/cards/11.md): فاکتور CONFIRMED با
// یک قلم و حرکت انبار موجود · featureCapital خاموش = صفر CapitalMove، روشن = آوردهٔ
// انتظاری · invoiceDate عقب‌افتاده در دورهٔ بسته = رد و هیچ نوشتنی · شمارهٔ فاکتور
// دنبالهٔ موجود سازمان را می‌گیرد، از نو شروع نمی‌کند.
//
// الگو: resolve-discrepancy.test.ts (کارت ۰۷) — بدون mock روی Prisma، فراخوانی مستقیم
// تابع این فایل داخل db.$transaction، نه از راه resolveDiscrepancy (سیم‌کشی دیسپچر کار
// کارت ۱۱w است، نه این کارت).
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'
import { PrismaPg } from '@prisma/adapter-pg'
import { PrismaClient } from '@prisma/bazaar-client'
import { applyMoneyExtension } from '@/lib/db'
import {
  resolveUnrecordedPurchase,
  UnrecordedPurchaseClosedPeriodError,
  UnrecordedPurchaseSupplierNotFoundError,
} from './resolve-unrecorded-purchase'
import type { DiscrepancyRecordSnapshot, ResolutionContext, UnrecordedPurchasePayload } from './resolve-discrepancy'
import { computeCategoryPath } from '@/app/api/categories/path'

const DATABASE_URL = process.env.BAZAAR_DATABASE_URL ?? 'postgresql://atlas:atlas@localhost:5432/bazaar_db'
const db = applyMoneyExtension(new PrismaClient({ adapter: new PrismaPg({ connectionString: DATABASE_URL }) }))

async function makeOrg(opts: { featureCapital: boolean; withPartner?: boolean }) {
  const tag = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`
  const org = await db.organization.create({
    data: { name: `سازمان تست کارت ۱۱ ${tag}`, slug: `phase19-card11-${tag}`, featureCapital: opts.featureCapital },
  })
  const category = await db.category.create({
    data: {
      ...(await computeCategoryPath(db, null)),
      organizationId: org.id,
      name: 'دستهٔ تست',
      slug: `p19-c11-cat-${tag}`,
      skuPrefix: 'P19',
      numericCode: 919,
    },
  })
  const supplier = await db.supplier.create({ data: { organizationId: org.id, name: 'تأمین‌کنندهٔ تست' } })
  const user = await db.user.create({
    data: {
      organizationId: org.id,
      email: `phase19-card11-${tag}@test.local`,
      password: 'x',
      name: 'کاربر تست',
      role: 'ADMIN',
    },
  })
  const product = await db.product.create({
    data: {
      organizationId: org.id,
      name: 'کالای تست کارت ۱۱',
      nameNormalized: 'کالای تست کارت ۱۱',
      sku: `P19-11-${tag}`,
      price: 10_000,
      categoryId: category.id,
      supplierId: supplier.id,
      skuSeq: 1,
      trackInventory: true,
      stockQty: 100,
      noBarcode: true,
    },
  })
  if (opts.withPartner) {
    await db.stakeholder.create({
      data: { organizationId: org.id, name: 'شریک تست', kind: 'PARTNER', isActive: true },
    })
  }
  return { organizationId: org.id, supplierId: supplier.id, userId: user.id, productId: product.id }
}

async function cleanupOrg(organizationId: string) {
  await db.capitalMove.deleteMany({ where: { organizationId } })
  await db.stockMove.deleteMany({ where: { organizationId } })
  await db.purchaseInvoiceItem.deleteMany({ where: { purchaseInvoice: { organizationId } } })
  await db.purchaseInvoice.deleteMany({ where: { organizationId } })
  await db.inventoryDiscrepancy.deleteMany({ where: { organizationId } })
  await db.stakeholder.deleteMany({ where: { organizationId } })
  await db.accountingPeriod.deleteMany({ where: { organizationId } })
  await db.product.deleteMany({ where: { organizationId } })
  await db.user.deleteMany({ where: { organizationId } })
  await db.supplier.deleteMany({ where: { organizationId } })
  await db.category.deleteMany({ where: { organizationId } })
  await db.organization.delete({ where: { id: organizationId } })
}

async function makeDiscrepancy(
  fx: { organizationId: string; productId: string; userId: string },
  qty: number,
  opts: { source?: 'STOCK_COUNT' | 'PRODUCTION_SHORTAGE'; productionInputId?: string | null } = {},
) {
  const row = await db.inventoryDiscrepancy.create({
    data: {
      organizationId: fx.organizationId,
      productId: fx.productId,
      source: opts.source ?? 'STOCK_COUNT',
      qty,
      systemQtyAtDiscovery: 100,
      status: 'OPEN',
      createdById: fx.userId,
      productionInputId: opts.productionInputId ?? null,
    },
    select: { id: true, organizationId: true, productId: true, qty: true, source: true, systemQtyAtDiscovery: true, productionInputId: true },
  })
  return row as DiscrepancyRecordSnapshot
}

function ctxFor(
  discrepancy: DiscrepancyRecordSnapshot,
  userId: string,
  payload: UnrecordedPurchasePayload,
  now = new Date(),
): ResolutionContext<UnrecordedPurchasePayload> {
  return { discrepancy, actorId: userId, note: 'خرید ثبت‌نشده — تست', now, payload }
}

describe('resolveUnrecordedPurchase (فاز ۱۹ کارت ۱۱)', () => {
  afterAll(async () => {
    await db.$disconnect()
  })

  describe('مسیر پایه — فاکتور CONFIRMED با یک قلم و حرکت انبار', () => {
    let fx: Awaited<ReturnType<typeof makeOrg>>

    beforeAll(async () => {
      fx = await makeOrg({ featureCapital: false })
    })

    afterAll(async () => {
      await cleanupOrg(fx.organizationId)
    })

    it('فاکتور CONFIRMED می‌شود، یک قلم و یک StockMove از نوع PURCHASE می‌سازد، لینک‌ها پر می‌شوند', async () => {
      // اضافه‌ی کشف‌شده (ق۲ پک: منفی = اضافه) — ۵ واحد بیشتر از سیستم شمارش شد.
      const discrepancy = await makeDiscrepancy(fx, -5)

      const result = await db.$transaction((tx) =>
        resolveUnrecordedPurchase(tx, ctxFor(discrepancy, fx.userId, { supplierId: fx.supplierId, amount: 500_000, invoiceDate: null })),
      )

      expect(result.purchaseInvoiceId).toBeTruthy()
      expect(result.stockMoveId).toBeTruthy()

      const invoice = await db.purchaseInvoice.findUniqueOrThrow({
        where: { id: result.purchaseInvoiceId! },
        include: { items: true },
      })
      expect(invoice.status).toBe('CONFIRMED')
      expect(invoice.confirmedAt).not.toBeNull()
      expect(invoice.items).toHaveLength(1)
      expect(invoice.items[0]!.productId).toBe(fx.productId)
      expect(invoice.items[0]!.qty).toBe(5)
      // amount گزارش‌شده با مبلغ ذخیره‌شده — unitPrice=round(500000/5)=100000 → amount
      // دقیقاً ۵×۱۰۰۰۰۰=۵۰۰۰۰۰، بدون هیچ گرد شدن، چون ۵۰۰۰۰۰ بر ۵ بخش‌پذیر است.
      expect(invoice.total).toBe(500_000)
      console.log('[card11] invoice number =', invoice.number, '| total =', invoice.total)

      const move = await db.stockMove.findUniqueOrThrow({ where: { id: result.stockMoveId! } })
      expect(move.type).toBe('PURCHASE')
      expect(move.qty).toBe(5)
      expect(move.unitCost).toBe(100_000)
      expect(move.purchaseInvoiceId).toBe(invoice.id)
      // کارت 22c: این حرکت تا پیش از این کارت هیچ‌وقت inventoryDiscrepancyId نمی‌گرفت.
      expect(move.inventoryDiscrepancyId).toBe(discrepancy.id)

      const product = await db.product.findUniqueOrThrow({ where: { id: fx.productId } })
      expect(product.currentUnitCost).toBe(100_000)
      expect(product.purchasePrice).toBe(100_000)
      // کارت 22c تصمیم ۱: منبع STOCK_COUNT (پیش‌فرض makeDiscrepancy) — موجودی روی رقم
      // شمارش‌شدهٔ fixture (۱۰۰) می‌ماند، نه ۱۰۵. حرکت خنثی‌کننده همین مغایرت را لینک دارد.
      expect(product.stockQty).toBe(100)
      const linkedMoves = await db.stockMove.findMany({ where: { organizationId: fx.organizationId, productId: fx.productId, inventoryDiscrepancyId: discrepancy.id } })
      expect(linkedMoves).toHaveLength(2)
      expect(linkedMoves.reduce((sum, m) => sum + m.qty, 0)).toBe(0)
    })

    it('PRODUCTION_SHORTAGE (کارت 22c تصمیم ۲): بدون حرکت خنثی‌کننده — همان یک حرکت +qty بالا می‌برد', async () => {
      const psFx = await makeOrg({ featureCapital: false })
      try {
        // کسری تولید از قبل موجودی را منفی کرده — مستقل از fixture سازمان مشترک بالا.
        await db.product.update({ where: { id: psFx.productId }, data: { stockQty: -5 } })
        const discrepancy = await makeDiscrepancy(psFx, 5, {
          source: 'PRODUCTION_SHORTAGE',
          productionInputId: `fake-pi-c11-${Date.now()}`,
        })

        const result = await db.$transaction((tx) =>
          resolveUnrecordedPurchase(tx, ctxFor(discrepancy, psFx.userId, { supplierId: psFx.supplierId, amount: 500_000, invoiceDate: null })),
        )

        const moves = await db.stockMove.findMany({ where: { organizationId: psFx.organizationId, productId: psFx.productId, inventoryDiscrepancyId: discrepancy.id } })
        expect(moves).toHaveLength(1) // بدون خنثی‌کننده
        expect(moves[0]!.id).toBe(result.stockMoveId)
        expect(moves[0]!.qty).toBe(5)

        const product = await db.product.findUniqueOrThrow({ where: { id: psFx.productId } })
        expect(product.stockQty).toBe(0) // -۵ + ۵ (بالابرنده)
      } finally {
        await cleanupOrg(psFx.organizationId)
      }
    })

    it('شمارهٔ فاکتور دنبالهٔ موجود سازمان را می‌گیرد، از نو شروع نمی‌کند', async () => {
      const existing = await db.purchaseInvoice.findFirstOrThrow({
        where: { organizationId: fx.organizationId },
        orderBy: { number: 'desc' },
      })
      const previousNumber = Number(existing.number)

      const discrepancy = await makeDiscrepancy(fx, -2)
      const result = await db.$transaction((tx) =>
        resolveUnrecordedPurchase(tx, ctxFor(discrepancy, fx.userId, { supplierId: fx.supplierId, amount: 200_000, invoiceDate: null })),
      )
      const invoice = await db.purchaseInvoice.findUniqueOrThrow({ where: { id: result.purchaseInvoiceId! } })
      expect(Number(invoice.number)).toBe(previousNumber + 1)
      console.log('[card11] sequence: previous =', previousNumber, '| new =', invoice.number)
    })

    it('تأمین‌کنندهٔ ناموجود — UnrecordedPurchaseSupplierNotFoundError، هیچ فاکتوری ساخته نمی‌شود', async () => {
      const discrepancy = await makeDiscrepancy(fx, -3)
      const invoicesBefore = await db.purchaseInvoice.count({ where: { organizationId: fx.organizationId } })

      await expect(
        db.$transaction((tx) =>
          resolveUnrecordedPurchase(tx, ctxFor(discrepancy, fx.userId, { supplierId: 'نامعتبر', amount: 100_000, invoiceDate: null })),
        ),
      ).rejects.toBeInstanceOf(UnrecordedPurchaseSupplierNotFoundError)

      const invoicesAfter = await db.purchaseInvoice.count({ where: { organizationId: fx.organizationId } })
      expect(invoicesAfter).toBe(invoicesBefore)
    })
  })

  describe('featureCapital — آوردهٔ اعتباری فقط وقتی روشن است', () => {
    it('featureCapital خاموش، بی‌شریک فعال — صفر CapitalMove', async () => {
      const fx = await makeOrg({ featureCapital: false })
      try {
        const discrepancy = await makeDiscrepancy(fx, -4)
        const result = await db.$transaction((tx) =>
          resolveUnrecordedPurchase(tx, ctxFor(discrepancy, fx.userId, { supplierId: fx.supplierId, amount: 400_000, invoiceDate: null })),
        )
        const moves = await db.capitalMove.count({ where: { purchaseInvoiceId: result.purchaseInvoiceId! } })
        expect(moves).toBe(0)
        console.log('[card11] featureCapital=false → CapitalMove rows =', moves)
      } finally {
        await cleanupOrg(fx.organizationId)
      }
    })

    it('featureCapital روشن، یک شریک فعال — یک CREDIT_OPEN به مبلغ کل فاکتور', async () => {
      const fx = await makeOrg({ featureCapital: true, withPartner: true })
      try {
        const discrepancy = await makeDiscrepancy(fx, -4)
        const result = await db.$transaction((tx) =>
          resolveUnrecordedPurchase(tx, ctxFor(discrepancy, fx.userId, { supplierId: fx.supplierId, amount: 400_000, invoiceDate: null })),
        )
        const moves = await db.capitalMove.findMany({ where: { purchaseInvoiceId: result.purchaseInvoiceId! } })
        expect(moves).toHaveLength(1)
        expect(moves[0]!.kind).toBe('CREDIT_OPEN')
        expect(moves[0]!.amount).toBe(400_000)
        console.log('[card11] featureCapital=true → CapitalMove =', moves[0]!.kind, moves[0]!.amount)
      } finally {
        await cleanupOrg(fx.organizationId)
      }
    })
  })

  describe('دورهٔ بسته — invoiceDate عقب‌افتاده رد می‌شود', () => {
    it('invoiceDate داخل یک دورهٔ CLOSED — UnrecordedPurchaseClosedPeriodError، هیچ‌چیز نوشته نمی‌شود', async () => {
      const fx = await makeOrg({ featureCapital: false })
      try {
        const closedStart = new Date('2024-01-01T00:00:00.000Z')
        const closedEnd = new Date('2024-03-31T23:59:59.000Z')
        await db.accountingPeriod.create({
          data: {
            organizationId: fx.organizationId,
            jalaliYear: 1402,
            quarter: 4,
            startDate: closedStart,
            endDate: closedEnd,
            status: 'CLOSED',
          },
        })

        const discrepancy = await makeDiscrepancy(fx, -6)
        const invoicesBefore = await db.purchaseInvoice.count({ where: { organizationId: fx.organizationId } })
        const movesBefore = await db.stockMove.count({ where: { organizationId: fx.organizationId } })

        const payload: UnrecordedPurchasePayload = {
          supplierId: fx.supplierId,
          amount: 600_000,
          invoiceDate: '2024-02-15',
        }

        let caught: unknown = null
        try {
          await db.$transaction((tx) => resolveUnrecordedPurchase(tx, ctxFor(discrepancy, fx.userId, payload)))
        } catch (err) {
          caught = err
        }
        expect(caught).toBeInstanceOf(UnrecordedPurchaseClosedPeriodError)
        const closedErr = caught as UnrecordedPurchaseClosedPeriodError
        expect(closedErr.jalaliYear).toBe(1402)
        expect(closedErr.quarter).toBe(4)
        console.log('[card11] closed-period reject — year', closedErr.jalaliYear, 'quarter', closedErr.quarter)

        const invoicesAfter = await db.purchaseInvoice.count({ where: { organizationId: fx.organizationId } })
        const movesAfter = await db.stockMove.count({ where: { organizationId: fx.organizationId } })
        expect(invoicesAfter).toBe(invoicesBefore)
        expect(movesAfter).toBe(movesBefore)
      } finally {
        await cleanupOrg(fx.organizationId)
      }
    })
  })
})
