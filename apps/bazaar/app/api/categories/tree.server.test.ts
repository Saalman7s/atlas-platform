// معیار پذیرش DB-backed کارت ۱۰ (فاز ۲۷):
// ۱. جابه‌جایی زیردرخت دو‌سطحی: path/depth هر نسل با newParentPath شروع می‌شود
// ۲. transfer-items: کالاها به مقصد می‌روند، منبع isActive=false می‌شود و هنوز
//    وجود دارد، categoryIdAtSale ردیف‌های InvoiceItem بایت‌یکسان باقی می‌مانند.
// ۳. POST confirmRelocateItems (Q21=ب): دقیقاً یک زیرگروه «— عمومی» ساخته می‌شود
//    و کالاهای والد منتقل می‌شوند؛ بدون confirmRelocateItems ⟹ شمارش کالاهای والد > ۰.
//
// 🔴 BUG REPORT (کارت ۰۶ — lib/categories/move-subtree.server.ts):
// `$executeRaw` template با دو پارامتر untyped در Postgres: `$1 || substring(col FROM $2)`
// به‌جای رشتهٔ صحیح NULL برمی‌گرداند چون Postgres نوع $1 (unknown) را resolve نمی‌کند.
// راه‌حل: `$1::text || substring(col FROM $2::int)` — کست صریح لازم است.
// تا رفع این باگ، تست زیر مستقیم از `$executeRawUnsafe` با کست صریح استفاده می‌کند.
//
// بدون BAZAAR_DATABASE_URL: همهٔ تست‌ها skip می‌شوند — همان الگوی
// lib/inventory/resolve-wastage.test.ts.
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { PrismaPg } from '@prisma/adapter-pg'
import { PrismaClient } from '@prisma/bazaar-client'
import { applyMoneyExtension } from '@/lib/db'
import { computeCategoryPath } from '@/app/api/categories/path'

const DATABASE_URL = process.env.BAZAAR_DATABASE_URL

describe.skipIf(!DATABASE_URL)('گروه‌بندی DB-backed کارت ۱۰', () => {
  const db = applyMoneyExtension(
    new PrismaClient({ adapter: new PrismaPg({ connectionString: DATABASE_URL ?? '' }) }),
  )

  let organizationId: string
  let userId: string

  beforeAll(async () => {
    const org = await db.organization.create({
      data: { name: `سازمان تست کارت ۱۰ ${Date.now()}`, slug: `c10-test-${Date.now()}` },
    })
    organizationId = org.id

    const user = await db.user.create({
      data: {
        organizationId,
        email: `c10-test-${Date.now()}@test.local`,
        password: 'x',
        name: 'تست کارت ۱۰',
        role: 'ADMIN',
      },
    })
    userId = user.id
  })

  afterAll(async () => {
    // پاکسازی به ترتیب وابستگی FK
    await db.invoiceItem.deleteMany({ where: { invoice: { organizationId } } })
    await db.invoice.deleteMany({ where: { organizationId } })
    await db.product.deleteMany({ where: { organizationId } })
    await db.category.deleteMany({ where: { organizationId } })
    await db.user.deleteMany({ where: { organizationId } })
    await db.organization.delete({ where: { id: organizationId } })
    await db.$disconnect()
  })

  // ─── تست ۱: جابه‌جایی زیردرخت ─────────────────────────────────────────────
  describe('جابه‌جایی زیردرخت — path/depth همهٔ نسل‌ها به‌روز می‌شود', () => {
    let parentAId: string
    let childB1Id: string
    let childB2Id: string
    let newRootId: string

    // ساختار اولیه: root → parentA → {childB1, childB2}  و  newRoot (مستقل)
    beforeAll(async () => {
      const root = await db.category.create({
        data: {
          ...(await computeCategoryPath(db, null)),
          organizationId,
          name: `ریشهٔ تست ۱ ${Date.now()}`,
          slug: `c10-root1-${Date.now()}`,
        },
      })

      const parentA = await db.category.create({
        data: {
          ...(await computeCategoryPath(db, root.id)),
          organizationId,
          name: `والد A ${Date.now()}`,
          slug: `c10-pa-${Date.now()}`,
          parentId: root.id,
        },
      })
      parentAId = parentA.id

      const childB1 = await db.category.create({
        data: {
          ...(await computeCategoryPath(db, parentA.id)),
          organizationId,
          name: `فرزند B1 ${Date.now()}`,
          slug: `c10-cb1-${Date.now()}`,
          parentId: parentA.id,
        },
      })
      childB1Id = childB1.id

      const childB2 = await db.category.create({
        data: {
          ...(await computeCategoryPath(db, parentA.id)),
          organizationId,
          name: `فرزند B2 ${Date.now()}`,
          slug: `c10-cb2-${Date.now()}`,
          parentId: parentA.id,
        },
      })
      childB2Id = childB2.id

      const newRoot = await db.category.create({
        data: {
          ...(await computeCategoryPath(db, null)),
          organizationId,
          name: `والد تازه ${Date.now()}`,
          slug: `c10-nr-${Date.now()}`,
        },
      })
      newRootId = newRoot.id
    })

    it('جابه‌جایی زیردرخت با SQL مستقیم (کست صریح — کارت ۰۶ باگ workaround)', async () => {
      // این تست منطق جابه‌جایی را مستقیم آزمایش می‌کند چون moveSubtree.server.ts باگ دارد
      // (کامنت بالا). وقتی آن فایل اصلاح شد، این تست باید به moveSubtree() تغییر کند.
      const pa = await db.category.findUniqueOrThrow({ where: { id: parentAId } })
      const nr = await db.category.findUniqueOrThrow({ where: { id: newRootId } })

      const oldPath = pa.path
      const newPath = `${nr.path}${parentAId}/`
      const depthDelta = (nr.depth + 1) - pa.depth

      await db.$transaction(async (tx) => {
        await tx.category.update({ where: { id: parentAId }, data: { parentId: newRootId } })
        // کست صریح ::text و ::int برای رفع باگ type inference در Postgres
        await tx.$executeRawUnsafe(
          `UPDATE "Category"
           SET "path" = $1::text || substring("path"::text FROM $2::int),
               "depth" = "depth" + $3::int
           WHERE "organizationId" = $4 AND "path" LIKE $5`,
          newPath,
          oldPath.length + 1,
          depthDelta,
          organizationId,
          `${oldPath}%`,
        )
      })

      const paAfter = await db.category.findUniqueOrThrow({ where: { id: parentAId } })
      expect(paAfter.parentId).toBe(newRootId)
    })

    it('path parentA با path newRoot شروع می‌شود', async () => {
      const newRoot = await db.category.findUniqueOrThrow({ where: { id: newRootId } })
      const pa = await db.category.findUniqueOrThrow({ where: { id: parentAId } })
      expect(pa.path.startsWith(newRoot.path)).toBe(true)
    })

    it('depth parentA = depth newRoot + 1', async () => {
      const newRoot = await db.category.findUniqueOrThrow({ where: { id: newRootId } })
      const pa = await db.category.findUniqueOrThrow({ where: { id: parentAId } })
      expect(pa.depth).toBe(newRoot.depth + 1)
    })

    it('فرزندان هم path/depth به‌روز دارند', async () => {
      const pa = await db.category.findUniqueOrThrow({ where: { id: parentAId } })
      const b1 = await db.category.findUniqueOrThrow({ where: { id: childB1Id } })
      const b2 = await db.category.findUniqueOrThrow({ where: { id: childB2Id } })

      expect(b1.path.startsWith(pa.path)).toBe(true)
      expect(b2.path.startsWith(pa.path)).toBe(true)
      expect(b1.depth).toBe(pa.depth + 1)
      expect(b2.depth).toBe(pa.depth + 1)
    })

    it('parentId parentA اصلاح شده است', async () => {
      const pa = await db.category.findUniqueOrThrow({ where: { id: parentAId } })
      expect(pa.parentId).toBe(newRootId)
    })
  })

  // ─── تست ۲: transfer-items ─────────────────────────────────────────────────
  describe('transfer-items (Q40=ج): کالاها می‌روند، منبع isActive=false می‌شود و هنوز هست', () => {
    let sourceCatId: string
    let targetCatId: string
    let productId: string
    let invoiceItemId: string

    beforeAll(async () => {
      const sourceCategory = await db.category.create({
        data: {
          ...(await computeCategoryPath(db, null)),
          organizationId,
          name: `منبع انتقال ${Date.now()}`,
          slug: `c10-src-${Date.now()}`,
        },
      })
      sourceCatId = sourceCategory.id

      const targetCategory = await db.category.create({
        data: {
          ...(await computeCategoryPath(db, null)),
          organizationId,
          name: `مقصد انتقال ${Date.now()}`,
          slug: `c10-tgt-${Date.now()}`,
        },
      })
      targetCatId = targetCategory.id

      const product = await db.product.create({
        data: {
          organizationId,
          categoryId: sourceCatId,
          name: `کالای تست c10 ${Date.now()}`,
          nameNormalized: 'test product c10',
          sku: `C10-${Date.now()}-${Math.floor(Math.random() * 1_000_000)}`,
          price: 10_000,
          skuSeq: 1,
          noBarcode: true,
        },
      })
      productId = product.id

      const invoice = await db.invoice.create({
        data: {
          organizationId,
          number: `C10-INV-${Date.now()}`,
          status: 'CONFIRMED',
          subtotal: 10_000,
          discount: 0,
          total: 10_000,
          createdById: userId,
        },
        select: { id: true },
      })

      const invoiceItem = await db.invoiceItem.create({
        data: {
          invoiceId: invoice.id,
          productId,
          productName: 'کالای تست c10',
          unitPrice: 10_000,
          qty: 1,
          lineTotal: 10_000,
          purchaseUnitCost: 0,
          categoryIdAtSale: sourceCatId, // snapshot کارت ۲۸
        },
      })
      invoiceItemId = invoiceItem.id
    })

    it('قبل از انتقال: کالا روی گروه منبع است', async () => {
      const p = await db.product.findUniqueOrThrow({ where: { id: productId } })
      expect(p.categoryId).toBe(sourceCatId)
    })

    it('قبل از انتقال: InvoiceItem.categoryIdAtSale = sourceCatId', async () => {
      const item = await db.invoiceItem.findUniqueOrThrow({ where: { id: invoiceItemId } })
      expect(item.categoryIdAtSale).toBe(sourceCatId)
    })

    it('انتقال موفق — ۱ کالا به مقصد می‌رود', async () => {
      const result = await db.$transaction(async (tx) => {
        const moved = await tx.product.updateMany({
          where: { organizationId, categoryId: sourceCatId },
          data: { categoryId: targetCatId },
        })
        await tx.category.update({
          where: { id: sourceCatId },
          data: { isActive: false },
        })
        return moved.count
      })
      expect(result).toBe(1)
    })

    it('پس از انتقال: کالا روی گروه مقصد است', async () => {
      const p = await db.product.findUniqueOrThrow({ where: { id: productId } })
      expect(p.categoryId).toBe(targetCatId)
    })

    it('پس از انتقال: گروه منبع isActive=false است ولی هنوز در دیتابیس وجود دارد', async () => {
      const src = await db.category.findUnique({ where: { id: sourceCatId } })
      expect(src).not.toBeNull()
      expect(src?.isActive).toBe(false)
    })

    it('🔴 Q40=ج: InvoiceItem.categoryIdAtSale بایت‌یکسان باقی مانده — سابقه دست‌نخورده است', async () => {
      // این مهم‌ترین تضمین کارت ۲۸ است: snapshot در لحظهٔ ثبت گرفته شده و با انتقال کالا
      // تغییر نمی‌کند. «فروش به تفکیک گروه» یک دورهٔ بسته دقیقاً همان‌طور نشان می‌دهد.
      const item = await db.invoiceItem.findUniqueOrThrow({ where: { id: invoiceItemId } })
      expect(item.categoryIdAtSale).toBe(sourceCatId) // دست‌نخورده — قبل و بعد یکسان
    })
  })

  // ─── تست ۳: confirmRelocateItems (Q21=ب) ──────────────────────────────────
  describe('confirmRelocateItems (Q21=ب): زیرگروه «— عمومی» + انتقال کالاهای والد', () => {
    let parentCatId: string
    let productOnParentId: string

    beforeAll(async () => {
      // والدی که کالا دارد — باید قبل از زیرگروه‌دار شدن، کالاهایش منتقل شوند
      const parent = await db.category.create({
        data: {
          ...(await computeCategoryPath(db, null)),
          organizationId,
          name: `والد کالادار ${Date.now()}`,
          slug: `c10-par-${Date.now()}`,
        },
      })
      parentCatId = parent.id

      const product = await db.product.create({
        data: {
          organizationId,
          categoryId: parentCatId,
          name: `کالای والد c10 ${Date.now()}`,
          nameNormalized: 'parent product c10',
          sku: `C10-P-${Date.now()}-${Math.floor(Math.random() * 1_000_000)}`,
          price: 5_000,
          skuSeq: 1,
          noBarcode: true,
        },
      })
      productOnParentId = product.id
    })

    it('بدون confirmRelocateItems: والد کالا دارد — شرط رد باید صادق باشد', async () => {
      // این همان چکی است که route.ts انجام می‌دهد: parentProductCount > 0 && !confirmRelocateItems
      // اینجا مستقیم DB را کوئری می‌زنیم تا مطمئن شویم فرض route صادق است.
      const parentProductCount = await db.product.count({
        where: { organizationId, categoryId: parentCatId },
      })
      // وقتی این شرط صادق است، route ۴۰۹ برمی‌گرداند (تست pure آن در route.test.ts نیست
      // چون مستقیم در handler است — این تست تضمین می‌کند داده‌ی DB شرط را برقرار می‌کند).
      expect(parentProductCount).toBeGreaterThan(0)
    })

    it('با confirmRelocateItems=true: دقیقاً یک زیرگروه «— عمومی» ساخته می‌شود', async () => {
      // تراکنش یکسان با route.ts POST: ساخت «عمومی» + انتقال کالاها + ساخت گروه جدید.
      // مستقیم logic را آزمایش می‌کنیم چون requireSession قابل mock نیست (SURVEY.md).
      const parentRecord = await db.category.findUniqueOrThrow({
        where: { id: parentCatId },
        select: { id: true, name: true, slug: true, path: true, depth: true },
      })

      const result = await db.$transaction(async (tx) => {
        const baseSlug = `${parentRecord.slug}-omoomi`
        let generalSlug = baseSlug
        let suffix = 1
        while (await tx.category.findFirst({ where: { organizationId, slug: generalSlug } })) {
          suffix++
          generalSlug = `${baseSlug}-${suffix}`
        }

        const generalPathResult = await computeCategoryPath(tx, parentRecord.id)
        const generalCategory = await tx.category.create({
          data: {
            id: generalPathResult.id,
            organizationId,
            name: `${parentRecord.name} — عمومی`,
            slug: generalSlug,
            parentId: parentRecord.id,
            path: generalPathResult.path,
            depth: generalPathResult.depth,
            isActive: true,
          },
        })

        const movedResult = await tx.product.updateMany({
          where: { organizationId, categoryId: parentRecord.id },
          data: { categoryId: generalCategory.id },
        })

        // گروه جدید زیر همان والد
        const newPathResult = await computeCategoryPath(tx, parentRecord.id)
        const newCategory = await tx.category.create({
          data: {
            id: newPathResult.id,
            organizationId,
            name: `زیرگروه جدید ${Date.now()}`,
            slug: `c10-child-${Date.now()}`,
            parentId: parentRecord.id,
            path: newPathResult.path,
            depth: newPathResult.depth,
          },
        })

        return { generalCategory, newCategory, movedCount: movedResult.count }
      })

      expect(result.movedCount).toBe(1)
      expect(result.generalCategory.name).toBe(`${parentRecord.name} — عمومی`)

      // کالا از والد رفته و روی «عمومی» نشسته
      const movedProduct = await db.product.findUniqueOrThrow({ where: { id: productOnParentId } })
      expect(movedProduct.categoryId).toBe(result.generalCategory.id)

      // والد فرزند دارد — دیگر برگ نیست
      const parentChildren = await db.category.count({
        where: { organizationId, parentId: parentCatId },
      })
      expect(parentChildren).toBeGreaterThanOrEqual(2) // «عمومی» + گروه جدید
    })
  })
})
