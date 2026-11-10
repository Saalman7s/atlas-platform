// معیار پذیرش کارت ۰۹ (docs/bazaar/tasks/phase-19/cards/09.md): چهار حالت نام‌برده —
// موجودی منفی ⟹ یک حرکت دقیقاً -stockQty و موجودی نهایی ۰ · موجودی غیرمنفی ⟹ فرمول
// اصلاح می‌شود و هیچ حرکتی نوشته نمی‌شود · سند تولید بدون فرمول ⟹ ۴۲۲ (خطای نام‌دار)
// و هیچ‌چیز نوشته نمی‌شود · ردیف‌های دیگر فرمول بعد از جایگزینی دست‌نخورده‌اند.
//
// بدون mock روی Prisma — همان الگوی resolve-discrepancy.test.ts/count-discrepancy.test.ts:
// resolveRecipeFix مستقیم با یک tx واقعی صدا زده می‌شود، نه از راه دیسپچر resolveDiscrepancy
// (که کارت ۰۷ مالکش است و این کارت فایلش را ویرایش نمی‌کند).
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { PrismaPg } from '@prisma/adapter-pg'
import { PrismaClient } from '@prisma/bazaar-client'
import { applyMoneyExtension } from '@/lib/db'
import {
  RecipeFixMissingRecipeError,
  RecipeFixOutputAsInputError,
  RecipeFixRecipeMismatchError,
  RecipeFixTargetProductMissingError,
  resolveRecipeFix,
} from './resolve-recipe-fix'
import type { RecipeInaccuratePayload, ResolutionContext } from './resolve-discrepancy'
import { computeCategoryPath } from '@/app/api/categories/path'

const DATABASE_URL = process.env.BAZAAR_DATABASE_URL ?? 'postgresql://atlas:atlas@localhost:5432/bazaar_db'
const db = applyMoneyExtension(new PrismaClient({ adapter: new PrismaPg({ connectionString: DATABASE_URL }) }))

describe('resolveRecipeFix (فاز ۱۹ کارت ۰۹ — پ۵ ب)', () => {
  let organizationId: string
  let userId: string
  let categoryId: string
  let supplierId: string

  async function makeProduct(stockQty: number) {
    const product = await db.product.create({
      data: {
        organizationId,
        name: `کالای تست ۰۹ ${Date.now()}-${Math.random()}`,
        nameNormalized: `کالای تست ۰۹ ${Date.now()}-${Math.random()}`,
        sku: `P19C09-${Date.now()}-${Math.floor(Math.random() * 1_000_000)}`,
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

  /** یک فرمول + سند تولید + یک ProductionInput به‌ازای productId داده‌شده — برمی‌گرداند
   *  آنچه برای ساخت DiscrepancyRecordSnapshot لازم است. inputs پیش‌فرض دو ورودی دارد
   *  تا «ردیف‌های دیگر دست‌نخورده‌اند» قابل سنجش باشد. */
  async function makeRecipeWithProductionOrder(opts: {
    outputProductId: string
    inputs: { productId: string; qty: number }[]
    targetProductId: string
    withRecipe?: boolean
  }) {
    const recipe = opts.withRecipe === false
      ? null
      : await db.recipe.create({
          data: {
            organizationId,
            outputProductId: opts.outputProductId,
            outputQty: 1,
            createdById: userId,
            inputs: { create: opts.inputs },
          },
        })

    const order = await db.productionOrder.create({
      data: {
        organizationId,
        recipeId: recipe?.id ?? null,
        outputProductId: opts.outputProductId,
        outputQty: 1,
        producedAt: new Date(),
        createdById: userId,
      },
    })

    const targetInput = opts.inputs.find((i) => i.productId === opts.targetProductId) ?? opts.inputs[0]!
    const productionInput = await db.productionInput.create({
      data: {
        productionOrderId: order.id,
        productId: opts.targetProductId,
        qty: targetInput.qty,
        unitCost: 1,
        amount: targetInput.qty,
      },
    })

    return { recipeId: recipe?.id ?? null, productionInputId: productionInput.id }
  }

  function makeCtx(
    discrepancyProductId: string,
    productionInputId: string | null,
    payload: RecipeInaccuratePayload,
  ): ResolutionContext<RecipeInaccuratePayload> {
    return {
      discrepancy: {
        id: `test-discrepancy-${Date.now()}-${Math.random()}`,
        organizationId,
        productId: discrepancyProductId,
        qty: 1,
        source: 'PRODUCTION_SHORTAGE',
        systemQtyAtDiscovery: null,
        productionInputId,
      },
      actorId: userId,
      note: 'تست کارت ۰۹',
      now: new Date(),
      payload,
    }
  }

  beforeAll(async () => {
    const org = await db.organization.create({
      data: { name: 'سازمان تست فاز ۱۹ کارت ۰۹', slug: `phase19-recipe-fix-${Date.now()}` },
    })
    organizationId = org.id

    const category = await db.category.create({
      data: {
        ...(await computeCategoryPath(db, null)),
        organizationId,
        name: 'دستهٔ تست',
        slug: `phase19-c09-cat-${Date.now()}`,
        skuPrefix: 'P19C09',
        numericCode: 996,
      },
    })
    categoryId = category.id

    const supplier = await db.supplier.create({ data: { organizationId, name: 'تأمین‌کنندهٔ تست فاز ۱۹ کارت ۰۹' } })
    supplierId = supplier.id

    const user = await db.user.create({
      data: {
        organizationId,
        email: `phase19-recipe-fix-${Date.now()}@test.local`,
        password: 'x',
        name: 'کاربر تست',
        role: 'ADMIN',
      },
    })
    userId = user.id
  })

  afterAll(async () => {
    await db.stockMove.deleteMany({ where: { organizationId } })
    await db.productionInput.deleteMany({ where: { productionOrder: { organizationId } } })
    await db.productionOrder.deleteMany({ where: { organizationId } })
    await db.recipeInput.deleteMany({ where: { recipe: { organizationId } } })
    await db.recipe.deleteMany({ where: { organizationId } })
    await db.product.deleteMany({ where: { organizationId } })
    await db.user.deleteMany({ where: { organizationId } })
    await db.supplier.deleteMany({ where: { organizationId } })
    await db.category.deleteMany({ where: { organizationId } })
    await db.organization.delete({ where: { id: organizationId } })
    await db.$disconnect()
  })

  it('موجودی منفی ⟹ یک حرکت ADJUSTMENT دقیقاً -stockQty، موجودی نهایی ۰', async () => {
    const outputProductId = await makeProduct(0)
    const targetProductId = await makeProduct(-7) // قبل: -7
    const otherProductId = await makeProduct(0)

    const { recipeId, productionInputId } = await makeRecipeWithProductionOrder({
      outputProductId,
      inputs: [{ productId: targetProductId, qty: 2 }, { productId: otherProductId, qty: 3 }],
      targetProductId,
    })

    const payload: RecipeInaccuratePayload = {
      recipeId: recipeId!,
      inputs: [{ productId: targetProductId, qty: 5 }, { productId: otherProductId, qty: 3 }],
    }
    const ctx = makeCtx(targetProductId, productionInputId, payload)

    const effect = await db.$transaction((tx) => resolveRecipeFix(tx, ctx))

    expect(effect.stockMoveId).toBeTruthy()
    expect(effect.expenseDocId ?? null).toBeNull()
    expect(effect.purchaseInvoiceId ?? null).toBeNull()

    const move = await db.stockMove.findUnique({ where: { id: effect.stockMoveId! } })
    expect(move).not.toBeNull()
    expect(move!.type).toBe('ADJUSTMENT')
    expect(move!.qty).toBe(7) // -stockQty = -(-7) = 7
    // 22e: حرکت اصلاحی باید به ردیف دفتر مغایرت لینک شود (resolve-wastage.ts idiom)
    expect(move!.inventoryDiscrepancyId).toBe(ctx.discrepancy.id)

    const product = await db.product.findUnique({ where: { id: targetProductId } })
    expect(product!.stockQty).toBe(0) // از -7 به 0

    const inputs = await db.recipeInput.findMany({ where: { recipeId: recipeId! } })
    expect(inputs.find((i) => i.productId === targetProductId)!.qty).toBe(5)
  })

  it('موجودی غیرمنفی ⟹ فرمول اصلاح می‌شود، هیچ حرکتی نوشته نمی‌شود', async () => {
    const outputProductId = await makeProduct(0)
    const targetProductId = await makeProduct(3) // غیرمنفی
    const otherProductId = await makeProduct(0)

    const { recipeId, productionInputId } = await makeRecipeWithProductionOrder({
      outputProductId,
      inputs: [{ productId: targetProductId, qty: 2 }, { productId: otherProductId, qty: 3 }],
      targetProductId,
    })

    const beforeMoveCount = await db.stockMove.count({ where: { organizationId } })

    const payload: RecipeInaccuratePayload = {
      recipeId: recipeId!,
      inputs: [{ productId: targetProductId, qty: 9 }, { productId: otherProductId, qty: 3 }],
    }
    const ctx = makeCtx(targetProductId, productionInputId, payload)

    const effect = await db.$transaction((tx) => resolveRecipeFix(tx, ctx))

    expect(effect).toEqual({})

    const afterMoveCount = await db.stockMove.count({ where: { organizationId } })
    expect(afterMoveCount).toBe(beforeMoveCount) // صفر حرکت تازه

    const product = await db.product.findUnique({ where: { id: targetProductId } })
    expect(product!.stockQty).toBe(3) // دست‌نخورده

    const inputs = await db.recipeInput.findMany({ where: { recipeId: recipeId! } })
    expect(inputs.find((i) => i.productId === targetProductId)!.qty).toBe(9)
  })

  it('سند تولید بدون فرمول ⟹ RecipeFixMissingRecipeError، هیچ‌چیز نوشته نمی‌شود', async () => {
    const outputProductId = await makeProduct(0)
    const targetProductId = await makeProduct(-4)

    const { productionInputId } = await makeRecipeWithProductionOrder({
      outputProductId,
      inputs: [{ productId: targetProductId, qty: 2 }],
      targetProductId,
      withRecipe: false, // ProductionOrder.recipeId = null
    })

    const payload: RecipeInaccuratePayload = { recipeId: 'does-not-matter', inputs: [{ productId: targetProductId, qty: 5 }] }
    const ctx = makeCtx(targetProductId, productionInputId, payload)

    await expect(db.$transaction((tx) => resolveRecipeFix(tx, ctx))).rejects.toBeInstanceOf(RecipeFixMissingRecipeError)

    // هیچ‌چیز نوشته نشده: نه حرکت انبار، نه تغییر موجودی.
    expect(await db.stockMove.count({ where: { organizationId, productId: targetProductId } })).toBe(0)
    const product = await db.product.findUnique({ where: { id: targetProductId } })
    expect(product!.stockQty).toBe(-4)
  })

  it('discrepancy بدون productionInputId (مثلاً ردیف STOCK_COUNT) ⟹ RecipeFixMissingRecipeError', async () => {
    const targetProductId = await makeProduct(-1)
    const ctx = makeCtx(targetProductId, null, { recipeId: 'x', inputs: [{ productId: targetProductId, qty: 1 }] })

    await expect(db.$transaction((tx) => resolveRecipeFix(tx, ctx))).rejects.toBeInstanceOf(RecipeFixMissingRecipeError)
  })

  it('تلهٔ Cascade: بعد از جایگزینی، ردیف ورودی دیگر فرمول دست‌نخورده است', async () => {
    const outputProductId = await makeProduct(0)
    const targetProductId = await makeProduct(0)
    const otherProductId = await makeProduct(0)
    const thirdProductId = await makeProduct(0)

    const { recipeId, productionInputId } = await makeRecipeWithProductionOrder({
      outputProductId,
      inputs: [
        { productId: targetProductId, qty: 2 },
        { productId: otherProductId, qty: 11 },
        { productId: thirdProductId, qty: 7 },
      ],
      targetProductId,
    })

    const beforeCount = await db.recipeInput.count({ where: { recipeId: recipeId! } })
    expect(beforeCount).toBe(3)

    const payload: RecipeInaccuratePayload = {
      recipeId: recipeId!,
      inputs: [
        { productId: targetProductId, qty: 99 }, // فقط همین عوض می‌شود
        { productId: otherProductId, qty: 11 },
        { productId: thirdProductId, qty: 7 },
      ],
    }
    const ctx = makeCtx(targetProductId, productionInputId, payload)

    await db.$transaction((tx) => resolveRecipeFix(tx, ctx))

    const afterCount = await db.recipeInput.count({ where: { recipeId: recipeId! } })
    expect(afterCount).toBe(beforeCount) // همان تعداد ردیف — هیچ ردیفی در Cascade گم نشده

    const after = await db.recipeInput.findMany({ where: { recipeId: recipeId! } })
    expect(after.find((i) => i.productId === targetProductId)!.qty).toBe(99)
    expect(after.find((i) => i.productId === otherProductId)!.qty).toBe(11) // دست‌نخورده
    expect(after.find((i) => i.productId === thirdProductId)!.qty).toBe(7) // دست‌نخورده
  })

  it('گارد افزوده: payload.recipeId با فرمول واقعی سند تولید یکی نیست ⟹ RecipeFixRecipeMismatchError', async () => {
    const outputProductId = await makeProduct(0)
    const targetProductId = await makeProduct(0)

    const { productionInputId } = await makeRecipeWithProductionOrder({
      outputProductId,
      inputs: [{ productId: targetProductId, qty: 2 }],
      targetProductId,
    })

    const payload: RecipeInaccuratePayload = { recipeId: 'یک-شناسهٔ-غلط', inputs: [{ productId: targetProductId, qty: 5 }] }
    const ctx = makeCtx(targetProductId, productionInputId, payload)

    await expect(db.$transaction((tx) => resolveRecipeFix(tx, ctx))).rejects.toBeInstanceOf(RecipeFixRecipeMismatchError)
  })

  it('گارد افزوده: کالای خروجی هم‌زمان ورودی فرمول ⟹ RecipeFixOutputAsInputError', async () => {
    const outputProductId = await makeProduct(0)
    const targetProductId = await makeProduct(0)

    const { recipeId, productionInputId } = await makeRecipeWithProductionOrder({
      outputProductId,
      inputs: [{ productId: targetProductId, qty: 2 }],
      targetProductId,
    })

    const payload: RecipeInaccuratePayload = {
      recipeId: recipeId!,
      inputs: [{ productId: targetProductId, qty: 5 }, { productId: outputProductId, qty: 1 }],
    }
    const ctx = makeCtx(targetProductId, productionInputId, payload)

    await expect(db.$transaction((tx) => resolveRecipeFix(tx, ctx))).rejects.toBeInstanceOf(RecipeFixOutputAsInputError)
  })

  it('گارد افزوده: payload.inputs شامل همان کالای مغایرت نیست ⟹ RecipeFixTargetProductMissingError', async () => {
    const outputProductId = await makeProduct(0)
    const targetProductId = await makeProduct(0)
    const otherProductId = await makeProduct(0)

    const { recipeId, productionInputId } = await makeRecipeWithProductionOrder({
      outputProductId,
      inputs: [{ productId: targetProductId, qty: 2 }, { productId: otherProductId, qty: 3 }],
      targetProductId,
    })

    // payload عمداً فقط otherProductId را دارد — targetProductId غایب است.
    const payload: RecipeInaccuratePayload = { recipeId: recipeId!, inputs: [{ productId: otherProductId, qty: 9 }] }
    const ctx = makeCtx(targetProductId, productionInputId, payload)

    await expect(db.$transaction((tx) => resolveRecipeFix(tx, ctx))).rejects.toBeInstanceOf(RecipeFixTargetProductMissingError)
  })
})
