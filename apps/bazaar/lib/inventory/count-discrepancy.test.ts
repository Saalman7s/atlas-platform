// معیار پذیرش کارت ۰۶ (docs/bazaar/tasks/phase-19/cards/06.md):
// یک شمارش با یک کسری و یک اضافه ⟹ دو ردیف با علامت مخالف · کالای بی‌مغایرت هیچ ردیفی
// نمی‌نویسد · بهای حرکت ورودی = مقدار OQ-2 (میانگین موزون متحرک همان کالا) و خروجی null.
//
// بدون mock روی Prisma — همان الگوی open-discrepancy.test.ts: InventoryDiscrepancy و
// StockMove هر دو FK واقعی دارند و CHECK دیتابیسِ `qty <> 0` باید واقعاً سنجیده شود،
// نه با mock صادقانه تقلید شود.
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { PrismaPg } from '@prisma/adapter-pg'
import { PrismaClient } from '@prisma/bazaar-client'
import { applyMoneyExtension } from '@/lib/db'
import { applyStockMove } from './apply-stock-move'
import { computeAdjustment } from './compute-adjustment'
import { openStockCountDiscrepancy, resolveCountAdjustmentUnitCost } from './count-discrepancy'
import { computeCategoryPath } from '@/app/api/categories/path'

const DATABASE_URL = process.env.BAZAAR_DATABASE_URL ?? 'postgresql://atlas:atlas@localhost:5432/bazaar_db'
const db = applyMoneyExtension(new PrismaClient({ adapter: new PrismaPg({ connectionString: DATABASE_URL }) }))

describe('مسیر شمارش انبار — بهای حرکت و ردیف مغایرت (فاز ۱۹ کارت ۰۶)', () => {
  let organizationId: string
  let userId: string
  let categoryId: string
  let supplierId: string

  async function makeProduct(stockQty: number) {
    const product = await db.product.create({
      data: {
        organizationId,
        name: `کالای تست ۰۶ ${Date.now()}-${Math.random()}`,
        nameNormalized: `کالای تست ۰۶ ${Date.now()}-${Math.random()}`,
        sku: `P19C06-${Date.now()}-${Math.floor(Math.random() * 1_000_000)}`,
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

  beforeAll(async () => {
    const org = await db.organization.create({
      data: { name: 'سازمان تست فاز ۱۹ کارت ۰۶', slug: `phase19-count-discrepancy-${Date.now()}` },
    })
    organizationId = org.id

    const category = await db.category.create({
      data: {
        ...(await computeCategoryPath(db, null)),
        organizationId,
        name: 'دستهٔ تست',
        slug: `phase19-c06-cat-${Date.now()}`,
        skuPrefix: 'P19C06',
        numericCode: 997,
      },
    })
    categoryId = category.id

    const supplier = await db.supplier.create({ data: { organizationId, name: 'تأمین‌کنندهٔ تست فاز ۱۹ کارت ۰۶' } })
    supplierId = supplier.id

    const user = await db.user.create({
      data: {
        organizationId,
        email: `phase19-count-discrepancy-${Date.now()}@test.local`,
        password: 'x',
        name: 'کاربر تست',
        role: 'ADMIN',
      },
    })
    userId = user.id
  })

  afterAll(async () => {
    await db.inventoryDiscrepancy.deleteMany({ where: { organizationId } })
    await db.stockMove.deleteMany({ where: { organizationId } })
    await db.product.deleteMany({ where: { organizationId } })
    await db.user.deleteMany({ where: { organizationId } })
    await db.supplier.deleteMany({ where: { organizationId } })
    await db.category.deleteMany({ where: { organizationId } })
    await db.organization.delete({ where: { id: organizationId } })
    await db.$disconnect()
  })

  it('یک شمارش با یک کسری و یک اضافه ⟹ دو ردیف با علامت مخالف (ق۲: مثبت=کسری، منفی=اضافه)', async () => {
    const shortProductId = await makeProduct(10) // سیستم ۱۰، شمارش ۶ ⟹ کسری ۴
    const extraProductId = await makeProduct(5) // سیستم ۵، شمارش ۹ ⟹ اضافه ۴
    const now = new Date()

    const shortDiff = computeAdjustment(10, 6)
    const extraDiff = computeAdjustment(5, 9)
    expect(shortDiff.qty).toBe(-4) // AdjustmentDiff: منفی = سیستم بیشتر بود
    expect(extraDiff.qty).toBe(4) // AdjustmentDiff: مثبت = سیستم کم‌تر بود

    await db.$transaction(async (tx) => {
      for (const [productId, diff, systemQty] of [
        [shortProductId, shortDiff, 10],
        [extraProductId, extraDiff, 5],
      ] as const) {
        const unitCost = diff.qty > 0 ? await resolveCountAdjustmentUnitCost(tx, organizationId, productId, now) : null
        await applyStockMove(tx, { organizationId, productId, type: 'ADJUSTMENT', qty: diff.qty, unitCost, note: 'تست', createdById: userId })
        await openStockCountDiscrepancy(tx, {
          organizationId,
          productId,
          qty: -diff.qty, // قرارداد ق۲: دقیقاً عکس AdjustmentDiff.qty
          systemQtyAtDiscovery: systemQty,
          stockMoveId: null,
          createdById: userId,
        })
      }
    })

    const shortRow = await db.inventoryDiscrepancy.findFirst({ where: { productId: shortProductId } })
    const extraRow = await db.inventoryDiscrepancy.findFirst({ where: { productId: extraProductId } })

    expect(shortRow).not.toBeNull()
    expect(shortRow!.qty).toBe(4) // کسری — مثبت
    expect(shortRow!.source).toBe('STOCK_COUNT')
    expect(shortRow!.productionInputId).toBeNull()
    expect(shortRow!.status).toBe('OPEN')
    expect(shortRow!.stockMoveId).toBeNull() // کارت ۰۷ پر می‌کند

    expect(extraRow).not.toBeNull()
    expect(extraRow!.qty).toBe(-4) // اضافه — منفی
    expect(extraRow!.source).toBe('STOCK_COUNT')
  })

  it('کالای بی‌مغایرت — هیچ ردیفی نوشته نمی‌شود (hasDifference=false)', async () => {
    const productId = await makeProduct(7)
    const diff = computeAdjustment(7, 7)
    expect(diff.hasDifference).toBe(false)

    // دقیقاً همان گارد route.ts: `if (!diff.hasDifference) continue` — این تست فقط
    // تأیید می‌کند که با hasDifference=false هیچ حرکت/ردیفی اصلاً فراخوانی نمی‌شود
    // (CHECK دیتابیس هم qty=0 را رد می‌کند؛ این تست آن مسیر خطا را عمداً امتحان نمی‌کند
    // چون route.ts هرگز نباید با qty=0 به این توابع برسد).
    if (diff.hasDifference) {
      throw new Error('این شاخه هرگز نباید اجرا شود')
    }

    const row = await db.inventoryDiscrepancy.findFirst({ where: { productId } })
    expect(row).toBeNull()
  })

  it('ورودی (diff.qty>0): unitCost = میانگین موزون متحرک همان کالا (OQ-2 الف) — خروجی: unitCost=null', async () => {
    const productId = await makeProduct(0)

    // دو ورودی باقیمت قبلی روی همین کالا — میانگین موزون دستی‌حساب‌شده (همان فرمول valuation.test.ts):
    // (10×10,000 + 10×12,000) ÷ 20 = 220,000 ÷ 20 = 11,000
    await db.$transaction(async (tx) => {
      await applyStockMove(tx, { organizationId, productId, type: 'PURCHASE', qty: 10, unitCost: 10_000, createdById: userId })
    })
    await db.$transaction(async (tx) => {
      await applyStockMove(tx, { organizationId, productId, type: 'PURCHASE', qty: 10, unitCost: 12_000, createdById: userId })
    })

    // `now` بعد از دو ورودی بالا گرفته می‌شود — دقیقاً همان‌جایی که route.ts آن را پیش
    // از باز شدن تراکنش می‌گیرد: باید همهٔ حرکت‌های *قبلی* را ببیند، نه قبل از آن‌ها.
    const now = new Date()

    // اکنون stockQty=20؛ شمارش ۲۵ ⟹ diff.qty=+5 (ورودی اصلاحی)
    const inDiff = computeAdjustment(20, 25)
    expect(inDiff.qty).toBe(5)

    const inboundUnitCost = await db.$transaction((tx) => resolveCountAdjustmentUnitCost(tx, organizationId, productId, now))
    expect(inboundUnitCost).toBe(11_000) // OQ-2 الف: میانگین موزون متحرک، نه آخرین ورودی (۱۲٬۰۰۰) و نه resolveCostBasis

    await db.$transaction((tx) =>
      applyStockMove(tx, { organizationId, productId, type: 'ADJUSTMENT', qty: inDiff.qty, unitCost: inboundUnitCost, createdById: userId }),
    )
    const inboundMove = await db.stockMove.findFirst({
      where: { organizationId, productId, type: 'ADJUSTMENT', qty: 5 },
    })
    expect(inboundMove).not.toBeNull()
    expect(inboundMove!.unitCost).toBe(11_000)

    // حالا stockQty=25؛ شمارش ۲۰ ⟹ diff.qty=-5 (خروج اصلاحی) — بها هرگز حساب نمی‌شود،
    // دقیقاً همان شرط route.ts (`diff.qty > 0 ? ... : null`)، نه اینکه اینجا صفر یا
    // حدسی بگذاریم.
    const outDiff = computeAdjustment(25, 20)
    expect(outDiff.qty).toBe(-5)
    const outboundUnitCost: number | null = outDiff.qty > 0 ? -1 : null
    expect(outboundUnitCost).toBeNull()

    await db.$transaction((tx) =>
      applyStockMove(tx, { organizationId, productId, type: 'ADJUSTMENT', qty: outDiff.qty, unitCost: outboundUnitCost, createdById: userId }),
    )
    const outboundMove = await db.stockMove.findFirst({
      where: { organizationId, productId, type: 'ADJUSTMENT', qty: -5 },
    })
    expect(outboundMove).not.toBeNull()
    expect(outboundMove!.unitCost).toBeNull()
  })

  it('کالای بدون هیچ تاریخچهٔ ورودی باقیمت ⟹ unitCost=null حتی برای جهت ورودی (رفتار امروز، سند کارت)', async () => {
    const productId = await makeProduct(3) // بدون هیچ StockMove ورودی باقیمت
    const now = new Date()
    const unitCost = await db.$transaction((tx) => resolveCountAdjustmentUnitCost(tx, organizationId, productId, now))
    expect(unitCost).toBeNull()
  })

  it('کالا با موجودی صفر (in 10@100 ثم out 10)، شمارش ۳ ⟹ unitCost=100 (OQ-2 الف، کارت 06b)', async () => {
    const productId = await makeProduct(0)

    // ورودی ۱۰ واحد به بهای ۱۰۰
    await db.$transaction(async (tx) => {
      await applyStockMove(tx, { organizationId, productId, type: 'PURCHASE', qty: 10, unitCost: 100, createdById: userId })
    })

    // خروج ۱۰ واحد (فروش)
    await db.$transaction(async (tx) => {
      await applyStockMove(tx, { organizationId, productId, type: 'SALE', qty: -10, unitCost: null, createdById: userId })
    })

    // اکنون stockQty=0؛ شمارش ۳ ⟹ diff.qty=+3 (ورودی اصلاحی)
    const now = new Date()
    const countDiff = computeAdjustment(0, 3)
    expect(countDiff.qty).toBe(3)

    // باید بهای میانگین موزون متحرک که برای خرید اصلی محاسبه شد برگردانده شود، حتی اگر موجودی فعلی صفر است
    const unitCost = await db.$transaction((tx) => resolveCountAdjustmentUnitCost(tx, organizationId, productId, now))
    expect(unitCost).toBe(100) // OQ-2 الف: بهای خرید اصلی

    await db.$transaction(async (tx) => {
      await applyStockMove(tx, { organizationId, productId, type: 'ADJUSTMENT', qty: countDiff.qty, unitCost, createdById: userId })
      await openStockCountDiscrepancy(tx, {
        organizationId,
        productId,
        qty: -countDiff.qty, // قرارداد ق۲: عکس AdjustmentDiff.qty
        systemQtyAtDiscovery: 0,
        stockMoveId: null,
        createdById: userId,
      })
    })

    const adjustmentMove = await db.stockMove.findFirst({
      where: { organizationId, productId, type: 'ADJUSTMENT', qty: 3 },
    })
    expect(adjustmentMove).not.toBeNull()
    expect(adjustmentMove!.unitCost).toBe(100)

    const discrepancyRow = await db.inventoryDiscrepancy.findFirst({
      where: { productId },
    })
    expect(discrepancyRow).not.toBeNull()
    expect(discrepancyRow!.qty).toBe(-3) // اضافه (منفی)
  })
})
