// معیار پذیرش کارت ۲۴ (فاز ۲۷).
//
// — تست‌های خالص (بدون BAZAAR_DATABASE_URL): گیت نقش (۴۰۳)، اعتبارسنجی سریال،
//   خط ممیزی، و هم‌خوانی «روز تا انقضا» با `classifyBatch` کارت ۰۹ روی مرز.
// — تست‌های DB-backed (نیاز به BAZAAR_DATABASE_URL): یکسان‌ماندن
//   `InvoiceItem.batchId`، ۴۰۹ سریال تکراری، کوئری نزدیک انقضا، و `open-tracing`
//   بدون `StockMove`.
//
// بدون BAZAAR_DATABASE_URL تست‌های DB-backed skip می‌شوند — همان الگوی
// `app/api/units/units.server.test.ts`.
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { PrismaPg } from '@prisma/adapter-pg'
import { PrismaClient } from '@prisma/bazaar-client'
import { applyMoneyExtension } from '@/lib/db'
import { normalizePersianText } from '@atlas/persian-text'
import { requireAdmin, type ApiUser } from '@/lib/api-helpers'
import { classifyBatch } from '@/lib/tracking/expiry'
import { daysUntilExpiry, nearExpiryWindow } from './lib/expiry-days'
import { appendCompletionNote, validateSerial } from './lib/serial-completion'
import { completeSerial } from './lib/complete-serial.server'
import { openTracingForProduct } from '@/lib/inventory/open-tracing.server'

// ── گیت نقش (Q36=الف «تکمیل فقط توسط مدیر») ──────────────────────────────────

function asUser(role: string): ApiUser {
  return { id: 'u1', name: 'کاربر', email: 'u@x.ir', role, organizationId: 'org1' }
}

describe('requireAdmin — گیت مسیرهای /api/batches', () => {
  it('صندوق‌دار ۴۰۳ می‌گیرد', () => {
    const deny = requireAdmin(asUser('CASHIER'))
    expect(deny).not.toBeNull()
    expect(deny?.status).toBe(403)
  })

  it('ADMIN رد نمی‌شود', () => {
    expect(requireAdmin(asUser('ADMIN'))).toBeNull()
  })

  it('SUPER_ADMIN رد نمی‌شود', () => {
    expect(requireAdmin(asUser('SUPER_ADMIN'))).toBeNull()
  })
})

// ── اعتبارسنجی سریال و خط ممیزی ──────────────────────────────────────────────

describe('validateSerial', () => {
  it('فاصله‌های دو سر حذف می‌شود', () => {
    const r = validateSerial('  SN-9001\n')
    expect(r.ok).toBe(true)
    if (r.ok) expect(r.batchNo).toBe('SN-9001')
  })

  it('سریال خالی ۴۲۲ است', () => {
    const r = validateSerial('   ')
    expect(r.ok).toBe(false)
    if (!r.ok) expect(r.status).toBe(422)
  })

  it('غیررشته ۴۲۲ است', () => {
    const r = validateSerial(12345)
    expect(r.ok).toBe(false)
    if (!r.ok) expect(r.status).toBe(422)
  })

  it('حروف بزرگ/کوچک و رقم فارسی دست‌نخورده می‌مانند — سریال همان چیزی است که روی جعبه است', () => {
    const r = validateSerial('sn-۱۲۳-AB')
    expect(r.ok).toBe(true)
    if (r.ok) expect(r.batchNo).toBe('sn-۱۲۳-AB')
  })
})

describe('appendCompletionNote', () => {
  const at = new Date('2026-11-16T09:00:00Z')

  it('یادداشت قبلی حفظ می‌شود و خط تازه زیرش می‌نشیند', () => {
    const note = appendCompletionNote('سریال نامعلوم — فاکتور ۱۰۲', 'هادی عرفانیان', at)
    expect(note.startsWith('سریال نامعلوم — فاکتور ۱۰۲\n')).toBe(true)
    expect(note).toContain('تکمیل سریال توسط هادی عرفانیان در ')
  })

  it('یادداشت خالی: فقط خط ممیزی', () => {
    const note = appendCompletionNote(null, 'مدیر', at)
    expect(note.startsWith('تکمیل سریال توسط مدیر در ')).toBe(true)
  })
})

// ── «روز تا انقضا» باید با طبقه‌بندی کارت ۰۹ بخواند ──────────────────────────

describe('daysUntilExpiry هم‌خوان با classifyBatch — مرز warnDays', () => {
  const now = new Date('2026-11-16T09:00:00Z')
  const warnDays = 30
  const atDays = (d: number) => new Date(now.getTime() + d * 86_400_000)

  it('پارتی بی‌انقضا: null و وضعیت OK', () => {
    expect(daysUntilExpiry(null, now)).toBeNull()
    expect(classifyBatch({ expiresAt: null, now, warnDays })).toBe('OK')
  })

  it('روز مرزی (دقیقاً ۳۰) داخل هشدار است', () => {
    const d = atDays(30)
    expect(daysUntilExpiry(d, now)).toBe(30)
    expect(classifyBatch({ expiresAt: d, now, warnDays })).toBe('NEAR_EXPIRY')
  })

  it('روز ۳۱ بیرون هشدار است', () => {
    const d = atDays(31)
    expect(daysUntilExpiry(d, now)).toBe(31)
    expect(classifyBatch({ expiresAt: d, now, warnDays })).toBe('OK')
  })

  it('همین امروز: ۰ روز، هنوز منقضی نشده', () => {
    expect(daysUntilExpiry(now, now)).toBe(0)
    expect(classifyBatch({ expiresAt: now, now, warnDays })).toBe('NEAR_EXPIRY')
  })

  it('دیروز: ‎-۱ روز و EXPIRED', () => {
    const d = atDays(-1)
    expect(daysUntilExpiry(d, now)).toBe(-1)
    expect(classifyBatch({ expiresAt: d, now, warnDays })).toBe('EXPIRED')
  })

  it('پنجرهٔ کوئری هر روزِ داخل هشدار را در بر می‌گیرد (عمداً یک روز گشادتر)', () => {
    const w = nearExpiryWindow(now, warnDays)
    for (const d of [0, 1, 15, 30]) {
      const t = atDays(d).getTime()
      expect(t).toBeGreaterThanOrEqual(w.gte.getTime())
      expect(t).toBeLessThanOrEqual(w.lte.getTime())
    }
  })
})

// ── DB-backed ────────────────────────────────────────────────────────────────

const DATABASE_URL = process.env.BAZAAR_DATABASE_URL

describe.skipIf(!DATABASE_URL)('پارتی DB-backed کارت ۲۴', () => {
  const db = applyMoneyExtension(
    new PrismaClient({ adapter: new PrismaPg({ connectionString: DATABASE_URL ?? '' }) }),
  )

  let organizationId: string
  let userId: string
  let categoryId: string
  const tag = `c24-${Date.now()}`

  beforeAll(async () => {
    const org = await db.organization.findFirst({ select: { id: true, expiryWarnDays: true } })
    if (!org) throw new Error('سازمانی در bazaar_p27_verify نیست — fixture کارت ۰۱ را اجرا کنید')
    organizationId = org.id

    // fixture کارت ۰۱ کاربر ندارد (سازمان + درخت گروه + کالا). `createdById` روی
    // ProductBatch و Invoice اجباری است، پس یک کاربر آزمونی ساخته می‌شود — با
    // ایمیل برچسب‌دار تا با هیچ ردیف واقعی‌ای برخورد نکند و در DB بررسی قابل
    // تشخیص باشد. رمز یک رشتهٔ بی‌معنی است: این کاربر هرگز لاگین نمی‌کند.
    const user =
      (await db.user.findFirst({ where: { organizationId }, select: { id: true } })) ??
      (await db.user.create({
        data: {
          organizationId,
          email: `card24-${tag}@test.invalid`,
          name: 'مدیر آزمون کارت ۲۴',
          password: 'not-a-login-account',
          role: 'ADMIN',
        },
        select: { id: true },
      }))
    userId = user.id

    // برگ: گروهی که خودش فرزند ندارد (Q1=الف — کالا فقط روی برگ می‌نشیند)
    const cats = await db.category.findMany({
      where: { organizationId },
      select: { id: true, parentId: true },
    })
    const parentIds = new Set(cats.map((c) => c.parentId).filter(Boolean) as string[])
    const leaf = cats.find((c) => !parentIds.has(c.id))
    if (!leaf) throw new Error('گروه برگی در سازمان نیست')
    categoryId = leaf.id
  })

  afterAll(async () => {
    await db.$disconnect()
  })

  async function makeProduct(name: string, stockQty: number, tracingMode: 'NONE' | 'SERIAL' | 'BATCH') {
    return db.product.create({
      data: {
        organizationId,
        categoryId,
        name,
        nameNormalized: normalizePersianText(name),
        sku: `SKU-${name}`,
        skuSeq: 0,
        price: 10_000,
        purchasePrice: 5_000,
        stockQty,
        tracingMode,
      },
      select: { id: true, stockQty: true },
    })
  }

  // ── ۱. تکمیل سریال: InvoiceItem.batchId باید بیت‌به‌بیت یکی بماند ──────────
  it('تکمیل سریال فقط پارتی را می‌نویسد؛ InvoiceItem.batchId عیناً همان می‌ماند', async () => {
    const product = await makeProduct(`${tag}-سریالی`, 1, 'SERIAL')

    const batch = await db.productBatch.create({
      data: {
        organizationId,
        productId: product.id,
        batchNo: `UNKNOWN-${tag}-1`,
        kind: 'SERIAL',
        qty: 1,
        isUnknown: true,
        note: 'سریال نامعلوم در لحظهٔ فروش',
        createdById: userId,
      },
      select: { id: true },
    })

    const invoice = await db.invoice.create({
      data: {
        organizationId,
        number: `${tag}-INV`,
        status: 'CONFIRMED',
        subtotal: 10_000,
        discount: 0,
        total: 10_000,
        createdById: userId,
        confirmedAt: new Date(),
      },
      select: { id: true },
    })

    const line = await db.invoiceItem.create({
      data: {
        invoiceId: invoice.id,
        productId: product.id,
        productName: `${tag}-سریالی`,
        unitPrice: 10_000,
        qty: 1,
        lineTotal: 10_000,
        purchaseUnitCost: 5_000,
        batchId: batch.id,
      },
      select: { id: true, batchId: true, unitPrice: true, lineTotal: true },
    })

    const before = await db.invoiceItem.findUniqueOrThrow({
      where: { id: line.id },
      select: { batchId: true, unitPrice: true, lineTotal: true, qty: true },
    })

    const result = await completeSerial(db, {
      organizationId,
      batchId: batch.id,
      rawSerial: ` SN-${tag} `,
      userName: 'مدیر آزمون',
      now: new Date('2026-11-16T09:00:00Z'),
    })
    expect(result.ok).toBe(true)

    const after = await db.invoiceItem.findUniqueOrThrow({
      where: { id: line.id },
      select: { batchId: true, unitPrice: true, lineTotal: true, qty: true },
    })

    // 🔴 معیار کارت: هر دو مقدار چاپ شوند و یکی باشند
    console.log('InvoiceItem.batchId BEFORE =', before.batchId)
    console.log('InvoiceItem.batchId AFTER  =', after.batchId)
    expect(after.batchId).toBe(before.batchId)
    expect(after.batchId).toBe(batch.id)
    // فاکتور از هیچ جهت دیگری هم عوض نشده
    expect(String(after.unitPrice)).toBe(String(before.unitPrice))
    expect(String(after.lineTotal)).toBe(String(before.lineTotal))
    expect(after.qty).toBe(before.qty)

    const updated = await db.productBatch.findUniqueOrThrow({
      where: { id: batch.id },
      select: { batchNo: true, isUnknown: true, note: true },
    })
    expect(updated.batchNo).toBe(`SN-${tag}`)
    expect(updated.isUnknown).toBe(false)
    expect(updated.note).toContain('سریال نامعلوم در لحظهٔ فروش')
    expect(updated.note).toContain('تکمیل سریال توسط مدیر آزمون در ')

    // ── ۲. سریال تکراری ۴۰۹ ───────────────────────────────────────────────
    const second = await db.productBatch.create({
      data: {
        organizationId,
        productId: product.id,
        batchNo: `UNKNOWN-${tag}-2`,
        kind: 'SERIAL',
        qty: 1,
        isUnknown: true,
        createdById: userId,
      },
      select: { id: true },
    })
    await db.invoiceItem.create({
      data: {
        invoiceId: invoice.id,
        productId: product.id,
        productName: `${tag}-سریالی`,
        unitPrice: 10_000,
        qty: 1,
        lineTotal: 10_000,
        purchaseUnitCost: 5_000,
        batchId: second.id,
      },
    })

    const dup = await completeSerial(db, {
      organizationId,
      batchId: second.id,
      rawSerial: `SN-${tag}`,
      userName: 'مدیر آزمون',
    })
    expect(dup.ok).toBe(false)
    if (!dup.ok) {
      expect(dup.status).toBe(409)
      expect(dup.message).toContain(`SN-${tag}`)
    }

    // پارتی تکمیل‌شده دوباره تکمیل نمی‌شود
    const again = await completeSerial(db, {
      organizationId,
      batchId: batch.id,
      rawSerial: 'SN-OTHER',
      userName: 'مدیر آزمون',
    })
    expect(again.ok).toBe(false)
    if (!again.ok) expect(again.status).toBe(409)
  })

  // ── ۳. open-tracing: یک پارتی نامعلوم با qty = stockQty و هیچ StockMove ────
  it('open-tracing یک پارتی نامعلوم با qty برابر stockQty می‌سازد و هیچ StockMove نمی‌نویسد', async () => {
    const product = await makeProduct(`${tag}-پارتی‌دار`, 37, 'NONE')

    const movesBefore = await db.stockMove.count({ where: { productId: product.id } })

    const res = await db.$transaction((tx) =>
      openTracingForProduct(tx, {
        organizationId,
        productId: product.id,
        mode: 'BATCH',
        createdById: userId,
      }),
    )

    const batches = await db.productBatch.findMany({
      where: { organizationId, productId: product.id },
      select: { id: true, qty: true, isUnknown: true, expiresAt: true },
    })
    expect(batches).toHaveLength(1)
    expect(batches[0].id).toBe(res.batchId)
    expect(batches[0].qty).toBe(37)
    expect(batches[0].isUnknown).toBe(true)
    expect(batches[0].expiresAt).toBeNull()

    const stock = await db.product.findUniqueOrThrow({
      where: { id: product.id },
      select: { stockQty: true, tracingMode: true },
    })
    expect(stock.stockQty).toBe(37)
    expect(stock.tracingMode).toBe('BATCH')

    const movesAfter = await db.stockMove.count({ where: { productId: product.id } })
    expect(movesAfter).toBe(movesBefore)
    expect(movesAfter).toBe(0)
  })

  // ── ۴. فهرست نزدیک انقضا: مرز شامل، بی‌انقضا بیرون ────────────────────────
  it('نزدیک انقضا دقیقاً پارتی‌های داخل warnDays را می‌دهد؛ expiresAt = null بیرون است', async () => {
    const product = await makeProduct(`${tag}-انقضادار`, 100, 'NONE')
    const now = new Date()
    const warnDays = 30
    const atDays = (d: number) => new Date(now.getTime() + d * 86_400_000)

    const made: Record<string, string> = {}
    for (const [label, expiresAt] of [
      ['d0', atDays(0)],
      ['d29', atDays(29)],
      ['d30', atDays(30)], // مرز — باید داخل باشد
      ['d31', atDays(31)], // بیرون
      ['dm1', atDays(-1)], // منقضی — در فهرست «نزدیک انقضا» نیست
      ['null', null],
    ] as [string, Date | null][]) {
      const b = await db.productBatch.create({
        data: {
          organizationId,
          productId: product.id,
          batchNo: `${tag}-${label}`,
          kind: 'BATCH',
          qty: 5,
          expiresAt,
          createdById: userId,
        },
        select: { id: true },
      })
      made[label] = b.id
    }

    // همان کوئری مسیر `near-expiry`: پنجرهٔ گشاد از ایندکس + فیلتر دقیق کارت ۰۹
    const w = nearExpiryWindow(now, warnDays)
    const rows = await db.productBatch.findMany({
      where: { organizationId, productId: product.id, expiresAt: { not: null, ...w } },
      select: { id: true, batchNo: true, expiresAt: true },
      orderBy: [{ expiresAt: 'asc' }],
    })
    const near = rows.filter(
      (b) => classifyBatch({ expiresAt: b.expiresAt, now, warnDays }) === 'NEAR_EXPIRY',
    )
    const ids = near.map((b) => b.id)

    expect(ids).toContain(made.d0)
    expect(ids).toContain(made.d29)
    expect(ids).toContain(made.d30) // boundary day included
    expect(ids).not.toContain(made.d31)
    expect(ids).not.toContain(made.dm1)
    expect(ids).not.toContain(made.null)
    expect(ids).toHaveLength(3)

    // ── ۵. ترتیب FEFO مسیر `/api/batches` — پارتی بی‌انقضا آخر ──────────────
    // `orderBy: { expiresAt: { sort: 'asc', nulls: 'last' } }` فقط تایپ‌چک نمی‌خواهد،
    // باید واقعاً روی Postgres اجرا شود؛ همان ترتیبی که صندوق مصرف می‌کند.
    const fefo = await db.productBatch.findMany({
      where: { organizationId, productId: product.id },
      select: { batchNo: true, expiresAt: true },
      orderBy: [{ expiresAt: { sort: 'asc', nulls: 'last' } }, { createdAt: 'asc' }],
    })
    expect(fefo[0].batchNo).toBe(`${tag}-dm1`) // زودترین (منقضی) اول
    expect(fefo[fefo.length - 1].expiresAt).toBeNull() // بی‌انقضا آخر
  })
})
