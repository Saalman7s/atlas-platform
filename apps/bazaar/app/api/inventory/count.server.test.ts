// معیار پذیرش کارت ۲۲ (فاز ۲۷، docs/bazaar/tasks/phase-27/cards/22.md):
// — شمارش به‌ازای پارتی: دو ردیف مغایرت جدا به‌ازای دو پارتی مغایر، هیچ ردیفی برای
//   پارتی بی‌مغایرت
// — شمارش سطح‌کالا روی کالای ردیابی‌شدهٔ با کلید روشن: یک ردیف بدون‌پارتی
//   (batchId=null) باز می‌شود، موجودی دست‌نخورده می‌ماند
// — شمارش سطح‌کالا روی کالای بدون ردیابی: دقیقاً رفتار امروز (حرکت + ردیف، batchId=null)
//
// بدون mock روی session/Prisma — همان الگوی resolve-wastage.test.ts/
// apply-stock-move.concurrency.test.ts: این فایل مستقیماً `submitCount` (count.server.ts)
// را صدا می‌زند، نه HTTP route.ts را (این مخزن راهی برای mock کردن requireSession ندارد).
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { PrismaPg } from '@prisma/adapter-pg'
import { PrismaClient } from '@prisma/bazaar-client'
import { applyMoneyExtension } from '@/lib/db'
import { computeCategoryPath } from '@/app/api/categories/path'
import {
  CountBatchLevelOnUntrackedProductError,
  CountBatchNotFoundError,
  submitCount,
  UNATTRIBUTED_BATCH_MESSAGE,
} from './count.server'

const DATABASE_URL = process.env.BAZAAR_DATABASE_URL
const db = DATABASE_URL
  ? applyMoneyExtension(new PrismaClient({ adapter: new PrismaPg({ connectionString: DATABASE_URL }) }))
  : null

describe.skipIf(!DATABASE_URL)('submitCount — شمارش به‌ازای پارتی (فاز ۲۷ کارت ۲۲)', () => {
  let organizationId: string
  let categoryId: string
  let supplierId: string
  let userId: string

  async function makeProduct(opts: { stockQty: number; tracingMode?: 'NONE' | 'BATCH' | 'SERIAL' }) {
    const product = await db!.product.create({
      data: {
        organizationId,
        name: `کالای تست ۲۲ ${Date.now()}-${Math.random()}`,
        nameNormalized: `کالای تست ۲۲ ${Date.now()}-${Math.random()}`,
        sku: `P27C22-${Date.now()}-${Math.floor(Math.random() * 1_000_000)}`,
        price: 10_000,
        categoryId,
        supplierId,
        skuSeq: 1,
        trackInventory: true,
        stockQty: opts.stockQty,
        tracingMode: opts.tracingMode ?? 'NONE',
        noBarcode: true,
      },
    })
    return product.id
  }

  async function makeBatch(productId: string, qty: number, batchNo?: string) {
    const batch = await db!.productBatch.create({
      data: {
        organizationId,
        productId,
        batchNo: batchNo ?? `P27C22-BATCH-${Date.now()}-${Math.random()}`,
        kind: 'BATCH',
        qty,
        createdById: userId,
      },
    })
    return batch.id
  }

  async function setFeatureTracing(value: boolean) {
    await db!.organization.update({ where: { id: organizationId }, data: { featureTracing: value } })
  }

  beforeAll(async () => {
    const org = await db!.organization.create({
      data: { name: 'سازمان تست فاز ۲۷ کارت ۲۲', slug: `phase27-count-batch-${Date.now()}`, featureTracing: true },
    })
    organizationId = org.id

    const category = await db!.category.create({
      data: {
        ...(await computeCategoryPath(db!, null)),
        organizationId,
        name: 'دستهٔ تست کارت ۲۲',
        slug: `phase27-c22-cat-${Date.now()}`,
        skuPrefix: 'P27C22',
        numericCode: 995,
      },
    })
    categoryId = category.id

    const supplier = await db!.supplier.create({ data: { organizationId, name: 'تأمین‌کنندهٔ تست کارت ۲۲' } })
    supplierId = supplier.id

    const user = await db!.user.create({
      data: {
        organizationId,
        email: `phase27-count-batch-${Date.now()}@test.local`,
        password: 'x',
        name: 'کاربر تست کارت ۲۲',
        role: 'ADMIN',
      },
    })
    userId = user.id
  })

  afterAll(async () => {
    await db!.inventoryDiscrepancy.deleteMany({ where: { organizationId } })
    await db!.stockMove.deleteMany({ where: { organizationId } })
    await db!.productBatch.deleteMany({ where: { organizationId } })
    await db!.product.deleteMany({ where: { organizationId } })
    await db!.user.deleteMany({ where: { organizationId } })
    await db!.supplier.deleteMany({ where: { organizationId } })
    await db!.category.deleteMany({ where: { organizationId } })
    await db!.organization.delete({ where: { id: organizationId } })
    await db!.$disconnect()
  })

  it('شمارش به‌ازای پارتی: دو پارتی مغایر ⟹ دو ردیف مغایرت جدا با batchId خودشان، پارتی بی‌مغایرت هیچ ردیفی نمی‌گیرد', async () => {
    await setFeatureTracing(true)
    const productId = await makeProduct({ stockQty: 30, tracingMode: 'BATCH' })
    const shortBatchId = await makeBatch(productId, 10) // شمارش ۶ ⟹ کسری ۴
    const extraBatchId = await makeBatch(productId, 10) // شمارش ۱۴ ⟹ اضافه ۴
    const matchingBatchId = await makeBatch(productId, 10) // شمارش ۱۰ ⟹ بی‌مغایرت

    const results = await db!.$transaction((tx) =>
      submitCount(tx, {
        organizationId,
        actorId: userId,
        note: 'تست کارت ۲۲ — به‌ازای پارتی',
        now: new Date(),
        items: [
          {
            productId,
            batches: [
              { batchId: shortBatchId, countedQty: 6 },
              { batchId: extraBatchId, countedQty: 14 },
              { batchId: matchingBatchId, countedQty: 10 },
            ],
          },
        ],
      }),
    )

    // پارتی بی‌مغایرت هیچ ردیف نتیجه‌ای ندارد — فقط دو خط مغایر.
    expect(results).toHaveLength(2)
    expect(results.every((r) => r.attribution === 'BATCH' && r.stockAdjusted)).toBe(true)

    const rows = await db!.inventoryDiscrepancy.findMany({ where: { productId }, orderBy: { createdAt: 'asc' } })
    expect(rows).toHaveLength(2) // یک ردیف به‌ازای هر پارتیِ مغایر، نه یک ردیف جمعی سطح‌کالا

    const shortRow = rows.find((r) => r.batchId === shortBatchId)
    const extraRow = rows.find((r) => r.batchId === extraBatchId)
    expect(shortRow).toBeTruthy()
    expect(shortRow!.qty).toBe(4) // کسری — مثبت (ق۲)
    expect(extraRow).toBeTruthy()
    expect(extraRow!.qty).toBe(-4) // اضافه — منفی

    const matchingRow = rows.find((r) => r.batchId === matchingBatchId)
    expect(matchingRow).toBeUndefined()

    // هر حرکت اصلاحی روی همان پارتیِ خودش نشسته — هرگز روی پارتیِ دیگر.
    const moves = await db!.stockMove.findMany({ where: { productId, type: 'ADJUSTMENT' } })
    expect(moves).toHaveLength(2)
    for (const move of moves) {
      expect([shortBatchId, extraBatchId]).toContain(move.batchId)
    }

    const shortBatch = await db!.productBatch.findUniqueOrThrow({ where: { id: shortBatchId } })
    const extraBatch = await db!.productBatch.findUniqueOrThrow({ where: { id: extraBatchId } })
    const matchingBatch = await db!.productBatch.findUniqueOrThrow({ where: { id: matchingBatchId } })
    expect(shortBatch.qty).toBe(6)
    expect(extraBatch.qty).toBe(14)
    expect(matchingBatch.qty).toBe(10) // بی‌مغایرت — دست‌نخورده
  })

  it('شمارش سطح‌کالا روی کالای ردیابی‌شده با کلید روشن: ردیف بدون‌پارتی با پیام فارسی، موجودی دست‌نخورده', async () => {
    await setFeatureTracing(true)
    const productId = await makeProduct({ stockQty: 20, tracingMode: 'BATCH' })
    await makeBatch(productId, 20)

    const results = await db!.$transaction((tx) =>
      submitCount(tx, {
        organizationId,
        actorId: userId,
        note: 'تست کارت ۲۲ — سطح‌کالا روی ردیابی‌شده',
        now: new Date(),
        items: [{ productId, countedQty: 15 }], // کسری ۵، ولی اینجا به‌هیچ پارتی‌ای قابل‌انتساب نیست
      }),
    )

    expect(results).toHaveLength(1)
    expect(results[0]!.attribution).toBe('ITEM_LEVEL_UNATTRIBUTED')
    expect(results[0]!.stockAdjusted).toBe(false)
    expect(results[0]!.message).toBe(UNATTRIBUTED_BATCH_MESSAGE)

    const row = await db!.inventoryDiscrepancy.findFirstOrThrow({ where: { productId } })
    expect(row.batchId).toBeNull()
    expect(row.qty).toBe(5)

    // موجودی دست‌نخورده — هیچ StockMove ای نوشته نشد (applyStockMove بدون batchId روی
    // کالای BATCH با کلید روشن رد می‌شد؛ این مسیر اصلاً صدایش نمی‌زند).
    const moves = await db!.stockMove.findMany({ where: { productId } })
    expect(moves).toHaveLength(0)
    const product = await db!.product.findUniqueOrThrow({ where: { id: productId } })
    expect(product.stockQty).toBe(20)
  })

  it('شمارش سطح‌کالا روی کالای بدون ردیابی: دقیقاً رفتار امروز — حرکت + ردیف مغایرت بدون‌پارتی', async () => {
    await setFeatureTracing(true)
    const productId = await makeProduct({ stockQty: 10 }) // tracingMode پیش‌فرض NONE

    const results = await db!.$transaction((tx) =>
      submitCount(tx, {
        organizationId,
        actorId: userId,
        note: 'تست کارت ۲۲ — بدون ردیابی',
        now: new Date(),
        items: [{ productId, countedQty: 6 }],
      }),
    )

    expect(results).toHaveLength(1)
    expect(results[0]!.attribution).toBe('NONE')
    expect(results[0]!.stockAdjusted).toBe(true)
    expect(results[0]!.to).toBe(6)

    const product = await db!.product.findUniqueOrThrow({ where: { id: productId } })
    expect(product.stockQty).toBe(6)

    const row = await db!.inventoryDiscrepancy.findFirstOrThrow({ where: { productId } })
    expect(row.batchId).toBeNull()
    expect(row.qty).toBe(4) // کسری
  })

  it('شمارش به‌ازای پارتی روی کالای بدون ردیابی رد می‌شود', async () => {
    const productId = await makeProduct({ stockQty: 5 })

    await expect(
      db!.$transaction((tx) =>
        submitCount(tx, {
          organizationId,
          actorId: userId,
          note: 'تست کارت ۲۲ — رد',
          now: new Date(),
          items: [{ productId, batches: [{ batchId: 'does-not-matter', countedQty: 1 }] }],
        }),
      ),
    ).rejects.toThrow(CountBatchLevelOnUntrackedProductError)
  })

  it('پارتی ناموجود روی کالای درست رد می‌شود', async () => {
    const productId = await makeProduct({ stockQty: 5, tracingMode: 'BATCH' })
    await makeBatch(productId, 5)

    await expect(
      db!.$transaction((tx) =>
        submitCount(tx, {
          organizationId,
          actorId: userId,
          note: 'تست کارت ۲۲ — پارتی ناموجود',
          now: new Date(),
          items: [{ productId, batches: [{ batchId: 'not-a-real-batch', countedQty: 1 }] }],
        }),
      ),
    ).rejects.toThrow(CountBatchNotFoundError)
  })
})
