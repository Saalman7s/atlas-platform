// معیار پذیرش سند (docs/bazaar/features/inventory.md بند ۳ و ۷): «۲۰ فروش هم‌زمان از یک
// کالا → stockQty نهایی دقیقاً برابر مقدار اولیه منهای مجموع فروش، و تعداد StockMoveها هم
// دقیقاً ۲۰. تست خودکار.» applyStockMove از UPDATE اتمیک (نه خواندن-و-نوشتن) استفاده می‌کند —
// این تست مستقیماً روی دیتابیس واقعی زیر رقابت واقعی بررسی می‌کند که هیچ کسری گم نمی‌شود،
// همان الگوی apps/bazaar/lib/sponsor/apply-split.concurrency.test.ts.
//
// فاز ۲۷ کارت ۱۸ — همین تله، این‌بار روی `ProductBatch.qty`: ۲۵ فروش هم‌زمان از یک
// پارتی ⟹ qty نهایی پارتی دقیقاً برابر اولیه منهای مجموع فروش، بدون کسری گم‌شده. پروندهٔ
// اصلی (بالا) دست‌نخورده ماند؛ فقط یک `describe` تازه افزوده شده.
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { PrismaPg } from '@prisma/adapter-pg'
import { PrismaClient } from '@prisma/bazaar-client'
import { applyMoneyExtension } from '@/lib/db'
import { applyStockMove } from './apply-stock-move'
import { computeCategoryPath } from '@/app/api/categories/path'

const DATABASE_URL = process.env.BAZAAR_DATABASE_URL ?? 'postgresql://atlas:atlas@localhost:5432/bazaar_db'
const db = applyMoneyExtension(new PrismaClient({ adapter: new PrismaPg({ connectionString: DATABASE_URL }) }))

describe('applyStockMove — تلهٔ هم‌زمانی موجودی (بند ۳ و ۷)', () => {
  let organizationId: string
  let categoryId: string
  let supplierId: string
  let productId: string
  let userId: string
  const INITIAL_QTY = 100
  const CONCURRENT_SALES = 20

  beforeAll(async () => {
    const org = await db.organization.create({
      data: { name: 'سازمان تست هم‌زمانی فاز ۱۰', slug: `phase10-concurrency-${Date.now()}` },
    })
    organizationId = org.id

    const category = await db.category.create({
      data: {
        ...(await computeCategoryPath(db, null)),
        organizationId,
        name: 'دستهٔ تست',
        slug: `test-cat-${Date.now()}`,
        skuPrefix: 'TST',
        numericCode: 999,
      },
    })
    categoryId = category.id

    const supplier = await db.supplier.create({ data: { organizationId, name: 'تأمین‌کنندهٔ تست' } })
    supplierId = supplier.id

    const user = await db.user.create({
      data: {
        organizationId,
        email: `phase10-concurrency-${Date.now()}@test.local`,
        password: 'x',
        name: 'کاربر تست',
        role: 'ADMIN',
      },
    })
    userId = user.id

    const product = await db.product.create({
      data: {
        organizationId,
        name: 'کالای تست هم‌زمانی',
        nameNormalized: 'کالای تست هم زمانی',
        sku: `TST-${Date.now()}`,
        price: 10_000,
        categoryId,
        supplierId,
        skuSeq: 1,
        trackInventory: true,
        stockQty: INITIAL_QTY,
        noBarcode: true,
      },
    })
    productId = product.id
  })

  afterAll(async () => {
    await db.stockMove.deleteMany({ where: { organizationId } })
    await db.product.deleteMany({ where: { organizationId } })
    await db.user.deleteMany({ where: { organizationId } })
    await db.supplier.deleteMany({ where: { organizationId } })
    await db.category.deleteMany({ where: { organizationId } })
    await db.organization.delete({ where: { id: organizationId } })
    await db.$disconnect()
  })

  it('۲۰ فروش هم‌زمان از یک کالا — موجودی و تعداد حرکت‌ها دقیقاً درست', async () => {
    await Promise.all(
      Array.from({ length: CONCURRENT_SALES }, () =>
        db.$transaction(
          (tx) =>
            applyStockMove(tx, {
              organizationId,
              productId,
              type: 'SALE',
              qty: -1,
              createdById: userId,
            }),
          { timeout: 20_000 },
        ),
      ),
    )

    const product = await db.product.findUniqueOrThrow({ where: { id: productId } })
    expect(product.stockQty).toBe(INITIAL_QTY - CONCURRENT_SALES)

    const moveCount = await db.stockMove.count({ where: { productId, type: 'SALE' } })
    expect(moveCount).toBe(CONCURRENT_SALES)
  }, 30_000)
})

describe('applyStockMove — تلهٔ هم‌زمانی روی یک پارتی (کارت ۱۸)', () => {
  let organizationId: string
  let categoryId: string
  let supplierId: string
  let productId: string
  let batchId: string
  let userId: string
  const INITIAL_BATCH_QTY = 100
  const CONCURRENT_SALES = 25

  beforeAll(async () => {
    const org = await db.organization.create({
      data: { name: 'سازمان تست هم‌زمانی پارتی کارت ۱۸', slug: `phase27-card18-concurrency-${Date.now()}` },
    })
    organizationId = org.id

    const category = await db.category.create({
      data: {
        ...(await computeCategoryPath(db, null)),
        organizationId,
        name: 'دستهٔ تست پارتی',
        slug: `test-cat-batch-${Date.now()}`,
        skuPrefix: 'TSB',
        numericCode: 998,
      },
    })
    categoryId = category.id

    const supplier = await db.supplier.create({ data: { organizationId, name: 'تأمین‌کنندهٔ تست پارتی' } })
    supplierId = supplier.id

    const user = await db.user.create({
      data: {
        organizationId,
        email: `phase27-card18-concurrency-${Date.now()}@test.local`,
        password: 'x',
        name: 'کاربر تست پارتی',
        role: 'ADMIN',
      },
    })
    userId = user.id

    const product = await db.product.create({
      data: {
        organizationId,
        name: 'کالای تست هم‌زمانی پارتی',
        nameNormalized: 'کالای تست هم زمانی پارتی',
        sku: `TSB-${Date.now()}`,
        price: 10_000,
        categoryId,
        supplierId,
        skuSeq: 1,
        trackInventory: true,
        stockQty: INITIAL_BATCH_QTY,
        tracingMode: 'BATCH',
        noBarcode: true,
      },
    })
    productId = product.id

    const batch = await db.productBatch.create({
      data: {
        organizationId,
        productId,
        batchNo: `TSB-BATCH-${Date.now()}`,
        kind: 'BATCH',
        qty: INITIAL_BATCH_QTY,
        createdById: userId,
      },
    })
    batchId = batch.id
  })

  afterAll(async () => {
    await db.stockMove.deleteMany({ where: { organizationId } })
    await db.productBatch.deleteMany({ where: { organizationId } })
    await db.product.deleteMany({ where: { organizationId } })
    await db.user.deleteMany({ where: { organizationId } })
    await db.supplier.deleteMany({ where: { organizationId } })
    await db.category.deleteMany({ where: { organizationId } })
    await db.organization.delete({ where: { id: organizationId } })
    await db.$disconnect()
  })

  it('۲۵ فروش هم‌زمان از یک پارتی — qty پارتی دقیقاً درست، بدون کسری گم‌شده', async () => {
    await Promise.all(
      Array.from({ length: CONCURRENT_SALES }, () =>
        db.$transaction(
          (tx) =>
            applyStockMove(tx, {
              organizationId,
              productId,
              type: 'SALE',
              qty: -1,
              createdById: userId,
              batchId,
            }),
          { timeout: 20_000 },
        ),
      ),
    )

    const batch = await db.productBatch.findUniqueOrThrow({ where: { id: batchId } })
    expect(batch.qty).toBe(INITIAL_BATCH_QTY - CONCURRENT_SALES)

    const moveCount = await db.stockMove.count({ where: { batchId, type: 'SALE' } })
    expect(moveCount).toBe(CONCURRENT_SALES)
  }, 30_000)
})
