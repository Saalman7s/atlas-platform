// معیار پذیرش کارت ۱۰ (docs/bazaar/tasks/phase-19/cards/10.md) + کارت ۱۰c (بازسرشکن
// واقعی پس از نتیجه، docs/bazaar/tasks/phase-19/cards/10c.md): موارد نام‌دار —
// (۱) قلم تازه netAmount=0 و total فاکتور پیش/پس بایت‌به‌بایت یکسان،
// (۲) بدون حمل: landedUnitCost بقیهٔ اقلام دست‌نخورده و قلم اشانتیون صفر،
// (۲′) با حمل: بازسرشکن واقعی به نسبت qty — عدد دستی کارت ۱۰c (۲۰@۱۰۰۰ + حمل ۲٬۵۰۰ ⟹
//      سهم ۲٬۰۰۰/۵۰۰، landedUnitCost قلم پرداختی ۱٬۱۰۰ و اشانتیون ۱۰۰)،
// (۳) بدون حمل: unitCost حرکت انبار صفر است نه null؛ با حمل: همان landedUnitCost
//     تازهٔ قلم اشانتیون (کامنت سر resolve-supplier-freebie.ts: «شناخته‌شده در لحظهٔ
//     ثبت» بعد از بازسرشکن، نه هاردکد ۰)،
// (۴) بهای میانگین موزون پس از اشانتیون = (بهای کل قبلی) ÷ (مقدار تازه)، با عدد دستی —
//     هم بدون حمل هم با حمل.
//
// بدون mock روی Prisma — همان الگوی resolve-discrepancy.test.ts (کارت ۰۷): دیتابیس
// واقعی، تراکنش واقعی. این تست resolveSupplierFreebie را مستقیم صدا می‌زند، نه از راه
// resolveDiscrepancy — این فایل خودش qty/freight کنترل‌شده می‌سازد و دوباره نیازی به
// دیسپچر کامل ندارد؛ wiring در registry خودش را کارت ۱۱w/resolve-discrepancy.test.ts
// پوشش می‌دهد.
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest'
import { PrismaPg } from '@prisma/adapter-pg'
import { PrismaClient } from '@prisma/bazaar-client'
import { applyMoneyExtension } from '@/lib/db'
import { sumRial } from '@/lib/money/decimal'
import { movingAverageCostAt } from './valuation'
import {
  SupplierFreebieInvoiceNotConfirmedError,
  SupplierFreebieInvoiceNotFoundError,
  SupplierFreebieQtyError,
  resolveSupplierFreebie,
} from './resolve-supplier-freebie'
import type { DiscrepancyRecordSnapshot, ResolutionContext, SupplierFreebiePayload } from './resolve-discrepancy'
import { computeCategoryPath } from '@/app/api/categories/path'

const DATABASE_URL = process.env.BAZAAR_DATABASE_URL
if (!DATABASE_URL) throw new Error('BAZAAR_DATABASE_URL لازم است — روی یک دیتابیس scratch اجرا کنید')
const db = applyMoneyExtension(new PrismaClient({ adapter: new PrismaPg({ connectionString: DATABASE_URL }) }))

describe('resolveSupplierFreebie (فاز ۱۹ کارت ۱۰)', () => {
  let organizationId: string
  let productId: string
  let userId: string
  let supplierId: string
  let categoryId: string

  beforeAll(async () => {
    const org = await db.organization.create({
      data: { name: 'سازمان تست کارت ۱۰', slug: `phase19-card10-${Date.now()}` },
    })
    organizationId = org.id

    const category = await db.category.create({
      data: {
        ...(await computeCategoryPath(db, null)),
        organizationId,
        name: 'دستهٔ تست ۱۰',
        slug: `phase19-c10-cat-${Date.now()}`,
        skuPrefix: 'P19',
        numericCode: 1019,
      },
    })
    categoryId = category.id

    const supplier = await db.supplier.create({ data: { organizationId, name: 'تأمین‌کنندهٔ تست ۱۰' } })
    supplierId = supplier.id

    const user = await db.user.create({
      data: {
        organizationId,
        email: `phase19-card10-${Date.now()}@test.local`,
        password: 'x',
        name: 'کاربر تست ۱۰',
        role: 'ADMIN',
      },
    })
    userId = user.id
  })

  afterAll(async () => {
    await db.inventoryDiscrepancy.deleteMany({ where: { organizationId } })
    await db.stockMove.deleteMany({ where: { organizationId } })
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

  let invoiceId: string
  let originalItemId: string
  let discrepancy: DiscrepancyRecordSnapshot

  beforeEach(async () => {
    const product = await db.product.create({
      data: {
        organizationId,
        name: 'کالای تست کارت ۱۰',
        nameNormalized: 'کالای تست کارت ۱۰',
        sku: `P19-10-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
        price: 10_000,
        categoryId,
        supplierId,
        skuSeq: 1,
        trackInventory: true,
        stockQty: 0,
        noBarcode: true,
      },
    })
    productId = product.id

    // فاکتور خرید تأییدشده: ۲۰ واحد @۱۰۰۰ ریال خالص — همان بهایی که قرار است با
    // اشانتیون ۵ واحدی @۰ میانگین‌گیری شود (مورد ۴ معیار پذیرش).
    const invoice = await db.purchaseInvoice.create({
      data: {
        organizationId,
        supplierId,
        number: `INV-10-${Date.now()}`,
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
    invoiceId = invoice.id

    const item = await db.purchaseInvoiceItem.create({
      data: {
        purchaseInvoiceId: invoiceId,
        productId,
        qty: 20,
        unitPrice: 1_000,
        amount: 20_000,
        discountAmount: 0,
        netAmount: 20_000,
        allocatedExpense: 0,
        landedUnitCost: 1_000,
      },
      select: { id: true },
    })
    originalItemId = item.id

    // حرکت PURCHASE واقعی همان فاکتور — تا میانگین موزون متحرک چیزی برای خواندن داشته باشد.
    await db.stockMove.create({
      data: {
        organizationId,
        productId,
        type: 'PURCHASE',
        qty: 20,
        unitCost: 1_000,
        purchaseInvoiceId: invoiceId,
        createdById: userId,
      },
    })
    await db.product.update({ where: { id: productId }, data: { stockQty: 20, purchasePrice: 1_000, currentUnitCost: 1_000 } })

    // منبع STOCK_COUNT در تست انتخاب شد (نه PRODUCTION_SHORTAGE) تا فیکسچر سند تولید
    // لازم نداشته باشد — CHECK دیتابیس `production_source_has_input` فقط
    // PRODUCTION_SHORTAGE را به productionInputId غیر-null مقید می‌کند، نه STOCK_COUNT،
    // و resolveSupplierFreebie خودش روی source شاخه نمی‌زند (فقط |qty| را می‌خواند).
    const row = await db.inventoryDiscrepancy.create({
      data: {
        organizationId,
        productId,
        source: 'STOCK_COUNT',
        qty: 5,
        systemQtyAtDiscovery: 0,
        status: 'OPEN',
        createdById: userId,
      },
      select: { id: true, organizationId: true, productId: true, qty: true, source: true, systemQtyAtDiscovery: true, productionInputId: true },
    })
    discrepancy = row
  })

  afterEach(async () => {
    await db.inventoryDiscrepancy.deleteMany({ where: { organizationId } })
    await db.stockMove.deleteMany({ where: { organizationId } })
    await db.expenseAllocation.deleteMany({ where: { expenseDoc: { is: { organizationId } } } })
    await db.expenseDoc.deleteMany({ where: { organizationId } })
    await db.purchaseInvoiceItem.deleteMany({ where: { purchaseInvoice: { is: { organizationId } } } })
    await db.purchaseInvoice.deleteMany({ where: { organizationId } })
    await db.product.deleteMany({ where: { organizationId } })
  })

  function ctx(payload: SupplierFreebiePayload): ResolutionContext<SupplierFreebiePayload> {
    return { discrepancy, actorId: userId, note: 'بررسی اشانتیون — تست', now: new Date(), payload }
  }

  it('قلم تازه netAmount=0 دارد و total فاکتور پیش/پس بایت‌به‌بایت یکسان است', async () => {
    const before = await db.purchaseInvoice.findUniqueOrThrow({ where: { id: invoiceId }, select: { total: true, subtotal: true } })

    await db.$transaction((tx) => resolveSupplierFreebie(tx, ctx({ purchaseInvoiceId: invoiceId })))

    const after = await db.purchaseInvoice.findUniqueOrThrow({ where: { id: invoiceId }, select: { total: true, subtotal: true } })
    expect(after.total).toBe(before.total)
    expect(after.subtotal).toBe(before.subtotal)

    const items = await db.purchaseInvoiceItem.findMany({ where: { purchaseInvoiceId: invoiceId }, orderBy: { id: 'asc' } })
    const freebie = items.find((i) => i.isFreebie)
    expect(freebie).toBeDefined()
    expect(freebie!.netAmount).toBe(0)
    expect(freebie!.amount).toBe(0)
    expect(freebie!.discountAmount).toBe(0)
    expect(freebie!.unitPrice).toBe(0)
    expect(freebie!.qty).toBe(5)
  })

  it('بدون حمل: landedUnitCost قلم اصلی دست‌نخورده می‌ماند و قلم اشانتیون صفر می‌شود (چیزی برای تقسیم نیست)', async () => {
    const beforeOriginal = await db.purchaseInvoiceItem.findUniqueOrThrow({ where: { id: originalItemId } })

    await db.$transaction((tx) => resolveSupplierFreebie(tx, ctx({ purchaseInvoiceId: invoiceId })))

    const afterOriginal = await db.purchaseInvoiceItem.findUniqueOrThrow({ where: { id: originalItemId } })
    expect(afterOriginal.landedUnitCost).toBe(beforeOriginal.landedUnitCost)
    expect(afterOriginal.allocatedExpense).toBe(beforeOriginal.allocatedExpense)

    const freebie = await db.purchaseInvoiceItem.findFirstOrThrow({ where: { purchaseInvoiceId: invoiceId, isFreebie: true } })
    expect(freebie.allocatedExpense).toBe(0)
    expect(freebie.landedUnitCost).toBe(0)
  })

  it('با حمل: بازسرشکن واقعی به نسبت qty — عدد دستی کارت ۱۰c (۲۰@۱۰۰۰ + حمل ۲٬۵۰۰، اشانتیون ۵)', async () => {
    // سند هزینهٔ حمل، پیش از نتیجهٔ اشانتیون، ۱۰۰٪ سرشکن‌شده به قلم اصلی — تنها قلم
    // موجود در آن لحظه. resolveSupplierFreebie باید این تخصیص را به نسبت qty (۲۰ و ۵)
    // دوباره بسازد، نه آن‌طور که بود رها کند.
    const category = await db.expenseCategory.create({
      data: { organizationId, name: 'حمل ورودی — تست ۱۰c', stage: 'PURCHASE', kind: 'PRODUCT_COST' },
    })
    const expenseDoc = await db.expenseDoc.create({
      data: {
        organizationId,
        expenseCategoryId: category.id,
        title: 'حمل فاکتور تست ۱۰c',
        amount: 2_500,
        occurredAt: new Date(),
        sourcePurchaseInvoiceId: invoiceId,
        createdById: userId,
      },
    })
    await db.expenseAllocation.create({
      data: { expenseDocId: expenseDoc.id, purchaseInvoiceItemId: originalItemId, amount: 2_500 },
    })
    await db.purchaseInvoiceItem.update({
      where: { id: originalItemId },
      data: { allocatedExpense: 2_500, landedUnitCost: Math.round((20_000 + 2_500) / 20) },
    })

    await db.$transaction((tx) => resolveSupplierFreebie(tx, ctx({ purchaseInvoiceId: invoiceId })))

    // دستی: وزن qty ⟹ ۲۰/۲۵ و ۵/۲۵ از ۲٬۵۰۰ = ۲٬۰۰۰ و ۵۰۰.
    const afterOriginal = await db.purchaseInvoiceItem.findUniqueOrThrow({ where: { id: originalItemId } })
    expect(afterOriginal.allocatedExpense).toBe(2_000)
    expect(afterOriginal.landedUnitCost).toBe(1_100) // (۲۰٬۰۰۰+۲٬۰۰۰)÷۲۰

    const freebie = await db.purchaseInvoiceItem.findFirstOrThrow({ where: { purchaseInvoiceId: invoiceId, isFreebie: true } })
    expect(freebie.allocatedExpense).toBe(500)
    expect(freebie.landedUnitCost).toBe(100) // (۰+۵۰۰)÷۵

    const expenseTotalAfter = await db.expenseAllocation.aggregate({
      where: { expenseDocId: expenseDoc.id },
      _sum: { amount: true },
    })
    expect(sumRial(expenseTotalAfter._sum.amount)).toBe(2_500) // هیچ ریالی در بازسرشکن گم نشده
  })

  it('بدون حمل: حرکت انبار اشانتیون unitCost=0 دارد، نه null، و به مغایرت/فاکتور لینک می‌شود', async () => {
    const result = await db.$transaction((tx) => resolveSupplierFreebie(tx, ctx({ purchaseInvoiceId: invoiceId })))

    expect(result.stockMoveId).toBeTruthy()
    expect(result.purchaseInvoiceId).toBe(invoiceId)

    const move = await db.stockMove.findUniqueOrThrow({ where: { id: result.stockMoveId! } })
    expect(move.unitCost).toBe(0)
    expect(move.unitCost).not.toBeNull()
    expect(move.qty).toBe(5)
    expect(move.type).toBe('ADJUSTMENT')
    expect(move.purchaseInvoiceId).toBe(invoiceId)
    expect(move.inventoryDiscrepancyId).toBe(discrepancy.id)

    // کارت 22c تصمیم ۱: discrepancy.source اینجا STOCK_COUNT است (بالای فایل) — یک
    // حرکت خنثی‌کننده هم باید نوشته شده باشد، Σqty دو حرکتِ همین مغایرت صفر.
    const linkedMoves = await db.stockMove.findMany({ where: { organizationId, productId, inventoryDiscrepancyId: discrepancy.id } })
    expect(linkedMoves).toHaveLength(2)
    expect(linkedMoves.reduce((sum, m) => sum + m.qty, 0)).toBe(0)
  })

  it('با حمل: حرکت انبار اشانتیون landedUnitCost تازهٔ بعد از بازسرشکن را حمل می‌کند (۱۰۰)، نه صفر هاردکد', async () => {
    const category = await db.expenseCategory.create({
      data: { organizationId, name: 'حمل ورودی — تست ۱۰c-حرکت', stage: 'PURCHASE', kind: 'PRODUCT_COST' },
    })
    const expenseDoc = await db.expenseDoc.create({
      data: {
        organizationId,
        expenseCategoryId: category.id,
        title: 'حمل فاکتور تست ۱۰c-حرکت',
        amount: 2_500,
        occurredAt: new Date(),
        sourcePurchaseInvoiceId: invoiceId,
        createdById: userId,
      },
    })
    await db.expenseAllocation.create({
      data: { expenseDocId: expenseDoc.id, purchaseInvoiceItemId: originalItemId, amount: 2_500 },
    })
    await db.purchaseInvoiceItem.update({
      where: { id: originalItemId },
      data: { allocatedExpense: 2_500, landedUnitCost: Math.round((20_000 + 2_500) / 20) },
    })

    const result = await db.$transaction((tx) => resolveSupplierFreebie(tx, ctx({ purchaseInvoiceId: invoiceId })))

    const move = await db.stockMove.findUniqueOrThrow({ where: { id: result.stockMoveId! } })
    expect(move.unitCost).toBe(100)
    expect(move.unitCost).not.toBeNull()
  })

  it('بدون حمل: بهای میانگین موزون پس از اشانتیون = (بهای کل قبلی) ÷ (مقدار تازه) — عدد دستی: ۲۰@۱۰۰۰ + ۵@۰ ⟹ ۸۰۰', async () => {
    const before = await db.stockMove.findMany({ where: { organizationId, productId }, select: { productId: true, qty: true, unitCost: true, createdAt: true } })
    const beforeAvg = movingAverageCostAt(before, new Date(Date.now() + 1000))
    expect(beforeAvg).toBe(1_000) // ۲۰ واحد @۱۰۰۰ ریال، بهای کل = ۲۰٬۰۰۰

    await db.$transaction((tx) => resolveSupplierFreebie(tx, ctx({ purchaseInvoiceId: invoiceId })))

    const after = await db.stockMove.findMany({ where: { organizationId, productId }, select: { productId: true, qty: true, unitCost: true, createdAt: true } })
    const afterAvg = movingAverageCostAt(after, new Date(Date.now() + 1000))
    // دستی: (۲۰×۱۰۰۰ + ۵×۰) ÷ (۲۰+۵) = ۲۰٬۰۰۰ ÷ ۲۵ = ۸۰۰ — دقیقاً (بهای کل قبلی) ÷ (مقدار تازه)
    expect(afterAvg).toBe(800)
    expect(20_000 / 25).toBe(800)

    const product = await db.product.findUniqueOrThrow({ where: { id: productId } })
    // کارت 22c تصمیم ۱: STOCK_COUNT — شمارش از قبل موجودی را به ۲۰ رساند؛ حل مغایرت
    // آن را دست‌نمی‌زند (نه ۲۵) — حرکت خنثی‌کننده Σqty را صفر نگه می‌دارد، میانگین
    // (بالا، ۸۰۰) هنوز بهای رسید را می‌بیند چون خنثی‌کننده خروج است، نه ورود باقیمت.
    expect(product.stockQty).toBe(20)
    // سند کارت: Product.purchasePrice/currentUnitCost دست‌نخورده می‌مانند.
    expect(product.purchasePrice).toBe(1_000)
    expect(product.currentUnitCost).toBe(1_000)
  })

  it('با حمل: بهای میانگین موزون پس از اشانتیون حرکت ۱۰۰@۵ را هم حساب می‌کند — عدد دستی: ۲۰@۱۰۰۰ + ۵@۱۰۰ ⟹ ۸۲۰', async () => {
    const category = await db.expenseCategory.create({
      data: { organizationId, name: 'حمل ورودی — تست ۱۰c-میانگین', stage: 'PURCHASE', kind: 'PRODUCT_COST' },
    })
    const expenseDoc = await db.expenseDoc.create({
      data: {
        organizationId,
        expenseCategoryId: category.id,
        title: 'حمل فاکتور تست ۱۰c-میانگین',
        amount: 2_500,
        occurredAt: new Date(),
        sourcePurchaseInvoiceId: invoiceId,
        createdById: userId,
      },
    })
    await db.expenseAllocation.create({
      data: { expenseDocId: expenseDoc.id, purchaseInvoiceItemId: originalItemId, amount: 2_500 },
    })
    await db.purchaseInvoiceItem.update({
      where: { id: originalItemId },
      data: { allocatedExpense: 2_500, landedUnitCost: Math.round((20_000 + 2_500) / 20) },
    })

    await db.$transaction((tx) => resolveSupplierFreebie(tx, ctx({ purchaseInvoiceId: invoiceId })))

    const after = await db.stockMove.findMany({ where: { organizationId, productId }, select: { productId: true, qty: true, unitCost: true, createdAt: true } })
    const afterAvg = movingAverageCostAt(after, new Date(Date.now() + 1000))
    // دستی: (۲۰×۱۰۰۰ + ۵×۱۰۰) ÷ (۲۰+۵) = (۲۰٬۰۰۰+۵۰۰) ÷ ۲۵ = ۲۰٬۵۰۰ ÷ ۲۵ = ۸۲۰
    expect(afterAvg).toBe(820)
    expect((20_000 + 500) / 25).toBe(820)
  })

  it('PRODUCTION_SHORTAGE (کارت 22c تصمیم ۲): بدون حرکت خنثی‌کننده — همان یک حرکت +qty بالا می‌برد', async () => {
    const psDiscrepancy: ResolutionContext<SupplierFreebiePayload>['discrepancy'] = {
      ...discrepancy,
      source: 'PRODUCTION_SHORTAGE',
      productionInputId: `fake-pi-c10-${Date.now()}`,
    }

    const result = await db.$transaction((tx) =>
      resolveSupplierFreebie(tx, { ...ctx({ purchaseInvoiceId: invoiceId }), discrepancy: psDiscrepancy }),
    )

    const moves = await db.stockMove.findMany({ where: { organizationId, productId, inventoryDiscrepancyId: psDiscrepancy.id } })
    expect(moves).toHaveLength(1) // بدون خنثی‌کننده
    expect(moves[0]!.id).toBe(result.stockMoveId)
    expect(moves[0]!.qty).toBe(5)

    const product = await db.product.findUniqueOrThrow({ where: { id: productId } })
    expect(product.stockQty).toBe(25) // ۲۰ (fixture) + ۵ (بالابرنده)
  })

  it('فاکتور ناموجود را رد می‌کند', async () => {
    await expect(db.$transaction((tx) => resolveSupplierFreebie(tx, ctx({ purchaseInvoiceId: 'no-such-invoice' })))).rejects.toThrow(
      SupplierFreebieInvoiceNotFoundError,
    )
  })

  it('فاکتور DRAFT (تأییدنشده) را رد می‌کند', async () => {
    const draft = await db.purchaseInvoice.create({
      data: {
        organizationId,
        supplierId,
        number: `INV-10-draft-${Date.now()}`,
        invoiceDate: new Date(),
        subtotal: 0,
        discount: 0,
        total: 0,
        status: 'DRAFT',
        createdById: userId,
      },
      select: { id: true },
    })
    await expect(db.$transaction((tx) => resolveSupplierFreebie(tx, ctx({ purchaseInvoiceId: draft.id })))).rejects.toThrow(
      SupplierFreebieInvoiceNotConfirmedError,
    )
  })

  it('مقدار مغایرتِ صفر را رد می‌کند (دفاع دوم — CHECK دیتابیس qty<>0 عملاً جلویش را می‌گیرد)', async () => {
    const zeroQtyCtx: ResolutionContext<SupplierFreebiePayload> = {
      ...ctx({ purchaseInvoiceId: invoiceId }),
      discrepancy: { ...discrepancy, qty: 0 },
    }
    await expect(db.$transaction((tx) => resolveSupplierFreebie(tx, zeroQtyCtx))).rejects.toThrow(SupplierFreebieQtyError)
  })
})
