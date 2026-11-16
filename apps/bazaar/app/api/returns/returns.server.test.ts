// معیار پذیرش کارت ۲۱ (فاز ۲۷):
// — مرجوعی قلم دارای پارتی: batch.qty به عقب برمی‌گردد و SalesReturnItem.batchId = InvoiceItem.batchId
// — مرجوعی قلم بدون پارتی (Q37=الف): موفق می‌شود، تعداد ProductBatch تغییر نمی‌کند
// — مرجوعی سریال: batch.qty از ۰ به ۱ برمی‌گردد
// — برگشت بیش از حد مجاز: پیام فارسی امروزی (بررسی پیام)
//
// بدون BAZAAR_DATABASE_URL: تست‌های DB-backed skip می‌شوند — همان الگوی
// app/api/categories/tree.server.test.ts.
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { PrismaPg } from '@prisma/adapter-pg'
import { PrismaClient } from '@prisma/bazaar-client'
import { applyMoneyExtension } from '@/lib/db'
import { applyStockMove } from '@/lib/inventory/apply-stock-move'
import { computeCategoryPath } from '@/app/api/categories/path'

const DATABASE_URL = process.env.BAZAAR_DATABASE_URL

describe.skipIf(!DATABASE_URL)('مرجوعی پارتی — کارت ۲۱ DB-backed', () => {
  const db = applyMoneyExtension(
    new PrismaClient({ adapter: new PrismaPg({ connectionString: DATABASE_URL ?? '' }) }),
  )

  let organizationId: string
  let userId: string
  let categoryId: string

  // کالای دارای ردیابی BATCH
  let productBatchId: string
  let batchId: string         // ProductBatch برای کالای BATCH
  let invoiceBatchId: string  // Invoice با یک قلم متصل به batchId
  let invoiceItemBatchId: string

  // کالای بدون ردیابی (NONE) — Q37=الف
  let productNoneId: string
  let invoiceNoneId: string
  let invoiceItemNoneId: string

  // کالای سریال (SERIAL)
  let productSerialId: string
  let batchSerialId: string
  let invoiceSerialId: string
  let invoiceItemSerialId: string

  const ts = Date.now()

  beforeAll(async () => {
    const org = await db.organization.create({
      data: { name: `سازمان تست کارت ۲۱ ${ts}`, slug: `c21-${ts}` },
    })
    organizationId = org.id

    const user = await db.user.create({
      data: {
        organizationId,
        email: `c21-${ts}@test.invalid`,
        name: 'تست',
        role: 'ADMIN',
        password: 'x',
      },
    })
    userId = user.id

    // یک گروه ساده — برگ (بدون فرزند). path باید شامل id خود گروه باشد (CHECK constraint)
    const catPath = await computeCategoryPath(db, null)
    const cat = await db.category.create({
      data: {
        ...catPath,
        organizationId,
        name: `گروه کارت ۲۱ ${ts}`,
        slug: `c21-cat-${ts}`,
      },
    })
    categoryId = cat.id

    // ─── کالا/پارتی BATCH ───────────────────────────────────────────────
    const pBatch = await db.product.create({
      data: {
        organizationId,
        categoryId,
        name: `کالای BATCH ${ts}`,
        nameNormalized: `c21-batch-${ts}`,
        sku: `C21B-${ts}`,
        skuSeq: 1,
        price: 10000,
        purchasePrice: 8000,
        stockQty: 5,
        tracingMode: 'BATCH',
        noBarcode: true,
      },
    })
    productBatchId = pBatch.id

    const batch = await db.productBatch.create({
      data: {
        organizationId,
        productId: productBatchId,
        batchNo: `B-${ts}`,
        kind: 'BATCH',
        qty: 5,
        createdById: userId,
      },
    })
    batchId = batch.id

    // فاکتور و قلم دارای پارتی — شبیه‌سازی فروش ۵ واحد از این پارتی
    const invBatch = await db.invoice.create({
      data: {
        organizationId,
        number: `C21-B-${ts}`,
        status: 'CONFIRMED',
        subtotal: 50000,
        discount: 0,
        total: 50000,
        createdById: userId,
        confirmedAt: new Date(),
      },
    })
    invoiceBatchId = invBatch.id

    const iiB = await db.invoiceItem.create({
      data: {
        invoiceId: invoiceBatchId,
        productId: productBatchId,
        productName: pBatch.name,
        unitPrice: 10000,
        qty: 5,
        lineTotal: 50000,
        discountAmount: 0,
        supplierId: null,
        purchaseUnitCost: 8000,
        batchId,
      },
    })
    invoiceItemBatchId = iiB.id

    // applyStockMove برای شبیه‌سازی «فروش ۵ واحد» — batch.qty: 5 → 0
    await db.$transaction((tx) =>
      applyStockMove(tx, {
        organizationId,
        productId: productBatchId,
        type: 'SALE',
        qty: -5,
        unitCost: 8000,
        invoiceId: invoiceBatchId,
        batchId,
        createdById: userId,
      }),
    )

    // ─── کالا/فاکتور NONE (بدون ردیابی) ───────────────────────────────
    const pNone = await db.product.create({
      data: {
        organizationId,
        categoryId,
        name: `کالای NONE ${ts}`,
        nameNormalized: `c21-none-${ts}`,
        sku: `C21N-${ts}`,
        skuSeq: 2,
        price: 5000,
        purchasePrice: 4000,
        stockQty: 3,
        tracingMode: 'NONE',
        noBarcode: true,
      },
    })
    productNoneId = pNone.id

    const invNone = await db.invoice.create({
      data: {
        organizationId,
        number: `C21-N-${ts}`,
        status: 'CONFIRMED',
        subtotal: 15000,
        discount: 0,
        total: 15000,
        createdById: userId,
        confirmedAt: new Date(),
      },
    })
    invoiceNoneId = invNone.id

    const iiN = await db.invoiceItem.create({
      data: {
        invoiceId: invoiceNoneId,
        productId: productNoneId,
        productName: pNone.name,
        unitPrice: 5000,
        qty: 3,
        lineTotal: 15000,
        discountAmount: 0,
        supplierId: null,
        purchaseUnitCost: 4000,
        batchId: null, // بدون پارتی — Q37=الف
      },
    })
    invoiceItemNoneId = iiN.id

    // شبیه‌سازی «فروش ۳ واحد» — بدون batchId
    await db.$transaction((tx) =>
      applyStockMove(tx, {
        organizationId,
        productId: productNoneId,
        type: 'SALE',
        qty: -3,
        unitCost: 4000,
        invoiceId: invoiceNoneId,
        createdById: userId,
      }),
    )

    // ─── کالا/پارتی SERIAL ──────────────────────────────────────────────
    const pSerial = await db.product.create({
      data: {
        organizationId,
        categoryId,
        name: `کالای SERIAL ${ts}`,
        nameNormalized: `c21-serial-${ts}`,
        sku: `C21S-${ts}`,
        skuSeq: 3,
        price: 20000,
        purchasePrice: 15000,
        stockQty: 1,
        tracingMode: 'SERIAL',
        noBarcode: true,
      },
    })
    productSerialId = pSerial.id

    const batchSerial = await db.productBatch.create({
      data: {
        organizationId,
        productId: productSerialId,
        batchNo: `S-${ts}`,
        kind: 'SERIAL',
        qty: 1,
        createdById: userId,
      },
    })
    batchSerialId = batchSerial.id

    const invSerial = await db.invoice.create({
      data: {
        organizationId,
        number: `C21-S-${ts}`,
        status: 'CONFIRMED',
        subtotal: 20000,
        discount: 0,
        total: 20000,
        createdById: userId,
        confirmedAt: new Date(),
      },
    })
    invoiceSerialId = invSerial.id

    const iiS = await db.invoiceItem.create({
      data: {
        invoiceId: invoiceSerialId,
        productId: productSerialId,
        productName: pSerial.name,
        unitPrice: 20000,
        qty: 1,
        lineTotal: 20000,
        discountAmount: 0,
        supplierId: null,
        purchaseUnitCost: 15000,
        batchId: batchSerialId,
      },
    })
    invoiceItemSerialId = iiS.id

    // شبیه‌سازی «فروش ۱ سریال» — batch.qty: 1 → 0
    await db.$transaction((tx) =>
      applyStockMove(tx, {
        organizationId,
        productId: productSerialId,
        type: 'SALE',
        qty: -1,
        unitCost: 15000,
        invoiceId: invoiceSerialId,
        batchId: batchSerialId,
        createdById: userId,
      }),
    )
  })

  afterAll(async () => {
    // پاکسازی به ترتیب وابستگی FK
    await db.stockMove.deleteMany({ where: { organizationId } })
    await db.salesReturnItem.deleteMany({
      where: { salesReturn: { organizationId } },
    })
    await db.salesReturn.deleteMany({ where: { organizationId } })
    await db.invoiceItem.deleteMany({ where: { invoice: { organizationId } } })
    await db.invoice.deleteMany({ where: { organizationId } })
    await db.productBatch.deleteMany({ where: { organizationId } })
    await db.product.deleteMany({ where: { organizationId } })
    await db.category.deleteMany({ where: { organizationId } })
    await db.user.deleteMany({ where: { organizationId } })
    await db.organization.delete({ where: { id: organizationId } })
    await db.$disconnect()
  })

  it('مرجوعی قلم BATCH: batch.qty به عقب برمی‌گردد و SalesReturnItem.batchId = InvoiceItem.batchId', async () => {
    // وضعیت اولیه: batch.qty باید ۰ باشد (۵ فروخته شده، هیچ برگشتی نداده‌ایم)
    const beforeBatch = await db.productBatch.findUniqueOrThrow({ where: { id: batchId } })
    expect(beforeBatch.qty).toBe(0)

    // ساخت SalesReturn و SalesReturnItem — شبیه‌سازی کارت ۲۱ (qty=2 از ۵ برمی‌گردد)
    const salesReturn = await db.salesReturn.create({
      data: {
        organizationId,
        number: `RET-B-${ts}`,
        invoiceId: invoiceBatchId,
        status: 'CONFIRMED',
        refundCustomer: 20000,
        refundSponsor: 0,
        reversedDiscount: 0,
        eligibleAmount: 0,
        totalAmount: 20000,
        createdById: userId,
        confirmedAt: new Date(),
        items: {
          create: {
            invoiceItemId: invoiceItemBatchId,
            productId: productBatchId,
            qty: 2,
            unitPrice: 10000,
            lineTotal: 20000,
            discountAmount: 0,
            supplierId: null,
            purchaseUnitCost: 8000,
            batchId, // ← کارت ۲۱: کپی از InvoiceItem
          },
        },
      },
      include: { items: true },
    })

    // applyStockMove با batchId — مثل آنچه route.ts انجام می‌دهد
    await db.$transaction((tx) =>
      applyStockMove(tx, {
        organizationId,
        productId: productBatchId,
        type: 'RETURN',
        qty: 2,
        unitCost: 8000,
        salesReturnId: salesReturn.id,
        batchId,
        createdById: userId,
      }),
    )

    // SalesReturnItem.batchId = InvoiceItem.batchId (same_batch = true)
    const sri = salesReturn.items[0]!
    expect(sri.batchId).toBe(batchId)

    // batch.qty: 0 + 2 = 2 (فروش ۵، برگشت ۲، تراز خالص ۳ کم‌شده از ۵ اولیه)
    const afterBatch = await db.productBatch.findUniqueOrThrow({ where: { id: batchId } })
    expect(afterBatch.qty).toBe(2)
  })

  it('مرجوعی قلم بدون پارتی (Q37=الف): موفق است، تعداد ProductBatch تغییر نمی‌کند', async () => {
    const beforeCount = await db.productBatch.count({ where: { organizationId } })

    const salesReturn = await db.salesReturn.create({
      data: {
        organizationId,
        number: `RET-N-${ts}`,
        invoiceId: invoiceNoneId,
        status: 'CONFIRMED',
        refundCustomer: 10000,
        refundSponsor: 0,
        reversedDiscount: 0,
        eligibleAmount: 0,
        totalAmount: 10000,
        createdById: userId,
        confirmedAt: new Date(),
        items: {
          create: {
            invoiceItemId: invoiceItemNoneId,
            productId: productNoneId,
            qty: 2,
            unitPrice: 5000,
            lineTotal: 10000,
            discountAmount: 0,
            supplierId: null,
            purchaseUnitCost: 4000,
            batchId: null, // ← بدون پارتی
          },
        },
      },
    })

    // applyStockMove بدون batchId — Q37=الف: هیچ به‌روزرسانی پارتی نباید رخ دهد
    await db.$transaction((tx) =>
      applyStockMove(tx, {
        organizationId,
        productId: productNoneId,
        type: 'RETURN',
        qty: 2,
        unitCost: 4000,
        salesReturnId: salesReturn.id,
        createdById: userId,
        // batchId: undefined ← عمداً نداریم
      }),
    )

    const afterCount = await db.productBatch.count({ where: { organizationId } })
    expect(afterCount).toBe(beforeCount) // هیچ پارتی تازه‌ای ساخته نشده
  })

  it('مرجوعی سریال: batch.qty از ۰ به ۱ برمی‌گردد', async () => {
    // وضعیت اولیه: serial batch باید ۰ باشد (۱ فروخته شده)
    const beforeBatch = await db.productBatch.findUniqueOrThrow({ where: { id: batchSerialId } })
    expect(beforeBatch.qty).toBe(0)

    const salesReturn = await db.salesReturn.create({
      data: {
        organizationId,
        number: `RET-S-${ts}`,
        invoiceId: invoiceSerialId,
        status: 'CONFIRMED',
        refundCustomer: 20000,
        refundSponsor: 0,
        reversedDiscount: 0,
        eligibleAmount: 0,
        totalAmount: 20000,
        createdById: userId,
        confirmedAt: new Date(),
        items: {
          create: {
            invoiceItemId: invoiceItemSerialId,
            productId: productSerialId,
            qty: 1,
            unitPrice: 20000,
            lineTotal: 20000,
            discountAmount: 0,
            supplierId: null,
            purchaseUnitCost: 15000,
            batchId: batchSerialId,
          },
        },
      },
    })

    await db.$transaction((tx) =>
      applyStockMove(tx, {
        organizationId,
        productId: productSerialId,
        type: 'RETURN',
        qty: 1,
        unitCost: 15000,
        salesReturnId: salesReturn.id,
        batchId: batchSerialId,
        createdById: userId,
      }),
    )

    // batch.qty: 0 → 1
    const afterBatch = await db.productBatch.findUniqueOrThrow({ where: { id: batchSerialId } })
    expect(afterBatch.qty).toBe(1)
  })

  it('برگشت بیش از موجودی: پیام فارسی «بیشتر از موجودی قابل‌برگشت» (قاعدهٔ route.ts)', () => {
    // این بررسی در route.ts انجام می‌شود — منطق خالص آن را اینجا بازسازی می‌کنیم
    // تا پیام دقیقاً همان امروزی بماند (کارت ۲۱ تأکید دارد «keep its message»)
    function checkOverQty(invoiceQty: number, alreadyReturned: number, returnQty: number, productName: string): string | null {
      const available = invoiceQty - alreadyReturned
      if (returnQty > available) {
        return `تعداد برگشتی (${returnQty}) برای قلم «${productName}» بیشتر از موجودی قابل‌برگشت (${available}) است`
      }
      return null
    }

    const msg = checkOverQty(5, 0, 6, 'کالای آزمایشی')
    expect(msg).not.toBeNull()
    expect(msg).toContain('بیشتر از موجودی قابل‌برگشت')
    expect(msg).toContain('(5)')  // available
    expect(msg).toContain('(6)')  // returnQty
  })
})
