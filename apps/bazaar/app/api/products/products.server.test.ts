// معیار پذیرش DB-backed کارت ۱۲ (فاز ۲۷):
// ۱. ثبت کالا روی گروه غیر-برگ → ۴۲۲ فارسی
// ۲. ثبت کالا روی گروه برگ → SKU از نیای کددار (دو سطح بالاتر)
//
// بدون BAZAAR_DATABASE_URL: همهٔ تست‌ها skip می‌شوند — همان الگوی tree.server.test.ts.
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { PrismaPg } from '@prisma/adapter-pg'
import { PrismaClient } from '@prisma/bazaar-client'
import { applyMoneyExtension } from '@/lib/db'
import { computeCategoryPath } from '@/app/api/categories/path'
import { assertLeafCategory } from '@/lib/categories/leaf.server'
import { resolveCodingAncestor } from '@/lib/products/resolve-coding-ancestor.server'
import { generateSku } from '@/lib/generate-sku'

const DATABASE_URL = process.env.BAZAAR_DATABASE_URL

describe.skipIf(!DATABASE_URL)('API کالا DB-backed کارت ۱۲', () => {
  const db = applyMoneyExtension(
    new PrismaClient({ adapter: new PrismaPg({ connectionString: DATABASE_URL ?? '' }) }),
  )

  let organizationId: string
  // درخت: root (skuPrefix='TEST') → parent (غیر-برگ) → leaf (برگ واقعی)
  let rootCatId: string
  let parentCatId: string
  let leafCatId: string

  beforeAll(async () => {
    const org = await db.organization.create({
      data: { name: `سازمان تست کارت ۱۲ ${Date.now()}`, slug: `c12-test-${Date.now()}` },
    })
    organizationId = org.id

    // ریشه: کددار — skuPrefix مشخص دارد تا SKU برگ از نیا بیاید
    const rootPath = await computeCategoryPath(db, null)
    const root = await db.category.create({
      data: {
        ...rootPath,
        organizationId,
        name: `ریشهٔ کددار c12 ${Date.now()}`,
        slug: `c12-root-${Date.now()}`,
        skuPrefix: 'TEST',
        numericCode: 1200,
      },
    })
    rootCatId = root.id

    // والد میانی (غیر-برگ — چون یک فرزند خواهد داشت)
    const parentPath = await computeCategoryPath(db, rootCatId)
    const parent = await db.category.create({
      data: {
        ...parentPath,
        organizationId,
        name: `والد میانی c12 ${Date.now()}`,
        slug: `c12-mid-${Date.now()}`,
        parentId: rootCatId,
      },
    })
    parentCatId = parent.id

    // برگ: فرزند والد میانی
    const leafPath = await computeCategoryPath(db, parentCatId)
    const leaf = await db.category.create({
      data: {
        ...leafPath,
        organizationId,
        name: `برگ c12 ${Date.now()}`,
        slug: `c12-leaf-${Date.now()}`,
        parentId: parentCatId,
      },
    })
    leafCatId = leaf.id
  })

  afterAll(async () => {
    await db.product.deleteMany({ where: { organizationId } })
    await db.category.deleteMany({ where: { organizationId } })
    await db.organization.delete({ where: { id: organizationId } })
    await db.$disconnect()
  })

  it('assertLeafCategory: والد میانی (غیر-برگ) → پیام فارسی برمی‌گرداند', async () => {
    const msg = await assertLeafCategory(organizationId, parentCatId)
    expect(msg).not.toBeNull()
    // پیام باید فارسی و حاوی «زیرگروه» باشد
    expect(msg).toMatch(/زیرگروه/)
  })

  it('assertLeafCategory: برگ → null (مجاز)', async () => {
    const msg = await assertLeafCategory(organizationId, leafCatId)
    expect(msg).toBeNull()
  })

  it('ثبت کالا روی گروه غیر-برگ → assertLeafCategory خطا برمی‌گرداند', async () => {
    // این تست رفتار route.ts را از طریق assertLeafCategory بازسازی می‌کند؛
    // چون requireSession قابل mock نیست، تابع پایه را مستقیم تست می‌کنیم.
    const leafError = await assertLeafCategory(organizationId, parentCatId)
    expect(leafError).not.toBeNull()
    // کد وضعیت ۴۲۲ را route.ts به آن اضافه می‌کند — پیام را اینجا تأیید می‌کنیم
    expect(leafError).toMatch(/زیرگروه/)
  })

  it('ثبت کالا روی برگ → SKU از نیای کددار (دو سطح بالاتر) می‌آید', async () => {
    // ابتدا تأیید می‌کنیم برگ مجاز است
    const leafError = await assertLeafCategory(organizationId, leafCatId)
    expect(leafError).toBeNull()

    // نیای کددار را resolve می‌کنیم
    const coding = await resolveCodingAncestor(organizationId, leafCatId)
    expect(coding.skuPrefix.ok).toBe(true)
    if (!coding.skuPrefix.ok) return

    // پیشوند باید از ریشه باشد نه از برگ (که skuPrefix ندارد)
    expect(coding.skuPrefix.value).toBe('TEST')
    // categoryId نیای کددار باید ریشه باشد
    expect(coding.skuPrefix.categoryId).toBe(rootCatId)

    // SKU ایجاد می‌کنیم و تأیید می‌کنیم پیشوند درست است
    const user = await db.user.create({
      data: {
        organizationId,
        email: `c12-sku-${Date.now()}@test.local`,
        password: 'x',
        name: 'تست SKU c12',
        role: 'ADMIN',
      },
    })

    const { sku } = await db.$transaction(async (tx) => generateSku(tx, organizationId, leafCatId))
    expect(sku.startsWith('TEST')).toBe(true)

    // کالا روی برگ ثبت می‌کنیم
    const product = await db.product.create({
      data: {
        organizationId,
        categoryId: leafCatId,
        name: `کالای تست برگ c12 ${Date.now()}`,
        nameNormalized: `c12-leaf-product-${Date.now()}`,
        sku,
        skuSeq: 1,
        price: 5000,
        noBarcode: true,
      },
    })
    expect(product.sku).toMatch(/^TEST/)

    // پاکسازی کاربر
    await db.user.delete({ where: { id: user.id } })
  })
})
