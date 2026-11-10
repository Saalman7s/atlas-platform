// معیار پذیرش کارت ۱۱w (docs/bazaar/tasks/phase-19/cards/11w.md): سیم‌کشی استاتیک چهار
// نوع نتیجهٔ موج ۴ به دیسپچر — هر چهار از راه خودِ `resolveDiscrepancy` (نه هندلر
// مستقیم) سنجیده می‌شوند. RECIPE_INACCURATE با موجودی غیرمنفی effect خالی برمی‌گرداند
// و باید commit شود (نه DiscrepancyResolutionEffectMissingError)؛ یک نوع دیگر (WASTAGE،
// بدون بهای شناخته‌شده) باید هنوز با effect بی‌اثر/پرتاب رد شود — گارد فقط برای همان یک
// نوع نرم شد.
//
// 🔴 `registerResolutionKindHandler` با سیم‌کشی این کارت حذف شد (grep پیش از حذف: فقط
// همین فایل صدایش می‌زد) — پس تست رقابت دیگر از یک دوبل سبک استفاده نمی‌کند، از خودِ
// `resolveWastage` واقعی می‌گذرد؛ به همین دلیل کالای تست یک حرکت PURCHASE باقیمت‌دار
// قبلی دارد (وگرنه resolveWastage با WastageUnitCostUnknownError رد می‌کرد).
//
// بدون mock روی Prisma — همان الگوی resolve-wastage.test.ts/resolve-recipe-fix.test.ts/
// resolve-supplier-freebie.test.ts/resolve-unrecorded-purchase.test.ts؛ فیکسچرهای هر
// نوع از همان فایل‌ها کپی شده‌اند، نه بازنویسی.
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest'
import { PrismaPg } from '@prisma/adapter-pg'
import { PrismaClient } from '@prisma/bazaar-client'
import { applyMoneyExtension } from '@/lib/db'
import { applyStockMove } from './apply-stock-move'
import { DiscrepancyResolutionKindNotAllowedError } from './allowed-resolution-kinds'
import {
  DiscrepancyAlreadyResolvedError,
  DiscrepancyNotFoundError,
  DiscrepancyResolutionNoteRequiredError,
  resolveDiscrepancy,
  type ResolveDiscrepancyInput,
} from './resolve-discrepancy'
import { WastageUnitCostUnknownError } from './resolve-wastage'
import { computeCategoryPath } from '@/app/api/categories/path'

const DATABASE_URL = process.env.BAZAAR_DATABASE_URL ?? 'postgresql://atlas:atlas@localhost:5432/bazaar_db'
const db = applyMoneyExtension(new PrismaClient({ adapter: new PrismaPg({ connectionString: DATABASE_URL }) }))

describe('resolveDiscrepancy — سیم‌کشی چهار نوع نتیجهٔ موج ۴ (فاز ۱۹ کارت ۱۱w)', () => {
  let organizationId: string
  let userId: string
  let categoryId: string
  let supplierId: string

  async function makeProduct(stockQty = 0) {
    const tag = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`
    const product = await db.product.create({
      data: {
        organizationId,
        name: `کالای تست ۱۱w ${tag}`,
        nameNormalized: `کالای تست ۱۱w ${tag}`,
        sku: `P19C11W-${tag}`,
        price: 10_000,
        categoryId,
        supplierId,
        skuSeq: 1,
        trackInventory: true,
        stockQty,
        noBarcode: true,
      },
      select: { id: true },
    })
    return product.id
  }

  async function makeDiscrepancy(opts: {
    productId: string
    qty: number
    source?: 'STOCK_COUNT' | 'PRODUCTION_SHORTAGE'
    productionInputId?: string | null
  }) {
    const row = await db.inventoryDiscrepancy.create({
      data: {
        organizationId,
        productId: opts.productId,
        source: opts.source ?? 'STOCK_COUNT',
        qty: opts.qty,
        systemQtyAtDiscovery: 100,
        status: 'OPEN',
        createdById: userId,
        productionInputId: opts.productionInputId ?? null,
      },
      select: { id: true },
    })
    return row.id
  }

  beforeAll(async () => {
    const org = await db.organization.create({
      data: { name: 'سازمان تست کارت ۱۱w', slug: `phase19-card11w-${Date.now()}` },
    })
    organizationId = org.id

    const category = await db.category.create({
      data: {
        ...(await computeCategoryPath(db, null)),
        organizationId,
        name: 'دستهٔ تست ۱۱w',
        slug: `phase19-c11w-cat-${Date.now()}`,
        skuPrefix: 'P19CW',
        numericCode: 1120,
      },
    })
    categoryId = category.id

    const supplier = await db.supplier.create({ data: { organizationId, name: 'تأمین‌کنندهٔ تست ۱۱w' } })
    supplierId = supplier.id

    const user = await db.user.create({
      data: {
        organizationId,
        email: `phase19-card11w-${Date.now()}@test.local`,
        password: 'x',
        name: 'کاربر تست',
        role: 'ADMIN',
      },
    })
    userId = user.id
  })

  afterAll(async () => {
    await db.expenseDoc.deleteMany({ where: { organizationId } })
    await db.expenseAllocation.deleteMany({ where: { expenseDoc: { is: { organizationId } } } })
    await db.expenseCategory.deleteMany({ where: { organizationId } })
    await db.inventoryDiscrepancy.deleteMany({ where: { organizationId } })
    await db.stockMove.deleteMany({ where: { organizationId } })
    await db.purchaseInvoiceItem.deleteMany({ where: { purchaseInvoice: { is: { organizationId } } } })
    await db.purchaseInvoice.deleteMany({ where: { organizationId } })
    await db.productionInput.deleteMany({ where: { productionOrder: { is: { organizationId } } } })
    await db.productionOrder.deleteMany({ where: { organizationId } })
    await db.recipeInput.deleteMany({ where: { recipe: { is: { organizationId } } } })
    await db.recipe.deleteMany({ where: { organizationId } })
    await db.product.deleteMany({ where: { organizationId } })
    await db.user.deleteMany({ where: { organizationId } })
    await db.supplier.deleteMany({ where: { organizationId } })
    await db.category.deleteMany({ where: { organizationId } })
    await db.organization.delete({ where: { id: organizationId } })
    await db.$disconnect()
  })

  describe('WASTAGE — دیسپچر واقعی، نه هندلر مستقیم (منبع PRODUCTION_SHORTAGE — کارت 22c تصمیم ۲: +qty بالابرنده)', () => {
    let productId: string
    let discrepancyId: string

    beforeEach(async () => {
      productId = await makeProduct(-2) // کسری تولید از قبل موجودی را منفی کرده (ق۲)
      // یک حرکت PURCHASE باقیمت‌دار قبلی — وگرنه resolveWastage واقعی
      // WastageUnitCostUnknownError می‌دهد (پایین، تست جدا همین حالت را می‌سنجد).
      await db.$transaction((tx) =>
        applyStockMove(tx, { organizationId, productId, type: 'PURCHASE', qty: 10, unitCost: 1_000, createdById: userId }),
      )
      // کارت 22c تصمیم ۲ فقط برای PRODUCTION_SHORTAGE واقعاً یک حرکت می‌نویسد — CHECK
      // دیتابیس `production_source_has_input` این source را به productionInputId
      // غیر-null مقید می‌کند (بدون FK واقعی، فقط NOT NULL — کامنت سر resolve-supplier-
      // freebie.ts)، پس یک رشتهٔ یکتای ساختگی کافی است (WASTAGE آن را دنبال نمی‌کند).
      discrepancyId = await makeDiscrepancy({
        productId,
        qty: 2,
        source: 'PRODUCTION_SHORTAGE',
        productionInputId: `fake-pi-${Date.now()}-${Math.random()}`,
      })
    })

    it('ثبت موفق — status به RESOLVED می‌رود، StockMove (+qty) و ExpenseDoc واقعی (کارت ۰۸/22c) نوشته می‌شوند', async () => {
      const input: ResolveDiscrepancyInput = {
        discrepancyId,
        organizationId,
        actorId: userId,
        kind: 'WASTAGE',
        note: 'ضایعات — تست ۱۱w',
        payload: {},
      }
      const result = await db.$transaction((tx) => resolveDiscrepancy(tx, input))

      expect(result.stockMoveId).toBeTruthy()
      expect(result.expenseDocId).toBeTruthy()
      expect(result.purchaseInvoiceId).toBeNull()

      const move = await db.stockMove.findUniqueOrThrow({ where: { id: result.stockMoveId! } })
      expect(move.qty).toBe(2) // کارت 22c تصمیم ۲: +discrepancy.qty، نه -discrepancy.qty
      expect(move.inventoryDiscrepancyId).toBe(discrepancyId)

      const product = await db.product.findUniqueOrThrow({ where: { id: productId } })
      expect(product.stockQty).toBe(10) // -2 (شروع، کسری تولید) + ۱۰ (خرید fixture) + ۲ (ضایعات +qty) = ۱۰

      const row = await db.inventoryDiscrepancy.findUniqueOrThrow({ where: { id: discrepancyId } })
      expect(row.status).toBe('RESOLVED')
      expect(row.resolutionKind).toBe('WASTAGE')
      expect(row.stockMoveId).toBe(result.stockMoveId)
    })

    it('رقابت دوبار-ثبت روی دیسپچر واقعی — بازنده صفر StockMove تازه می‌نویسد', async () => {
      const inputFor = (note: string): ResolveDiscrepancyInput => ({
        discrepancyId,
        organizationId,
        actorId: userId,
        kind: 'WASTAGE',
        note,
        payload: {},
      })
      const before = await db.stockMove.count({ where: { organizationId, productId, type: 'ADJUSTMENT' } })

      const attempts = await Promise.allSettled([
        db.$transaction((tx) => resolveDiscrepancy(tx, inputFor('اصلاح اول'))),
        db.$transaction((tx) => resolveDiscrepancy(tx, inputFor('اصلاح دوم'))),
      ])

      const fulfilled = attempts.filter((a) => a.status === 'fulfilled')
      const rejected = attempts.filter((a) => a.status === 'rejected')
      expect(fulfilled).toHaveLength(1)
      expect(rejected).toHaveLength(1)
      expect((rejected[0] as PromiseRejectedResult).reason).toBeInstanceOf(DiscrepancyAlreadyResolvedError)

      const after = await db.stockMove.count({ where: { organizationId, productId, type: 'ADJUSTMENT' } })
      expect(after - before).toBe(1)

      const row = await db.inventoryDiscrepancy.findUniqueOrThrow({ where: { id: discrepancyId } })
      expect(row.status).toBe('RESOLVED')
    })

    it('بهای واحد ناشناخته (بدون موج ۴: بدون ورودی باقیمتی) ⟹ خطای دامنه، تراکنش کامل برمی‌گردد', async () => {
      const bareProductId = await makeProduct(0) // بدون applyStockMove باقیمت
      const bareDiscrepancyId = await makeDiscrepancy({ productId: bareProductId, qty: 2 })

      await expect(
        db.$transaction((tx) =>
          resolveDiscrepancy(tx, {
            discrepancyId: bareDiscrepancyId,
            organizationId,
            actorId: userId,
            kind: 'WASTAGE',
            note: 'ضایعات — تست ۱۱w',
            payload: {},
          }),
        ),
      ).rejects.toBeInstanceOf(WastageUnitCostUnknownError)

      // تراکنش کامل rollback شد — نه فقط effect، خودِ claim هم برگشت.
      const row = await db.inventoryDiscrepancy.findUniqueOrThrow({ where: { id: bareDiscrepancyId } })
      expect(row.status).toBe('OPEN')
      expect(row.resolutionKind).toBeNull()
    })
  })

  describe('WASTAGE — منبع STOCK_COUNT (کارت 22c تصمیم ۱): هیچ حرکت انباری نوشته نمی‌شود', () => {
    it('شمارش از قبل موجودی را به رقم واقعی رساند — ضایعات فقط سند هزینه می‌نویسد، stockQty دست‌نخورده', async () => {
      const productId = await makeProduct(75) // رقم «شمارش‌شده» — شمارش این را از قبل نوشته
      await db.$transaction((tx) =>
        applyStockMove(tx, { organizationId, productId, type: 'PURCHASE', qty: 10, unitCost: 1_000, createdById: userId }),
      )
      const discrepancyId = await makeDiscrepancy({ productId, qty: 5, source: 'STOCK_COUNT' })

      const input: ResolveDiscrepancyInput = {
        discrepancyId,
        organizationId,
        actorId: userId,
        kind: 'WASTAGE',
        note: 'ضایعات — تست 22c',
        payload: {},
      }
      const result = await db.$transaction((tx) => resolveDiscrepancy(tx, input))

      expect(result.stockMoveId).toBeNull() // کارت 22c تصمیم ۱: هیچ حرکتی نوشته نمی‌شود
      expect(result.expenseDocId).toBeTruthy()
      expect(result.purchaseInvoiceId).toBeNull()

      const product = await db.product.findUniqueOrThrow({ where: { id: productId } })
      expect(product.stockQty).toBe(75 + 10) // فقط حرکت PURCHASE fixture؛ ضایعات چیزی به آن نیفزود

      const row = await db.inventoryDiscrepancy.findUniqueOrThrow({ where: { id: discrepancyId } })
      expect(row.status).toBe('RESOLVED')
      expect(row.stockMoveId).toBeNull()
    })
  })

  describe('RECIPE_INACCURATE — effect خالی مجاز فقط برای همین نوع (کارت ۱۱w)', () => {
    it('موجودی غیرمنفی ⟹ effect خالی commit می‌شود، بدون DiscrepancyResolutionEffectMissingError', async () => {
      const outputProductId = await makeProduct(0)
      const targetProductId = await makeProduct(3) // غیرمنفی
      const recipe = await db.recipe.create({
        data: {
          organizationId,
          outputProductId,
          outputQty: 1,
          createdById: userId,
          inputs: { create: [{ productId: targetProductId, qty: 2 }] },
        },
      })
      const order = await db.productionOrder.create({
        data: { organizationId, recipeId: recipe.id, outputProductId, outputQty: 1, producedAt: new Date(), createdById: userId },
      })
      const productionInput = await db.productionInput.create({
        data: { productionOrderId: order.id, productId: targetProductId, qty: 2, unitCost: 1, amount: 2 },
      })

      const discrepancyId = await makeDiscrepancy({
        productId: targetProductId,
        qty: 1,
        source: 'PRODUCTION_SHORTAGE',
        productionInputId: productionInput.id,
      })

      const beforeMoveCount = await db.stockMove.count({ where: { organizationId } })

      const input: ResolveDiscrepancyInput = {
        discrepancyId,
        organizationId,
        actorId: userId,
        kind: 'RECIPE_INACCURATE',
        note: 'اصلاح فرمول — تست ۱۱w',
        payload: { recipeId: recipe.id, inputs: [{ productId: targetProductId, qty: 9 }] },
      }

      const result = await db.$transaction((tx) => resolveDiscrepancy(tx, input))
      expect(result.stockMoveId).toBeNull()
      expect(result.expenseDocId).toBeNull()
      expect(result.purchaseInvoiceId).toBeNull()

      const afterMoveCount = await db.stockMove.count({ where: { organizationId } })
      expect(afterMoveCount).toBe(beforeMoveCount) // صفر حرکت تازه

      const row = await db.inventoryDiscrepancy.findUniqueOrThrow({ where: { id: discrepancyId } })
      expect(row.status).toBe('RESOLVED') // commit شد، نه رد

      const inputs = await db.recipeInput.findMany({ where: { recipeId: recipe.id } })
      expect(inputs.find((i) => i.productId === targetProductId)!.qty).toBe(9)
    })
  })

  describe('SUPPLIER_FREEBIE — payload.purchaseInvoiceId از راه resolveDiscrepancy (کارت ۱۱w)', () => {
    it('ثبت موفق — قلم اشانتیون روی فاکتور CONFIRMED، لینک purchaseInvoiceId پر می‌شود', async () => {
      const productId = await makeProduct(20)
      const invoice = await db.purchaseInvoice.create({
        data: {
          organizationId,
          supplierId,
          number: `INV-11w-${Date.now()}`,
          invoiceDate: new Date(),
          subtotal: 20_000,
          discount: 0,
          total: 20_000,
          status: 'CONFIRMED',
          confirmedAt: new Date(),
          createdById: userId,
        },
        select: { id: true },
      })
      await db.purchaseInvoiceItem.create({
        data: {
          purchaseInvoiceId: invoice.id,
          productId,
          qty: 20,
          unitPrice: 1_000,
          amount: 20_000,
          discountAmount: 0,
          netAmount: 20_000,
          allocatedExpense: 0,
          landedUnitCost: 1_000,
        },
      })
      await db.stockMove.create({
        data: { organizationId, productId, type: 'PURCHASE', qty: 20, unitCost: 1_000, purchaseInvoiceId: invoice.id, createdById: userId },
      })

      const discrepancyId = await makeDiscrepancy({ productId, qty: -5 }) // اضافه کشف‌شده (ق۲: منفی=اضافه)
      const input: ResolveDiscrepancyInput = {
        discrepancyId,
        organizationId,
        actorId: userId,
        kind: 'SUPPLIER_FREEBIE',
        note: 'اشانتیون — تست ۱۱w',
        payload: { purchaseInvoiceId: invoice.id },
      }

      const result = await db.$transaction((tx) => resolveDiscrepancy(tx, input))
      expect(result.stockMoveId).toBeTruthy()
      expect(result.purchaseInvoiceId).toBe(invoice.id)
      expect(result.expenseDocId).toBeNull()

      const item = await db.purchaseInvoiceItem.findFirst({ where: { purchaseInvoiceId: invoice.id, isFreebie: true } })
      expect(item).not.toBeNull()
      expect(item!.qty).toBe(5)
      expect(item!.netAmount).toBe(0)

      const row = await db.inventoryDiscrepancy.findUniqueOrThrow({ where: { id: discrepancyId } })
      expect(row.status).toBe('RESOLVED')
      expect(row.purchaseInvoiceId).toBe(invoice.id)

      // کارت 22c تصمیم ۱: منبع STOCK_COUNT — موجودی همان رقم شمارش‌شده (۲۰) می‌ماند،
      // نه ۲۵. دو حرکت نوشته شدند (ورودی اشانتیون + خنثی‌کننده)، Σqty=۰.
      const product = await db.product.findUniqueOrThrow({ where: { id: productId } })
      expect(product.stockQty).toBe(20)
      const moves = await db.stockMove.findMany({ where: { organizationId, productId, inventoryDiscrepancyId: discrepancyId } })
      expect(moves.reduce((sum, m) => sum + m.qty, 0)).toBe(0)
      expect(moves.every((m) => m.inventoryDiscrepancyId === discrepancyId)).toBe(true)
    })
  })

  describe('UNRECORDED_PURCHASE — از راه resolveDiscrepancy (کارت ۱۱w)', () => {
    it('ثبت موفق — فاکتور خرید CONFIRMED تازه، StockMove از نوع PURCHASE', async () => {
      const productId = await makeProduct(100)
      const discrepancyId = await makeDiscrepancy({ productId, qty: -5 })

      const input: ResolveDiscrepancyInput = {
        discrepancyId,
        organizationId,
        actorId: userId,
        kind: 'UNRECORDED_PURCHASE',
        note: 'خرید ثبت‌نشده — تست ۱۱w',
        payload: { supplierId, amount: 50_000 },
      }

      const result = await db.$transaction((tx) => resolveDiscrepancy(tx, input))
      expect(result.stockMoveId).toBeTruthy()
      expect(result.purchaseInvoiceId).toBeTruthy()
      expect(result.expenseDocId).toBeNull()

      const invoice = await db.purchaseInvoice.findUniqueOrThrow({ where: { id: result.purchaseInvoiceId! } })
      expect(invoice.status).toBe('CONFIRMED')
      expect(invoice.total).toBe(50_000)

      const row = await db.inventoryDiscrepancy.findUniqueOrThrow({ where: { id: discrepancyId } })
      expect(row.status).toBe('RESOLVED')

      // کارت 22c تصمیم ۱: منبع STOCK_COUNT — موجودی همان رقم شمارش‌شده (۱۰۰) می‌ماند،
      // نه ۱۰۵. حرکت اصلی هم اکنون inventoryDiscrepancyId دارد (کارت ۲۲: قبلاً نداشت).
      const product = await db.product.findUniqueOrThrow({ where: { id: productId } })
      expect(product.stockQty).toBe(100)
      const moves = await db.stockMove.findMany({ where: { organizationId, productId, inventoryDiscrepancyId: discrepancyId } })
      expect(moves.reduce((sum, m) => sum + m.qty, 0)).toBe(0)
      expect(moves.find((m) => m.id === result.stockMoveId)).toBeTruthy()
    })
  })

  describe('گاردهای مشترک دیسپچر — دست‌نخورده پس از سیم‌کشی تازه', () => {
    it('توضیح خالی — DiscrepancyResolutionNoteRequiredError، هیچ تغییری روی ردیف نمی‌افتد', async () => {
      const productId = await makeProduct(0)
      await db.$transaction((tx) =>
        applyStockMove(tx, { organizationId, productId, type: 'PURCHASE', qty: 10, unitCost: 1_000, createdById: userId }),
      )
      const discrepancyId = await makeDiscrepancy({ productId, qty: 1 })

      await expect(
        db.$transaction((tx) =>
          resolveDiscrepancy(tx, { discrepancyId, organizationId, actorId: userId, kind: 'WASTAGE', note: '   ', payload: {} }),
        ),
      ).rejects.toBeInstanceOf(DiscrepancyResolutionNoteRequiredError)

      const row = await db.inventoryDiscrepancy.findUniqueOrThrow({ where: { id: discrepancyId } })
      expect(row.status).toBe('OPEN')
    })

    it('مغایرت سازمان دیگر — DiscrepancyNotFoundError (۴۰۴ در route)', async () => {
      const otherOrg = await db.organization.create({
        data: { name: 'سازمان دیگر — تست ۱۱w', slug: `phase19-card11w-other-${Date.now()}` },
      })
      const productId = await makeProduct(0)
      const discrepancyId = await makeDiscrepancy({ productId, qty: 1 })
      try {
        await expect(
          db.$transaction((tx) =>
            resolveDiscrepancy(tx, {
              discrepancyId,
              organizationId: otherOrg.id,
              actorId: userId,
              kind: 'WASTAGE',
              note: 'x',
              payload: {},
            }),
          ),
        ).rejects.toBeInstanceOf(DiscrepancyNotFoundError)
      } finally {
        await db.organization.delete({ where: { id: otherOrg.id } })
      }
    })
  })

  describe('دروازهٔ نوع/جهت — کارت 22c تصمیم ۳', () => {
    it('STOCK_COUNT qty>0 (کسری) + SUPPLIER_FREEBIE نامتناظر ⟹ ۴۲۲ نام‌دار، صفر نوشتن', async () => {
      const productId = await makeProduct(10)
      const discrepancyId = await makeDiscrepancy({ productId, qty: 3, source: 'STOCK_COUNT' }) // کسری

      await expect(
        db.$transaction((tx) =>
          resolveDiscrepancy(tx, {
            discrepancyId,
            organizationId,
            actorId: userId,
            kind: 'SUPPLIER_FREEBIE',
            note: 'آزمون دروازه',
            payload: { purchaseInvoiceId: 'no-such-invoice' },
          }),
        ),
      ).rejects.toBeInstanceOf(DiscrepancyResolutionKindNotAllowedError)

      const row = await db.inventoryDiscrepancy.findUniqueOrThrow({ where: { id: discrepancyId } })
      expect(row.status).toBe('OPEN') // رد شد پیش از قفل خوش‌بینانه — status دست‌نخورده
      expect(row.resolutionKind).toBeNull()
    })

    it('STOCK_COUNT qty<0 (مازاد) + WASTAGE نامتناظر ⟹ ۴۲۲ نام‌دار', async () => {
      const productId = await makeProduct(10)
      const discrepancyId = await makeDiscrepancy({ productId, qty: -3, source: 'STOCK_COUNT' }) // مازاد

      await expect(
        db.$transaction((tx) =>
          resolveDiscrepancy(tx, { discrepancyId, organizationId, actorId: userId, kind: 'WASTAGE', note: 'آزمون دروازه', payload: {} }),
        ),
      ).rejects.toBeInstanceOf(DiscrepancyResolutionKindNotAllowedError)
    })
  })
})
