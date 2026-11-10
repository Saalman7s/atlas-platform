// معیار پذیرش کارت ۰۲ (docs/bazaar/tasks/phase-19/cards/02.md؛ سند §۲-۲ ردیف ۱، §۲-۳):
// کمبود صفر چیزی نمی‌نویسد · دو ورودی کم‌شده دو ردیف می‌نویسد · stockQtyAtProduction
// null به‌صورت null ذخیره می‌شود نه صفر · مسیر P2002 ردیف موجود را برمی‌گرداند.
//
// بدون mock روی Prisma — همان الگوی apps/bazaar/lib/inventory/apply-stock-move.concurrency.test.ts
// چون InventoryDiscrepancy دو FK واقعی (organizationId، createdById) دارد که فقط
// دیتابیس واقعی می‌تواند بسنجد؛ خودِ کمبود رقابتی (P2002) هم رفتار واقعی ایندکس
// یکتای Postgres است، نه چیزی که با mock صادقانه تقلید شود.
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { PrismaPg } from '@prisma/adapter-pg'
import { PrismaClient } from '@prisma/bazaar-client'
import { applyMoneyExtension } from '@/lib/db'
import { openProductionShortageDiscrepancy } from './open-discrepancy'
import { computeCategoryPath } from '@/app/api/categories/path'

const DATABASE_URL = process.env.BAZAAR_DATABASE_URL ?? 'postgresql://atlas:atlas@localhost:5432/bazaar_db'
const db = applyMoneyExtension(new PrismaClient({ adapter: new PrismaPg({ connectionString: DATABASE_URL }) }))

describe('openProductionShortageDiscrepancy (فاز ۱۹ کارت ۰۲)', () => {
  let organizationId: string
  let productId: string
  let userId: string

  beforeAll(async () => {
    const org = await db.organization.create({
      data: { name: 'سازمان تست فاز ۱۹', slug: `phase19-open-discrepancy-${Date.now()}` },
    })
    organizationId = org.id

    const category = await db.category.create({
      data: {
        ...(await computeCategoryPath(db, null)),
        organizationId,
        name: 'دستهٔ تست',
        slug: `phase19-cat-${Date.now()}`,
        skuPrefix: 'P19',
        numericCode: 998,
      },
    })

    const supplier = await db.supplier.create({ data: { organizationId, name: 'تأمین‌کنندهٔ تست فاز ۱۹' } })

    const user = await db.user.create({
      data: {
        organizationId,
        email: `phase19-open-discrepancy-${Date.now()}@test.local`,
        password: 'x',
        name: 'کاربر تست',
        role: 'ADMIN',
      },
    })
    userId = user.id

    const product = await db.product.create({
      data: {
        organizationId,
        name: 'کالای تست فاز ۱۹',
        nameNormalized: 'کالای تست فاز ۱۹',
        sku: `P19-${Date.now()}`,
        price: 10_000,
        categoryId: category.id,
        supplierId: supplier.id,
        skuSeq: 1,
        trackInventory: true,
        stockQty: 0,
        noBarcode: true,
      },
    })
    productId = product.id
  })

  afterAll(async () => {
    await db.inventoryDiscrepancy.deleteMany({ where: { organizationId } })
    await db.product.deleteMany({ where: { organizationId } })
    await db.user.deleteMany({ where: { organizationId } })
    await db.supplier.deleteMany({ where: { organizationId } })
    await db.category.deleteMany({ where: { organizationId } })
    await db.organization.delete({ where: { id: organizationId } })
    await db.$disconnect()
  })

  it('کمبود صفر — هیچ ردیفی ساخته نمی‌شود', async () => {
    const productionInputId = `pi-zero-${Date.now()}`
    const result = await db.$transaction((tx) =>
      openProductionShortageDiscrepancy(tx, {
        organizationId,
        productId,
        productionInputId,
        shortageQty: 0,
        stockQtyAtProduction: 5,
        createdById: userId,
      }),
    )
    expect(result).toBeNull()
    const row = await db.inventoryDiscrepancy.findUnique({ where: { productionInputId } })
    expect(row).toBeNull()
  })

  it('دو ورودی کم‌شده — دو ردیف، و ناوردای §۲-۳: Σ qty = Σ shortageQty', async () => {
    const piA = `pi-a-${Date.now()}`
    const piB = `pi-b-${Date.now()}`
    const shortages = [
      { productionInputId: piA, shortageQty: 3, stockQtyAtProduction: 2 },
      { productionInputId: piB, shortageQty: 7, stockQtyAtProduction: 0 },
    ]

    // ترتیبی، نه Promise.all — دقیقاً مثل فراخوانی واقعی در confirm/route.ts که داخل
    // یک حلقهٔ for روی هر ورودی سند یک‌به‌یک صدا می‌زند. تراکنش تودرتوی هر فراخوان
    // (بالا) روی یک کانکشن است و هم‌زمانی را پشتیبانی نمی‌کند.
    const created = []
    for (const s of shortages) {
      created.push(
        await db.$transaction((tx) =>
          openProductionShortageDiscrepancy(tx, {
            organizationId,
            productId,
            productionInputId: s.productionInputId,
            shortageQty: s.shortageQty,
            stockQtyAtProduction: s.stockQtyAtProduction,
            createdById: userId,
          }),
        ),
      )
    }

    expect(created).toHaveLength(2)
    const rows = await db.inventoryDiscrepancy.findMany({
      where: { productionInputId: { in: [piA, piB] } },
      orderBy: { productionInputId: 'asc' },
    })
    expect(rows).toHaveLength(2)
    for (const row of rows) {
      expect(row.source).toBe('PRODUCTION_SHORTAGE')
      expect(row.status).toBe('OPEN')
    }

    const sumQty = rows.reduce((acc, r) => acc + r.qty, 0)
    const sumShortage = shortages.reduce((acc, s) => acc + s.shortageQty, 0)
    expect(sumQty).toBe(sumShortage) // Σ qty ردیف‌های مغایرت = Σ shortageQty سند (سند §۲-۳)
  })

  it('stockQtyAtProduction: null به‌صورت null ذخیره می‌شود، نه صفر (ق۱۰ پک)', async () => {
    const productionInputId = `pi-null-stock-${Date.now()}`
    await db.$transaction((tx) =>
      openProductionShortageDiscrepancy(tx, {
        organizationId,
        productId,
        productionInputId,
        shortageQty: 4,
        stockQtyAtProduction: null,
        createdById: userId,
      }),
    )
    const row = await db.inventoryDiscrepancy.findUnique({ where: { productionInputId } })
    expect(row).not.toBeNull()
    expect(row!.systemQtyAtDiscovery).toBeNull()
  })

  it('مسیر P2002 — تأیید دوبارهٔ همان سند ردیف موجود را برمی‌گرداند، دومی نمی‌سازد', async () => {
    const productionInputId = `pi-race-${Date.now()}`
    const existing = await db.inventoryDiscrepancy.create({
      data: {
        organizationId,
        productId,
        source: 'PRODUCTION_SHORTAGE',
        productionInputId,
        qty: 9,
        systemQtyAtDiscovery: 1,
        status: 'OPEN',
        createdById: userId,
      },
      select: { id: true },
    })

    const result = await db.$transaction((tx) =>
      openProductionShortageDiscrepancy(tx, {
        organizationId,
        productId,
        productionInputId,
        shortageQty: 9,
        stockQtyAtProduction: 1,
        createdById: userId,
      }),
    )

    expect(result).toEqual({ id: existing.id })
    const rows = await db.inventoryDiscrepancy.findMany({ where: { productionInputId } })
    expect(rows).toHaveLength(1) // دومی ساخته نشد
  })
})
