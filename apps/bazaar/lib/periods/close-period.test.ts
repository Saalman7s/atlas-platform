// فاز ۲۱ کارت ۲۴ (س۳، ۰۴ ۱۴۰۵/۰۷/۲۸) — تست خالص `preflightBlocksClose`، بدون DB/
// تراکنش (الگوی reopen-period.test.ts روی acknowledgedWarningsMatch).
//
// 🔴 پایین فایل (کارت ۱۴ فاز ۱۹) یک describe دوم دارد که DB واقعی می‌خواهد —
// OPEN_INVENTORY_DISCREPANCY از collectPeriodInputs.ts می‌آید، نه از این فایل، و آن
// فایل مثل lib/inventory/open-discrepancy.test.ts روی Prisma واقعی تست می‌شود
// (FK واقعی organizationId/productId/createdById، بدون mock صادق).
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { PrismaPg } from '@prisma/adapter-pg'
import { PrismaClient } from '@prisma/bazaar-client'
import { applyMoneyExtension } from '@/lib/db'
import { assertDepreciationApprovable, closePeriod, DepreciationApprovalNotCoveredError, preflightBlocksClose } from './close-period'
import { runPeriodPreflight, type PreflightFinding } from './collect-period-inputs'
import { jalaliQuarterRange } from './jalali-quarter'
import { ensureWastageExpenseCategory } from '@/lib/inventory/wastage-expense-category'
import { computeCategoryPath } from '@/app/api/categories/path'

const depreciationWarning: PreflightFinding = {
  code: 'DEPRECIATION_MONTHS_MISSING',
  severity: 'warning',
  message: 'استهلاک ماه‌های مهر ۱۴۰۵ هنوز اجرا نشده است — پیش از بستن دوره، استهلاک این ماه‌ها را ثبت کنید',
}

const draftInvoiceBlocker: PreflightFinding = {
  code: 'DRAFT_PURCHASE_INVOICE',
  severity: 'blocker',
  message: 'فاکتور خرید پیش‌نویس #۱ با تاریخ ۱۴۰۵/۰۷/۰۱ باید تأیید یا لغو شود',
}

describe('preflightBlocksClose', () => {
  it('هیچ یافته‌ای ⟹ رد نمی‌کند', () => {
    expect(preflightBlocksClose([], [])).toBe(false)
  })

  it('فقط warning + بدون تاییدیه ⟹ رد می‌کند', () => {
    expect(preflightBlocksClose([depreciationWarning], [])).toBe(true)
  })

  it('فقط warning + همان کد تایید شده ⟹ اجازه می‌دهد', () => {
    expect(preflightBlocksClose([depreciationWarning], ['DEPRECIATION_MONTHS_MISSING'])).toBe(false)
  })

  it('blocker + تاییدیه (حتی روی کد خودِ blocker) ⟹ همچنان رد می‌کند', () => {
    expect(preflightBlocksClose([draftInvoiceBlocker], ['DRAFT_PURCHASE_INVOICE'])).toBe(true)
  })

  it('blocker + warning، فقط warning تایید شده ⟹ رد می‌کند (blocker هیچ‌وقت با تاییدیه عبور نمی‌کند)', () => {
    expect(
      preflightBlocksClose([draftInvoiceBlocker, depreciationWarning], ['DEPRECIATION_MONTHS_MISSING']),
    ).toBe(true)
  })

  it('تاییدیهٔ کهنه برای کدی که دیگر یافته نیست ⟹ بی‌ضرر، رد نمی‌کند (کارت: «stale ack … is harmless»)', () => {
    expect(preflightBlocksClose([], ['DEPRECIATION_MONTHS_MISSING'])).toBe(false)
  })

  it('warning تایید شده + یک تاییدیهٔ کهنهٔ اضافه ⟹ باز هم اجازه می‌دهد', () => {
    expect(
      preflightBlocksClose([depreciationWarning], ['DEPRECIATION_MONTHS_MISSING', 'PRODUCT_COST_LEAK']),
    ).toBe(false)
  })

  // فاز ۱۹ کارت ۱۴ (پ۸ الف، ق۹ پک): OPEN_INVENTORY_DISCREPANCY یک `blocker` است —
  // عمداً هیچ‌جا به acknowledgedWarnings اضافه نمی‌شود (ق۹)، و این تست همان را روی
  // preflightBlocksClose خودش، بدون وابستگی به collectPeriodInputs، تثبیت می‌کند:
  // تاییدیه روی خودِ کد هم رد می‌کند، چون preflightBlocksClose هر blocker را بدون
  // توجه به مجموعهٔ تاییدیه رد می‌کند.
  it('OPEN_INVENTORY_DISCREPANCY (blocker) + تاییدیهٔ همان کد ⟹ همچنان رد می‌کند (ق۹: ack بی‌اثر روی blocker)', () => {
    const openDiscrepancyBlocker: PreflightFinding = {
      code: 'OPEN_INVENTORY_DISCREPANCY',
      severity: 'blocker',
      message: '۱ مغایرت انبار باز برای کالای «ماست» ثبت شده — پیش از بستن دوره باید در «دفتر مغایرت» بررسی و رفع شود',
    }
    expect(preflightBlocksClose([openDiscrepancyBlocker], [])).toBe(true)
    expect(preflightBlocksClose([openDiscrepancyBlocker], ['OPEN_INVENTORY_DISCREPANCY'])).toBe(true)
  })
})

// فاز ۲۱ کارت ۳۲ (ق۱۲ بند ۲الف) — approveDepreciation خالص، بدون DB/تراکنش.
describe('assertDepreciationApprovable', () => {
  it('approveDepreciation=undefined (بدون تیک) ⟹ هیچ‌وقت پرتاب نمی‌کند، حتی روی PARTIAL', () => {
    expect(() => assertDepreciationApprovable('PARTIAL', undefined)).not.toThrow()
  })

  it('approveDepreciation=false ⟹ هیچ‌وقت پرتاب نمی‌کند، حتی روی NO_ASSET_REGISTER', () => {
    expect(() => assertDepreciationApprovable('NO_ASSET_REGISTER', false)).not.toThrow()
  })

  it('approveDepreciation=true + COVERED ⟹ عبور می‌کند', () => {
    expect(() => assertDepreciationApprovable('COVERED', true)).not.toThrow()
  })

  it('approveDepreciation=true + PARTIAL ⟹ رد می‌کند (دوره بسته نمی‌شود)', () => {
    expect(() => assertDepreciationApprovable('PARTIAL', true)).toThrow(DepreciationApprovalNotCoveredError)
  })

  it('approveDepreciation=true + NO_ASSET_REGISTER ⟹ رد می‌کند', () => {
    expect(() => assertDepreciationApprovable('NO_ASSET_REGISTER', true)).toThrow(DepreciationApprovalNotCoveredError)
  })

  it('خطای پرتاب‌شده پوشش رد‌شده را حمل می‌کند — پیام ۴۲۲ روت می‌تواند از آن استفاده کند', () => {
    try {
      assertDepreciationApprovable('PARTIAL', true)
      throw new Error('باید پرتاب می‌شد')
    } catch (err) {
      expect(err).toBeInstanceOf(DepreciationApprovalNotCoveredError)
      expect((err as DepreciationApprovalNotCoveredError).coverage).toBe('PARTIAL')
    }
  })
})

// فاز ۱۹ کارت ۱۴ (پ۸ الف، ق۹ پک) — خودِ یافتهٔ OPEN_INVENTORY_DISCREPANCY، از
// runPeriodPreflight روی یک سازمان/کالای واقعی. بدون mock روی Prisma، همان الگوی
// lib/inventory/open-discrepancy.test.ts؛ هر `it` مغایرت‌های خودش را بعد پاک می‌کند
// تا بازهٔ یکسانِ range بین تست‌ها تداخل نکند.
const DATABASE_URL = process.env.BAZAAR_DATABASE_URL ?? 'postgresql://atlas:atlas@localhost:5432/bazaar_db'
const db = applyMoneyExtension(new PrismaClient({ adapter: new PrismaPg({ connectionString: DATABASE_URL }) }))

describe('runPeriodPreflight — OPEN_INVENTORY_DISCREPANCY (فاز ۱۹ کارت ۱۴)', () => {
  // فصل ثابت، بی‌ربط به تاریخ امروز — فقط یک بازهٔ معتبر برای آزمایش مرز createdAt.
  const range = jalaliQuarterRange(1405, 2)
  let organizationId: string
  let productId: string
  let userId: string

  beforeAll(async () => {
    const org = await db.organization.create({
      data: { name: 'سازمان تست کارت ۱۴', slug: `phase19-card14-${Date.now()}` },
    })
    organizationId = org.id

    const category = await db.category.create({
      data: {
        ...(await computeCategoryPath(db, null)),
        organizationId,
        name: 'دستهٔ تست کارت ۱۴',
        slug: `phase19-card14-cat-${Date.now()}`,
        skuPrefix: 'P14',
        numericCode: 997,
      },
    })

    const supplier = await db.supplier.create({ data: { organizationId, name: 'تأمین‌کنندهٔ تست کارت ۱۴' } })

    const user = await db.user.create({
      data: {
        organizationId,
        email: `phase19-card14-${Date.now()}@test.local`,
        password: 'x',
        name: 'کاربر تست کارت ۱۴',
        role: 'ADMIN',
      },
    })
    userId = user.id

    const product = await db.product.create({
      data: {
        organizationId,
        name: 'ماست تست کارت ۱۴',
        nameNormalized: 'ماست تست کارت ۱۴',
        sku: `P14-${Date.now()}`,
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

  async function findings() {
    return db.$transaction((tx) => runPeriodPreflight(tx, organizationId, range, { featureCapital: false }))
  }

  async function openDiscrepancyFinding() {
    return (await findings()).find((f) => f.code === 'OPEN_INVENTORY_DISCREPANCY')
  }

  it('یک مغایرت باز با createdAt داخل دوره ⟹ یافتهٔ blocker هست', async () => {
    await db.inventoryDiscrepancy.create({
      data: {
        organizationId,
        productId,
        source: 'STOCK_COUNT',
        qty: 3,
        status: 'OPEN',
        createdById: userId,
        createdAt: range.startDate,
      },
    })

    const finding = await openDiscrepancyFinding()
    expect(finding).toBeDefined()
    expect(finding?.severity).toBe('blocker')

    await db.inventoryDiscrepancy.deleteMany({ where: { organizationId } })
  })

  it('همان مغایرت resolved ⟹ یافته غایب است', async () => {
    await db.inventoryDiscrepancy.create({
      data: {
        organizationId,
        productId,
        source: 'STOCK_COUNT',
        qty: 3,
        status: 'RESOLVED',
        createdById: userId,
        createdAt: range.startDate,
        // CHECK «InventoryDiscrepancy_resolved_fields_check» (migration ۲۰۲۶۱۰۲۴):
        // یک ردیف RESOLVED بدون این سه ستون در دیتابیس اصلاً نوشته نمی‌شود.
        resolutionKind: 'WASTAGE',
        resolvedAt: range.startDate,
        resolvedById: userId,
      },
    })

    expect(await openDiscrepancyFinding()).toBeUndefined()

    await db.inventoryDiscrepancy.deleteMany({ where: { organizationId } })
  })

  it('مغایرتی که بعد از endDate کشف شده ⟹ غایب — <= endDate، نه «داخل دوره» (ق۳/کارت)', async () => {
    const afterEnd = new Date(range.endDate.getTime() + 24 * 60 * 60 * 1000)
    await db.inventoryDiscrepancy.create({
      data: {
        organizationId,
        productId,
        source: 'STOCK_COUNT',
        qty: 3,
        status: 'OPEN',
        createdById: userId,
        createdAt: afterEnd,
      },
    })

    expect(await openDiscrepancyFinding()).toBeUndefined()

    await db.inventoryDiscrepancy.deleteMany({ where: { organizationId } })
  })

  it('پیام نام کالا را می‌آورد، نه فقط یک شمارش', async () => {
    await db.inventoryDiscrepancy.create({
      data: {
        organizationId,
        productId,
        source: 'STOCK_COUNT',
        qty: 3,
        status: 'OPEN',
        createdById: userId,
        createdAt: range.startDate,
      },
    })

    const finding = await openDiscrepancyFinding()
    expect(finding?.message).toContain('ماست تست کارت ۱۴')

    await db.inventoryDiscrepancy.deleteMany({ where: { organizationId } })
  })
})

// فاز ۱۹ کارت 22g — تست واقعی: `wastageExpense` روی دورهٔ بستهٔ یک سازمان ایزوله.
// الگو: describe بالایی (کارت ۱۴)؛ db2 جدا، چون afterAll کارت ۱۴ همان db مشترک را
// disconnect می‌کند و Prisma 7 + adapter-pg پس از pool.end() اتصال جدید نمی‌زند.
describe('closePeriod — frozen wastageExpense (فاز ۱۹ کارت 22g)', () => {
  const DATABASE_URL2 = process.env.BAZAAR_DATABASE_URL ?? 'postgresql://atlas:atlas@localhost:5432/bazaar_db'
  const db2 = applyMoneyExtension(new PrismaClient({ adapter: new PrismaPg({ connectionString: DATABASE_URL2 }) }))
  // فصل ثابت گذشته — همان انتخاب کارت ۱۴ تا timing حساسیتی نداشته باشد.
  const range = jalaliQuarterRange(1405, 2)
  let organizationId: string
  let userId: string
  let periodId: string

  beforeAll(async () => {
    const org = await db2.organization.create({
      data: { name: 'سازمان تست کارت 22g', slug: `phase19-card22g-${Date.now()}` },
    })
    organizationId = org.id

    const user = await db2.user.create({
      data: {
        organizationId,
        email: `phase19-card22g-${Date.now()}@test.local`,
        password: 'x',
        name: 'کاربر تست کارت 22g',
        role: 'ADMIN',
      },
    })
    userId = user.id

    // preflight blocker 1: OPENING_SEED_MISSING (دورهٔ اول سازمان — هیچ دورهٔ قبلی)
    await db2.inventoryValuationSnapshot.create({
      data: { organizationId, asOf: range.startDate, basis: 'OPENING_SEED', totalValue: 0, createdById: userId },
    })
    // preflight blocker 2: PERIOD_END_SNAPSHOT_MISSING
    await db2.inventoryValuationSnapshot.create({
      data: { organizationId, asOf: range.endDate, basis: 'PERIOD_END', totalValue: 0, createdById: userId },
    })

    const period = await db2.accountingPeriod.create({
      data: {
        organizationId,
        jalaliYear: 1405,
        quarter: 2,
        startDate: range.startDate,
        endDate: range.endDate,
        status: 'OPEN',
      },
    })
    periodId = period.id
  })

  afterAll(async () => {
    // ترتیب FK: سند هزینه → دستهٔ هزینه → اسنپ‌شات → دوره → کاربر → سازمان
    await db2.expenseDoc.deleteMany({ where: { organizationId } })
    await db2.expenseCategory.deleteMany({ where: { organizationId } })
    await db2.inventoryValuationSnapshot.deleteMany({ where: { organizationId } })
    await db2.accountingPeriod.deleteMany({ where: { organizationId } })
    await db2.user.deleteMany({ where: { organizationId } })
    await db2.organization.delete({ where: { id: organizationId } })
    await db2.$disconnect()
  })

  it('wastageExpense فریز می‌شود، periodExpenses همان مبلغ را یک‌بار دارد، netProfit برابر −wastageAmount است', async () => {
    const wastageAmount = 55_000

    // دستهٔ سیستمی ضایعات + سند هزینه داخل بازهٔ دوره
    await db2.$transaction(async (tx) => {
      const cat = await ensureWastageExpenseCategory(tx, organizationId)
      await tx.expenseDoc.create({
        data: {
          organizationId,
          expenseCategoryId: cat.id,
          title: 'ضایعات انبار — تست کارت 22g',
          amount: wastageAmount,
          occurredAt: range.startDate,
          createdById: userId,
        },
      })
    })

    const result = await closePeriod(db2, { periodId, organizationId, actorId: userId })
    const p = result.period

    // 🔴 اگر `wastageExpense: inputs.wastageExpense` از close-period.ts حذف شود،
    // این assertion صفر می‌بیند نه wastageAmount و شکست می‌خورد.
    expect(p.wastageExpense).toBe(wastageAmount)

    // periodExpenses = همان مبلغ (یک سند PERIOD_COST) — نه دوبار (ق۱ PACK.md:
    // wastageExpense تفکیک نمایشی periodExpenses است، کسر اضافه نیست).
    expect(p.periodExpenses).toBe(wastageAmount)

    // netProfit = grossProfit − periodExpenses = 0 − wastageAmount (بدون درآمد/موجودی)
    expect(p.netProfit).toBe(-wastageAmount)
  })
})
