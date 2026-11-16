// معیار پذیرش کارت ۲۲ (فاز ۲۷، Q34=الف — «تقسیم پارتی نامعلوم»):
// — تقسیم جزئی: پارتی نامعلوم کم می‌شود، پارتی تازه دقیقاً همان مقدار می‌گیرد،
//   Product.stockQty و مجموع موجودی پارتی‌های کالا قبل/بعد یکی است (پیست‌شده در تست)
// — مقدار بیشتر از موجودی پارتی نامعلوم رد می‌شود، بدون نوشتن
// — شمارهٔ پارتی تکراری رد می‌شود (۴۲۲-معادل در سطح lib: پرتاب خطای نام‌دار)
//
// بدون mock روی Prisma — همان الگوی apply-stock-move.concurrency.test.ts (کارت ۱۸).
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { PrismaPg } from '@prisma/adapter-pg'
import { PrismaClient } from '@prisma/bazaar-client'
import { applyMoneyExtension } from '@/lib/db'
import { computeCategoryPath } from '@/app/api/categories/path'
import {
  splitUnknownBatch,
  SplitBatchNoConflictError,
  SplitProductNotTrackedError,
  SplitQtyInvalidError,
  UnknownBatchNotFoundError,
} from './split-unknown-batch'

const DATABASE_URL = process.env.BAZAAR_DATABASE_URL ?? 'postgresql://atlas:atlas@localhost:5432/bazaar_db'
const db = applyMoneyExtension(new PrismaClient({ adapter: new PrismaPg({ connectionString: DATABASE_URL }) }))

describe('splitUnknownBatch — Q34=الف (فاز ۲۷ کارت ۲۲)', () => {
  let organizationId: string
  let categoryId: string
  let supplierId: string
  let userId: string

  async function makeTrackedProduct(stockQty: number) {
    const product = await db.product.create({
      data: {
        organizationId,
        name: `کالای تست ۲۲-تقسیم ${Date.now()}-${Math.random()}`,
        nameNormalized: `کالای تست ۲۲-تقسیم ${Date.now()}-${Math.random()}`,
        sku: `P27C22S-${Date.now()}-${Math.floor(Math.random() * 1_000_000)}`,
        price: 10_000,
        categoryId,
        supplierId,
        skuSeq: 1,
        trackInventory: true,
        stockQty,
        tracingMode: 'BATCH',
        noBarcode: true,
      },
    })
    const batch = await db.productBatch.create({
      data: {
        organizationId,
        productId: product.id,
        batchNo: 'نامعلوم (اولیه)',
        kind: 'BATCH',
        qty: stockQty,
        isUnknown: true,
        createdById: userId,
      },
    })
    return { productId: product.id, unknownBatchId: batch.id }
  }

  beforeAll(async () => {
    const org = await db.organization.create({
      data: { name: 'سازمان تست فاز ۲۷ کارت ۲۲-تقسیم', slug: `phase27-split-unknown-${Date.now()}` },
    })
    organizationId = org.id

    const category = await db.category.create({
      data: {
        ...(await computeCategoryPath(db, null)),
        organizationId,
        name: 'دستهٔ تست کارت ۲۲-تقسیم',
        slug: `phase27-c22s-cat-${Date.now()}`,
        skuPrefix: 'P27C22S',
        numericCode: 994,
      },
    })
    categoryId = category.id

    const supplier = await db.supplier.create({ data: { organizationId, name: 'تأمین‌کنندهٔ تست کارت ۲۲-تقسیم' } })
    supplierId = supplier.id

    const user = await db.user.create({
      data: {
        organizationId,
        email: `phase27-split-unknown-${Date.now()}@test.local`,
        password: 'x',
        name: 'کاربر تست کارت ۲۲-تقسیم',
        role: 'ADMIN',
      },
    })
    userId = user.id
  })

  // باید *قبل* از beforeAll ساخت کاربر صدا زده نمی‌شود — userId در makeTrackedProduct لازم است،
  // پس تولید کالا همیشه داخل خودِ تست‌ها (بعد از beforeAll) انجام می‌شود.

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

  it('تقسیم جزئی: پارتی نامعلوم کم می‌شود، پارتی تازه همان مقدار می‌گیرد، جمع پارتی‌ها و stockQty قبل/بعد یکی است', async () => {
    const { productId, unknownBatchId } = await makeTrackedProduct(50)

    const before = await db.product.findUniqueOrThrow({ where: { id: productId }, select: { stockQty: true } })
    const batchesBefore = await db.productBatch.findMany({ where: { productId }, select: { qty: true } })
    const batchSumBefore = batchesBefore.reduce((s, b) => s + b.qty, 0)

    const result = await db.$transaction((tx) =>
      splitUnknownBatch(tx, {
        organizationId,
        productId,
        splitQty: 20,
        newBatchNo: `دستهٔ تازه ${Date.now()}`,
        newExpiresAt: new Date('2027-01-01'),
        actorId: userId,
        note: 'تست کارت ۲۲ — تقسیم',
      }),
    )

    expect(result.unknownBatchQtyAfter).toBe(30)
    expect(result.newBatchQtyAfter).toBe(20)

    const after = await db.product.findUniqueOrThrow({ where: { id: productId }, select: { stockQty: true } })
    const batchesAfter = await db.productBatch.findMany({ where: { productId }, select: { qty: true } })
    const batchSumAfter = batchesAfter.reduce((s, b) => s + b.qty, 0)

    // پیست هر دو سمت — سند کارت: «هر دو، قبل و بعد» باید برابر باشند.
    expect({ stockQtyBefore: before.stockQty, batchSumBefore }).toEqual({ stockQtyBefore: 50, batchSumBefore: 50 })
    expect({ stockQtyAfter: after.stockQty, batchSumAfter }).toEqual({ stockQtyAfter: 50, batchSumAfter: 50 })
    expect(after.stockQty).toBe(before.stockQty) // Product.stockQty دست‌نخورده
    expect(batchSumAfter).toBe(batchSumBefore) // جمع پارتی‌ها هم همین‌طور

    const moves = await db.stockMove.findMany({ where: { productId }, orderBy: { createdAt: 'asc' } })
    expect(moves).toHaveLength(2)
    expect(moves.every((m) => m.unitCost === null)).toBe(true) // ق۳۳: بها دست‌نخورده، هیچ عدد تازه‌ای
    expect(moves.find((m) => m.batchId === unknownBatchId)?.qty).toBe(-20)
    expect(moves.find((m) => m.batchId === result.newBatchId)?.qty).toBe(20)
  })

  it('مقدار بیشتر از موجودی پارتی نامعلوم رد می‌شود — چیزی نوشته نمی‌شود', async () => {
    const { productId } = await makeTrackedProduct(10)

    await expect(
      db.$transaction((tx) =>
        splitUnknownBatch(tx, {
          organizationId,
          productId,
          splitQty: 11,
          newBatchNo: `دستهٔ تازه ${Date.now()}`,
          actorId: userId,
          note: 'تست کارت ۲۲ — رد مقدار',
        }),
      ),
    ).rejects.toThrow(SplitQtyInvalidError)

    const moves = await db.stockMove.findMany({ where: { productId } })
    expect(moves).toHaveLength(0)
  })

  it('کالا پارتی نامعلوم ندارد — رد می‌شود', async () => {
    const product = await db.product.create({
      data: {
        organizationId,
        name: `کالای تست بدون پارتی نامعلوم ${Date.now()}`,
        nameNormalized: `کالای تست بدون پارتی نامعلوم ${Date.now()}`,
        sku: `P27C22S-NB-${Date.now()}`,
        price: 10_000,
        categoryId,
        supplierId,
        skuSeq: 1,
        trackInventory: true,
        stockQty: 5,
        tracingMode: 'BATCH',
        noBarcode: true,
      },
    })

    await expect(
      db.$transaction((tx) =>
        splitUnknownBatch(tx, {
          organizationId,
          productId: product.id,
          splitQty: 1,
          newBatchNo: `دستهٔ تازه ${Date.now()}`,
          actorId: userId,
          note: 'تست کارت ۲۲ — بدون پارتی نامعلوم',
        }),
      ),
    ).rejects.toThrow(UnknownBatchNotFoundError)
  })

  it('کالای بدون ردیابی رد می‌شود', async () => {
    const product = await db.product.create({
      data: {
        organizationId,
        name: `کالای تست بدون ردیابی ${Date.now()}`,
        nameNormalized: `کالای تست بدون ردیابی ${Date.now()}`,
        sku: `P27C22S-NT-${Date.now()}`,
        price: 10_000,
        categoryId,
        supplierId,
        skuSeq: 1,
        trackInventory: true,
        stockQty: 5,
        noBarcode: true,
      },
    })

    await expect(
      db.$transaction((tx) =>
        splitUnknownBatch(tx, {
          organizationId,
          productId: product.id,
          splitQty: 1,
          newBatchNo: `دستهٔ تازه ${Date.now()}`,
          actorId: userId,
          note: 'تست کارت ۲۲ — بدون ردیابی',
        }),
      ),
    ).rejects.toThrow(SplitProductNotTrackedError)
  })

  it('شمارهٔ پارتی تکراری رد می‌شود', async () => {
    const { productId } = await makeTrackedProduct(10)
    const dupBatchNo = `دستهٔ تکراری ${Date.now()}`

    await db.$transaction((tx) =>
      splitUnknownBatch(tx, {
        organizationId,
        productId,
        splitQty: 2,
        newBatchNo: dupBatchNo,
        actorId: userId,
        note: 'تست کارت ۲۲ — اول',
      }),
    )

    await expect(
      db.$transaction((tx) =>
        splitUnknownBatch(tx, {
          organizationId,
          productId,
          splitQty: 2,
          newBatchNo: dupBatchNo,
          actorId: userId,
          note: 'تست کارت ۲۲ — تکراری',
        }),
      ),
    ).rejects.toThrow(SplitBatchNoConflictError)
  })
})
