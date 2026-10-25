// معیار پذیرش کارت ۰۷ (docs/bazaar/tasks/phase-19/cards/07.md): «vitest سبز شامل
// یک case با نام برای رقابت دوبار-ثبت که اثباتش این است که فراخوان دوم صفر StockMove
// نوشته.» بدون mock روی Prisma — همان الگوی apply-stock-move.concurrency.test.ts و
// open-discrepancy.test.ts؛ قفل خوش‌بینانهٔ واقعی روی status فقط زیر رقابت واقعی
// دیتابیس معنا دارد، نه با mock صادقانه تقلید می‌شود.
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest'
import { PrismaPg } from '@prisma/adapter-pg'
import { PrismaClient } from '@prisma/bazaar-client'
import { applyStockMove } from './apply-stock-move'
import {
  DiscrepancyAlreadyResolvedError,
  DiscrepancyNotFoundError,
  DiscrepancyResolutionEffectMissingError,
  DiscrepancyResolutionNoteRequiredError,
  registerResolutionKindHandler,
  resolveDiscrepancy,
  type ResolveDiscrepancyInput,
  type ResolutionKindHandler,
  type WastagePayload,
} from './resolve-discrepancy'

const DATABASE_URL = process.env.BAZAAR_DATABASE_URL ?? 'postgresql://atlas:atlas@localhost:5432/bazaar_db'
const db = new PrismaClient({ adapter: new PrismaPg({ connectionString: DATABASE_URL }) })

// دوبل تستِ نوع نتیجهٔ WASTAGE — برای کارت ۰۷ کافی است که این دوبل از همان مسیر مجاز
// (applyStockMove) بگذرد و یک StockMove واقعی بسازد، نه این‌که منطق مالی واقعی کارت ۰۸
// را از قبل بسازد (آن کار خودِ کارت ۰۸ است؛ این کارت فقط دیسپچر و قفل را می‌سنجد).
const fakeWastageHandler: ResolutionKindHandler<WastagePayload> = async (tx, ctx) => {
  await applyStockMove(tx, {
    organizationId: ctx.discrepancy.organizationId,
    productId: ctx.discrepancy.productId,
    type: 'ADJUSTMENT',
    qty: -ctx.discrepancy.qty,
    unitCost: 0,
    note: ctx.note,
    createdById: ctx.actorId,
  })
  const move = await tx.stockMove.findFirstOrThrow({
    where: { organizationId: ctx.discrepancy.organizationId, productId: ctx.discrepancy.productId, type: 'ADJUSTMENT' },
    orderBy: { createdAt: 'desc' },
    select: { id: true },
  })
  return { stockMoveId: move.id }
}

const effectlessHandler: ResolutionKindHandler<WastagePayload> = async () => ({})

describe('resolveDiscrepancy (فاز ۱۹ کارت ۰۷)', () => {
  let organizationId: string
  let productId: string
  let userId: string

  beforeAll(async () => {
    registerResolutionKindHandler('WASTAGE', fakeWastageHandler)

    const org = await db.organization.create({
      data: { name: 'سازمان تست کارت ۰۷', slug: `phase19-card07-${Date.now()}` },
    })
    organizationId = org.id

    const category = await db.category.create({
      data: { organizationId, name: 'دستهٔ تست', slug: `phase19-c07-cat-${Date.now()}`, skuPrefix: 'P19', numericCode: 919 },
    })

    const supplier = await db.supplier.create({ data: { organizationId, name: 'تأمین‌کنندهٔ تست' } })

    const user = await db.user.create({
      data: {
        organizationId,
        email: `phase19-card07-${Date.now()}@test.local`,
        password: 'x',
        name: 'کاربر تست',
        role: 'ADMIN',
      },
    })
    userId = user.id

    const product = await db.product.create({
      data: {
        organizationId,
        name: 'کالای تست کارت ۰۷',
        nameNormalized: 'کالای تست کارت ۰۷',
        sku: `P19-${Date.now()}`,
        price: 10_000,
        categoryId: category.id,
        supplierId: supplier.id,
        skuSeq: 1,
        trackInventory: true,
        stockQty: 100,
        noBarcode: true,
      },
    })
    productId = product.id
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

  let discrepancyId: string

  beforeEach(async () => {
    const row = await db.inventoryDiscrepancy.create({
      data: {
        organizationId,
        productId,
        source: 'STOCK_COUNT',
        qty: 5,
        systemQtyAtDiscovery: 100,
        status: 'OPEN',
        createdById: userId,
      },
      select: { id: true },
    })
    discrepancyId = row.id
  })

  afterEach(async () => {
    await db.stockMove.deleteMany({ where: { organizationId } })
    await db.inventoryDiscrepancy.deleteMany({ where: { organizationId } })
  })

  function wastageInput(note = 'ضایعات انبار — تست'): ResolveDiscrepancyInput {
    return {
      discrepancyId,
      organizationId,
      actorId: userId,
      kind: 'WASTAGE',
      note,
      payload: {},
    }
  }

  it('یک ثبت موفق — status به RESOLVED می‌رود، لینک StockMove نوشته می‌شود، فیلدهای اجباری پر می‌شوند', async () => {
    const result = await db.$transaction((tx) => resolveDiscrepancy(tx, wastageInput()))

    expect(result.stockMoveId).toBeTruthy()
    expect(result.expenseDocId).toBeNull()
    expect(result.purchaseInvoiceId).toBeNull()

    const row = await db.inventoryDiscrepancy.findUniqueOrThrow({ where: { id: discrepancyId } })
    expect(row.status).toBe('RESOLVED')
    expect(row.resolutionKind).toBe('WASTAGE')
    expect(row.resolutionNote).toBe('ضایعات انبار — تست')
    expect(row.resolvedById).toBe(userId)
    expect(row.resolvedAt).not.toBeNull()
    expect(row.stockMoveId).toBe(result.stockMoveId)
  })

  it('رقابت دوبار-ثبت — دو فراخوان هم‌زمان روی همان ردیف، یکی برنده یکی بازنده، بازنده صفر StockMove می‌نویسد', async () => {
    const attempts = await Promise.allSettled([
      db.$transaction((tx) => resolveDiscrepancy(tx, wastageInput('اصلاح اول'))),
      db.$transaction((tx) => resolveDiscrepancy(tx, wastageInput('اصلاح دوم'))),
    ])

    const fulfilled = attempts.filter((a) => a.status === 'fulfilled')
    const rejected = attempts.filter((a) => a.status === 'rejected')
    expect(fulfilled).toHaveLength(1)
    expect(rejected).toHaveLength(1)
    expect((rejected[0] as PromiseRejectedResult).reason).toBeInstanceOf(DiscrepancyAlreadyResolvedError)

    // 🔴 سنجهٔ اصلی کارت: بازنده هیچ StockMove ننوشته — دقیقاً یک حرکت برای این کالا
    // از نوع ADJUSTMENT باید وجود داشته باشد، نه دو.
    const moveCount = await db.stockMove.count({ where: { organizationId, productId, type: 'ADJUSTMENT' } })
    expect(moveCount).toBe(1)

    const row = await db.inventoryDiscrepancy.findUniqueOrThrow({ where: { id: discrepancyId } })
    expect(row.status).toBe('RESOLVED')
  })

  it('مغایرت سازمان دیگر — DiscrepancyNotFoundError (۴۰۴ در route)', async () => {
    const otherOrg = await db.organization.create({
      data: { name: 'سازمان دیگر', slug: `phase19-card07-other-${Date.now()}` },
    })
    try {
      await expect(
        db.$transaction((tx) =>
          resolveDiscrepancy(tx, { ...wastageInput(), organizationId: otherOrg.id }),
        ),
      ).rejects.toBeInstanceOf(DiscrepancyNotFoundError)
    } finally {
      await db.organization.delete({ where: { id: otherOrg.id } })
    }
  })

  it('توضیح خالی — DiscrepancyResolutionNoteRequiredError، هیچ تغییری روی ردیف نمی‌افتد', async () => {
    await expect(
      db.$transaction((tx) => resolveDiscrepancy(tx, wastageInput('   '))),
    ).rejects.toBeInstanceOf(DiscrepancyResolutionNoteRequiredError)

    const row = await db.inventoryDiscrepancy.findUniqueOrThrow({ where: { id: discrepancyId } })
    expect(row.status).toBe('OPEN')
  })

  it('ماژول نوع نتیجه بی‌اثر — DiscrepancyResolutionEffectMissingError، تراکنش کامل برمی‌گردد (status باز می‌ماند)', async () => {
    registerResolutionKindHandler('WASTAGE', effectlessHandler)
    try {
      await expect(
        db.$transaction((tx) => resolveDiscrepancy(tx, wastageInput())),
      ).rejects.toBeInstanceOf(DiscrepancyResolutionEffectMissingError)

      const row = await db.inventoryDiscrepancy.findUniqueOrThrow({ where: { id: discrepancyId } })
      // تراکنش کامل rollback شد — نه فقط effect، خودِ claim هم برگشت.
      expect(row.status).toBe('OPEN')
      expect(row.resolutionKind).toBeNull()
    } finally {
      registerResolutionKindHandler('WASTAGE', fakeWastageHandler)
    }
  })
})
