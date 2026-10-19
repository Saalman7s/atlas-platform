// فاز ۱۷ گام ۵ — کارت ۲۰: اصلاح یک‌بارهٔ بهای صفر روی اقلام فروش/مرجوعی گذشته.
//
// باگ: پیش از کارت ۱۸، مسیر صندوق (POS) `InvoiceItem.purchaseUnitCost` را از
// `Product.purchasePrice ?? 0` می‌نوشت — نه از دفتر `StockMove`. کالای فقط-تولیدی
// هیچ‌وقت purchasePrice ندارد، پس هر فروش چنین کالایی با بهای ۰ ثبت می‌شد. مرجوعی آن
// فروش هم همان ۰ را روی `SalesReturnItem.purchaseUnitCost` و `StockMove.unitCost` خودش
// کپی می‌کرد (app/api/returns/route.ts:۱۳۱،۲۲۴). چون `valueStockAt` (lib/inventory/
// valuation.ts) بهای هر کالا را از «آخرین حرکت ورودی باقیمت» می‌سازد، اگر آن مرجوعی
// صفر آخرین حرکت ورودی باشد، کل موجودی آن کالا امروز هم با بهای ۰ ارزش‌گذاری می‌شود.
//
// 🔴 این اسکریپت روی **هیچ سرور production اجرا نمی‌شود از این ایستگاه** — نگهبان
// خروجی per-uid این ایستگاه فقط localhost/LAN مجاز را باز می‌گذارد. اینجا فقط ساخته و
// روی یک دیتابیس scratch تست می‌شود؛ اجرای واقعی روی production کار سعید/PMO است، از
// روی BACKFILL_SALE_ITEM_COST.md.
//
// ─── منبع بها: valueStockAt، دوباره‌نویسی نشده ──────────────────────────────────────
// «ابزار محاسبهٔ بها از قبل هست» (ق۶ پک: یک تابع محاسبه می‌کند) — این فایل bazaar/lib
// را import می‌کند، نه یک الگوریتم موازی. فقط یک قاعدهٔ کسب‌وکار روی خروجی آن اضافه
// می‌شود که خودِ valueStockAt نمی‌داند: بهای یافت‌شده باید **> ۰** باشد، وگرنه کالا
// «هنوز ناشناخته‌البها»ست (۰ خودش هم می‌تواند یک بهای واقعی دفتر باشد، نه فقط «نیست» —
// valueStockAt این دو را عمداً با null/غیر-null از هم جدا می‌کند، اینجا فقط لایهٔ بالاتر
// صفرِ واقعی را هم رد صلاحیت می‌کند، چون دقیقاً همین صفر باگ ماست).
//
// 🔴 لحظهٔ فروش: طبق جدول ق۳ (lib/periods/collect-period-inputs.ts)، فروش/مرجوعی هرکدام
// روی confirmedAt خودش سنجیده می‌شوند — این‌جا هم دقیقاً همان: برای هر InvoiceItem،
// `Invoice.confirmedAt`؛ برای cascade هر SalesReturnItem، `SalesReturn.confirmedAt`
// خودش (نه confirmedAt فاکتور والد) — دو عدد معمولاً نزدیک‌اند ولی یکی نیستند و دفتر
// StockMove بین آن‌ها حرکت دیگری نداشته لزوماً.
//
// ─── ق۷/ق۱۴ — دوره‌های بسته و اسنپ‌شات‌های منجمد دست نمی‌خورند ──────────────────────
// این یک نوشتن تاریخ‌گذاری‌شده به عقب است، دقیقاً همان دسته‌ای که ق۷ پک برایش ۴۰۹ تعریف
// کرده. چون این اسکریپت پشت هیچ API نیست، همان قاعده را خودش اجرا می‌کند: اگر سند
// اثرگذار (فاکتور یا مرجوعی) داخل یک AccountingPeriod با status=CLOSED بیفتد، یا پیش از
// (یا مساوی) asOf یک InventoryValuationSnapshot موجود آن سازمان باشد، `--apply` کل
// تراکنش را رد می‌کند — نه فقط همان ردیف را. گارد نهایی همان `assertPeriodOpen` (lib/
// periods/closed-period-guard.ts) است، همان تابعی که مسیرهای زندهٔ ق۷ صدا می‌زنند؛ اینجا
// هم دقیقاً داخل همان $transaction و پیش از هر نوشتن صدا زده می‌شود تا یک بستنِ دوره
// که دقیقاً همین لحظه شروع شده هرگز بین پیش‌بررسی و commit جا خوش نکند.
import { PrismaPg } from '@prisma/adapter-pg'
import { PrismaClient, Prisma } from '@prisma/bazaar-client'
import {
  valueStockAt,
  type ValuationMove,
} from '../../../../../../apps/bazaar/lib/inventory/valuation'
import {
  assertPeriodOpen,
  ClosedPeriodError,
} from '../../../../../../apps/bazaar/lib/periods/closed-period-guard'

type Tx = Prisma.TransactionClient

// ═══════════════════════════════════════════════════════════════════════════════
// ۰ — نگهبان دیتابیس. برخلاف phase17-verify-fixture.ts، این اسکریپت روی یک نام ثابت
//     قفل نمی‌شود — همین فایل هم روی scratch اینجا تست می‌شود هم (بعداً) روی production.
//     سپر واقعی همان چیزی است که سندش را این‌جا هم تکرار می‌کنیم: نام دیتابیسی که
//     دارد نوشته می‌شود همیشه، بلندبالا، چاپ می‌شود — پیش از هر کوئری — تا هیچ عملگر
//     غافلگیر نشود که به کدام دیتابیس وصل است.
// ═══════════════════════════════════════════════════════════════════════════════
function assertDatabaseUrl(): string {
  const url = process.env.BAZAAR_DATABASE_URL
  if (!url) {
    console.error('🔴 BAZAAR_DATABASE_URL تنظیم نشده — این اسکریپت بدون آن اصلاً اجرا نمی‌شود.')
    process.exit(1)
  }
  try {
    new URL(url)
  } catch {
    console.error(`🔴 BAZAAR_DATABASE_URL نامعتبر است: ${url}`)
    process.exit(1)
  }
  return url
}

function databaseNameOf(url: string): string {
  try {
    return new URL(url).pathname.replace(/^\//, '')
  } catch {
    return '؟'
  }
}

const DATABASE_URL = assertDatabaseUrl()
const DB_NAME = databaseNameOf(DATABASE_URL)
const adapter = new PrismaPg({ connectionString: DATABASE_URL })
const db = new PrismaClient({ adapter })

// ═══════════════════════════════════════════════════════════════════════════════
// ۱ — آرگومان‌های خط فرمان
// ═══════════════════════════════════════════════════════════════════════════════
interface CliArgs {
  apply: boolean
  expectItems: number | null
  expectReturns: number | null
}

function parseArgs(argv: string[]): CliArgs {
  const apply = argv.includes('--apply')
  const getNum = (flag: string): number | null => {
    const idx = argv.indexOf(flag)
    if (idx === -1) return null
    const raw = argv[idx + 1]
    const n = raw === undefined ? NaN : Number(raw)
    if (!Number.isInteger(n) || n < 0) {
      console.error(`🔴 ${flag} باید یک عدد صحیح نامنفی باشد، نه «${raw}».`)
      process.exit(1)
    }
    return n
  }
  return { apply, expectItems: getNum('--expect-items'), expectReturns: getNum('--expect-returns') }
}

// ═══════════════════════════════════════════════════════════════════════════════
// ۲ — ردیف‌های هدف: InvoiceItem.purchaseUnitCost = 0 روی فاکتور CONFIRMED
// ═══════════════════════════════════════════════════════════════════════════════
interface InvoiceItemRow {
  id: string
  invoiceId: string
  invoiceNumber: string
  organizationId: string
  productId: string
  productName: string
  confirmedAt: Date
}

interface FixableItem extends InvoiceItemRow {
  newCost: number
}

interface UncostedItem extends InvoiceItemRow {
  reason: 'NO_INBOUND_MOVE' | 'INBOUND_MOVE_IS_ZERO'
}

interface FixableReturnItem {
  id: string
  salesReturnId: string
  salesReturnNumber: string
  organizationId: string
  invoiceItemId: string
  productId: string
  qty: number
  confirmedAt: Date
  newCost: number
}

async function loadCandidateInvoiceItems(): Promise<InvoiceItemRow[]> {
  const rows = await db.invoiceItem.findMany({
    where: { purchaseUnitCost: 0, invoice: { status: 'CONFIRMED', confirmedAt: { not: null } } },
    select: {
      id: true,
      invoiceId: true,
      productId: true,
      productName: true,
      invoice: { select: { number: true, organizationId: true, confirmedAt: true } },
    },
  })
  return rows.map((r) => ({
    id: r.id,
    invoiceId: r.invoiceId,
    invoiceNumber: r.invoice.number,
    organizationId: r.invoice.organizationId,
    productId: r.productId,
    productName: r.productName,
    confirmedAt: r.invoice.confirmedAt as Date,
  }))
}

/** دفتر کامل StockMove یک سازمان — یک‌بار خوانده می‌شود، بین همهٔ ردیف‌های آن سازمان مشترک است. */
async function loadOrgLedger(organizationId: string): Promise<ValuationMove[]> {
  const moves = await db.stockMove.findMany({
    where: { organizationId },
    select: { productId: true, qty: true, unitCost: true, createdAt: true },
  })
  return moves
}

/**
 * بهای صحیح یک کالا در یک لحظه — valueStockAt (کارت ۰۴) صدا زده می‌شود، دوباره‌نویسی
 * نمی‌شود؛ فقط قاعدهٔ «> ۰» روی خروجی آن اضافه می‌شود (بالای فایل توضیح داده شده).
 * نتیجه به‌ازای (ledger، asOf) کش می‌شود چون چند InvoiceItem/SalesReturnItem معمولاً
 * همان لحظه (confirmedAt یک فاکتور/مرجوعی) را به اشتراک می‌گذارند.
 */
const valuationCache = new Map<string, ReturnType<typeof valueStockAt>>()
function resolveCostBasis(ledger: ValuationMove[], orgId: string, productId: string, at: Date): number | null {
  const key = `${orgId}|${at.getTime()}`
  let valuation = valuationCache.get(key)
  if (!valuation) {
    valuation = valueStockAt(ledger, at)
    valuationCache.set(key, valuation)
  }
  const line = valuation.lines.find((l) => l.productId === productId)
  if (!line || line.unitCost === null || line.unitCost <= 0) return null
  return line.unitCost
}

interface Classified {
  fixable: FixableItem[]
  uncosted: UncostedItem[]
}

async function classifyInvoiceItems(candidates: InvoiceItemRow[]): Promise<Classified> {
  const ledgerByOrg = new Map<string, ValuationMove[]>()
  const fixable: FixableItem[] = []
  const uncosted: UncostedItem[] = []

  for (const item of candidates) {
    let ledger = ledgerByOrg.get(item.organizationId)
    if (!ledger) {
      ledger = await loadOrgLedger(item.organizationId)
      ledgerByOrg.set(item.organizationId, ledger)
    }
    const cost = resolveCostBasis(ledger, item.organizationId, item.productId, item.confirmedAt)
    if (cost === null) {
      // تمیز بین «هیچ حرکت ورودی باقیمتی نیست» و «آخرین حرکت ورودی خودش ۰ است» — فقط
      // برای خوانایی گزارش؛ هیچ‌کدام دست نمی‌خورد.
      const vRaw = valueStockAt(ledger, item.confirmedAt)
      const line = vRaw.lines.find((l) => l.productId === item.productId)
      const reason: UncostedItem['reason'] = line && line.unitCost === 0 ? 'INBOUND_MOVE_IS_ZERO' : 'NO_INBOUND_MOVE'
      uncosted.push({ ...item, reason })
    } else {
      fixable.push({ ...item, newCost: cost })
    }
  }
  return { fixable, uncosted }
}

// ═══════════════════════════════════════════════════════════════════════════════
// ۳ — cascade: SalesReturnItem هایی که از یک InvoiceItem اصلاح‌شده برگشته‌اند
// ═══════════════════════════════════════════════════════════════════════════════
interface AmbiguousReturnGroup {
  salesReturnId: string
  salesReturnNumber: string
  productId: string
  reason: string
}

async function loadCascadeReturnItems(
  fixable: FixableItem[],
): Promise<{ returns: FixableReturnItem[]; ambiguous: AmbiguousReturnGroup[] }> {
  if (fixable.length === 0) return { returns: [], ambiguous: [] }
  const costByInvoiceItemId = new Map(fixable.map((f) => [f.id, f.newCost]))

  const rows = await db.salesReturnItem.findMany({
    where: { invoiceItemId: { in: fixable.map((f) => f.id) }, purchaseUnitCost: 0 },
    select: {
      id: true,
      salesReturnId: true,
      invoiceItemId: true,
      productId: true,
      qty: true,
      salesReturn: { select: { number: true, status: true, confirmedAt: true, organizationId: true } },
    },
  })

  const returns: FixableReturnItem[] = []
  const skipped: AmbiguousReturnGroup[] = []
  for (const r of rows) {
    if (r.salesReturn.status !== 'CONFIRMED' || !r.salesReturn.confirmedAt) {
      skipped.push({
        salesReturnId: r.salesReturnId,
        salesReturnNumber: r.salesReturn.number,
        productId: r.productId,
        reason: `مرجوعی ${r.salesReturn.number} تأییدشده نیست یا confirmedAt ندارد — دست‌نخورده ماند`,
      })
      continue
    }
    const newCost = costByInvoiceItemId.get(r.invoiceItemId)
    if (newCost === undefined) continue // نباید برسد، فقط برای تایپ
    returns.push({
      id: r.id,
      salesReturnId: r.salesReturnId,
      salesReturnNumber: r.salesReturn.number,
      organizationId: r.salesReturn.organizationId,
      invoiceItemId: r.invoiceItemId,
      productId: r.productId,
      qty: r.qty,
      confirmedAt: r.salesReturn.confirmedAt,
      newCost,
    })
  }

  // گارد ایمنی اضافه (بیشتر از خواستهٔ کارت): StockMove هیچ ارجاع مستقیمی به
  // SalesReturnItem ندارد، فقط (salesReturnId, productId). اگر یک مرجوعی دو ردیف برای
  // همان کالا داشته باشد که باید به دو بهای *متفاوت* اصلاح شوند، نگاشت ۱-به-۱ از روی
  // محتوا ممکن نیست — آن گروه رد می‌شود و فهرست می‌شود، نه حدس‌زده.
  const groups = new Map<string, FixableReturnItem[]>()
  for (const r of returns) {
    const key = `${r.salesReturnId}|${r.productId}`
    const list = groups.get(key)
    if (list) list.push(r)
    else groups.set(key, [r])
  }
  const safeReturns: FixableReturnItem[] = []
  for (const [, group] of groups) {
    const distinctCosts = new Set(group.map((g) => g.newCost))
    if (distinctCosts.size > 1) {
      skipped.push({
        salesReturnId: group[0]!.salesReturnId,
        salesReturnNumber: group[0]!.salesReturnNumber,
        productId: group[0]!.productId,
        reason:
          `${group.length} ردیف مرجوعی همین کالا در همین مرجوعی به بهای متفاوت اصلاح می‌شوند — ` +
          'نگاشت ۱-به-۱ با StockMove ممکن نیست؛ دستی بررسی شود',
      })
      continue
    }
    safeReturns.push(...group)
  }

  return { returns: safeReturns, ambiguous: skipped }
}

// ═══════════════════════════════════════════════════════════════════════════════
// ۴ — ق۷/ق۱۴: دوره‌های بسته و اسنپ‌شات‌های منجمد
// ═══════════════════════════════════════════════════════════════════════════════
interface AffectedDoc {
  kind: 'invoice' | 'return'
  docNumber: string
  organizationId: string
  at: Date
}

interface BlockedFinding {
  doc: AffectedDoc
  reason: string
}

function collectAffectedDocs(fixable: FixableItem[], returns: FixableReturnItem[]): AffectedDoc[] {
  const docs: AffectedDoc[] = []
  for (const f of fixable) {
    docs.push({ kind: 'invoice', docNumber: f.invoiceNumber, organizationId: f.organizationId, at: f.confirmedAt })
  }
  for (const r of returns) {
    docs.push({ kind: 'return', docNumber: r.salesReturnNumber, organizationId: r.organizationId, at: r.confirmedAt })
  }
  return docs
}

async function findBlockedDocs(docs: AffectedDoc[]): Promise<BlockedFinding[]> {
  const findings: BlockedFinding[] = []
  for (const doc of docs) {
    const closed = await db.accountingPeriod.findFirst({
      where: { organizationId: doc.organizationId, status: 'CLOSED', startDate: { lte: doc.at }, endDate: { gte: doc.at } },
      select: { jalaliYear: true, quarter: true },
    })
    if (closed) {
      findings.push({
        doc,
        reason: `داخل دورهٔ بسته ${closed.jalaliYear} فصل ${closed.quarter} می‌افتد (ق۷/ق۱۴)`,
      })
      continue
    }
    const snapshot = await db.inventoryValuationSnapshot.findFirst({
      where: { organizationId: doc.organizationId, asOf: { gte: doc.at } },
      select: { asOf: true, basis: true },
      orderBy: { asOf: 'asc' },
    })
    if (snapshot) {
      findings.push({
        doc,
        reason: `پیش از اسنپ‌شات ${snapshot.basis} به‌تاریخ ${snapshot.asOf.toISOString()} است — آن اسنپ‌شات منجمد تغییر نمی‌کند`,
      })
    }
  }
  return findings
}

// ═══════════════════════════════════════════════════════════════════════════════
// ۵ — نوشتن (--apply): یک تراکنش، همه یا هیچ
// ═══════════════════════════════════════════════════════════════════════════════
async function applyFixes(fixable: FixableItem[], returns: FixableReturnItem[]): Promise<void> {
  await db.$transaction(async (tx: Tx) => {
    // گارد نهایی ق۷/ق۱۴ — داخل همین تراکنش، پیش از هر UPDATE، با قفل xact واقعی
    // (lib/periods/closed-period-guard.ts) تا یک بستنِ دوره که همین لحظه شروع شده
    // هرگز بین پیش‌بررسی بالا و این‌جا جا خوش نکند.
    const seen = new Set<string>()
    for (const doc of collectAffectedDocs(fixable, returns)) {
      const key = `${doc.organizationId}|${doc.at.getTime()}`
      if (seen.has(key)) continue
      seen.add(key)
      await assertPeriodOpen(tx, doc.organizationId, doc.at)
    }

    for (const item of fixable) {
      await tx.invoiceItem.update({ where: { id: item.id }, data: { purchaseUnitCost: item.newCost } })
    }
    for (const ret of returns) {
      await tx.salesReturnItem.update({ where: { id: ret.id }, data: { purchaseUnitCost: ret.newCost } })
      await tx.stockMove.updateMany({
        where: {
          organizationId: ret.organizationId,
          productId: ret.productId,
          salesReturnId: ret.salesReturnId,
          type: 'RETURN',
          unitCost: 0,
        },
        data: { unitCost: ret.newCost },
      })
    }
  })
}

// ═══════════════════════════════════════════════════════════════════════════════
// ۶ — گزارش «مرجوعی صفر» — کالاهایی که امروز با بهای ۰ ارزش‌گذاری می‌شوند چون آخرین
//     حرکت ورودی‌شان یک مرجوعی بی‌بهاست
// ═══════════════════════════════════════════════════════════════════════════════
interface ZeroedValuationRow {
  organizationId: string
  productId: string
  productName: string
  qtyOnHand: number
  zeroReturnCount: number
  correctedUnitCost: number | null
  correctedValue: number | null
}

async function buildReturnsStudy(
  organizationIds: string[],
  fixable: FixableItem[],
  returns: FixableReturnItem[],
): Promise<ZeroedValuationRow[]> {
  const now = new Date()
  const rows: ZeroedValuationRow[] = []

  // بهای تصحیح‌شدهٔ هر (سازمان, کالا) — از همان محاسبه‌ای که بخش ۲/۳ برای اصلاح واقعی
  // انجام داده‌اند، نه دوباره از resolveCostBasis(…, now). دلیل: پس از اصلاح، همین حرکت
  // مرجوعیِ بی‌بها خودش بهای جدید را حمل می‌کند و همچنان «آخرین حرکت ورودی» می‌ماند —
  // اگر این‌جا resolveCostBasis با asOf=now دوباره صدا زده شود، قبل از نوشتن هنوز همان
  // حرکت صفر پیدا می‌شود (قاعدهٔ «> ۰» آن را رد می‌کند) و جواب غلط «ناشناخته» می‌دهد.
  // منبع درست «چه بهایی اصلاح می‌شود» همان خروجی بخش ۲/۳ است، دوباره محاسبه نمی‌شود.
  const correctedByProduct = new Map<string, { confirmedAt: Date; newCost: number }>()
  const consider = (organizationId: string, productId: string, confirmedAt: Date, newCost: number) => {
    const key = `${organizationId}|${productId}`
    const prev = correctedByProduct.get(key)
    if (!prev || confirmedAt.getTime() >= prev.confirmedAt.getTime()) {
      correctedByProduct.set(key, { confirmedAt, newCost })
    }
  }
  for (const f of fixable) consider(f.organizationId, f.productId, f.confirmedAt, f.newCost)
  for (const r of returns) consider(r.organizationId, r.productId, r.confirmedAt, r.newCost)

  for (const organizationId of organizationIds) {
    const fullMoves = await db.stockMove.findMany({
      where: { organizationId },
      select: { productId: true, qty: true, unitCost: true, createdAt: true, type: true },
    })
    const valuation = valueStockAt(fullMoves, now)

    for (const line of valuation.lines) {
      if (line.qty <= 0 || line.unitCost !== 0) continue // فقط کالاهای موجود با بهای *دقیقاً* صفر

      // «آخرین حرکت ورودی باقیمت» همان قاعدهٔ valueStockAt — فقط اینجا نوعش هم لازم است
      // (valueStockAt خروجی‌اش نوع حرکت را نمی‌دهد)، پس فقط برای این گزارش دوباره
      // محاسبه می‌شود؛ تصمیم «کدام بها درست است» همچنان جای دیگری (resolveCostBasis) است.
      let latest: (typeof fullMoves)[number] | null = null
      for (const m of fullMoves) {
        if (m.productId !== line.productId) continue
        if (m.qty <= 0 || m.unitCost === null) continue
        if (m.createdAt.getTime() > now.getTime()) continue
        if (!latest || m.createdAt.getTime() >= latest.createdAt.getTime()) latest = m
      }
      if (!latest || latest.type !== 'RETURN') continue

      const zeroReturnCount = fullMoves.filter(
        (m) => m.productId === line.productId && m.type === 'RETURN' && m.unitCost === 0,
      ).length

      const product = await db.product.findUnique({ where: { id: line.productId }, select: { name: true } })
      const correctedUnitCost = correctedByProduct.get(`${organizationId}|${line.productId}`)?.newCost ?? null
      rows.push({
        organizationId,
        productId: line.productId,
        productName: product?.name ?? line.productId,
        qtyOnHand: line.qty,
        zeroReturnCount,
        correctedUnitCost,
        correctedValue: correctedUnitCost === null ? null : correctedUnitCost * line.qty,
      })
    }
  }
  return rows
}

// ═══════════════════════════════════════════════════════════════════════════════
// ۷ — چاپ
// ═══════════════════════════════════════════════════════════════════════════════
function printReport(
  fixable: FixableItem[],
  uncosted: UncostedItem[],
  returns: FixableReturnItem[],
  ambiguous: AmbiguousReturnGroup[],
  blocked: BlockedFinding[],
  study: ZeroedValuationRow[],
): void {
  console.log('\n═══════════════════ گزارش اصلاح بهای صفر اقلام فروش/مرجوعی — کارت ۲۰ ═══════════════════')
  console.log(`دیتابیس: ${DB_NAME}`)
  console.log('')
  console.log(`ردیف‌های InvoiceItem قابل‌اصلاح: ${fixable.length}`)
  for (const f of fixable) {
    console.log(`  فاکتور ${f.invoiceNumber}  کالا «${f.productName}»  ۰ → ${f.newCost.toLocaleString()}`)
  }
  console.log(`ردیف‌های SalesReturnItem قابل‌اصلاح (cascade): ${returns.length}`)
  for (const r of returns) {
    console.log(`  مرجوعی ${r.salesReturnNumber}  productId=${r.productId}  qty=${r.qty}  ۰ → ${r.newCost.toLocaleString()}`)
  }
  console.log(`ردیف‌های ناشناخته‌البها (دست‌نخورده می‌مانند): ${uncosted.length}`)
  for (const u of uncosted) {
    console.log(
      `  فاکتور ${u.invoiceNumber}  کالا «${u.productName}»  علت: ${u.reason === 'NO_INBOUND_MOVE' ? 'هیچ حرکت ورودی باقیمت' : 'آخرین حرکت ورودی خودش ۰ است'}`,
    )
  }
  if (ambiguous.length > 0) {
    console.log(`⚠️ گروه‌های مبهم مرجوعی (دست‌نخورده، نیاز به بررسی دستی): ${ambiguous.length}`)
    for (const a of ambiguous) {
      console.log(`  مرجوعی ${a.salesReturnNumber}  productId=${a.productId}: ${a.reason}`)
    }
  }
  if (blocked.length > 0) {
    console.log(`🔴 اسناد مسدودشده (داخل دورهٔ بسته یا پیش از اسنپ‌شات منجمد): ${blocked.length}`)
    for (const b of blocked) {
      console.log(`  ${b.doc.kind === 'invoice' ? 'فاکتور' : 'مرجوعی'} ${b.doc.docNumber}: ${b.reason}`)
    }
  }
  console.log('')
  console.log('مطالعهٔ ارزش‌گذاری صفرشده (کالاهایی که امروز به‌خاطر مرجوعی بی‌بها، بهایشان ۰ است):')
  if (study.length === 0) {
    console.log('  هیچ کالایی در این حالت نیست.')
  }
  for (const s of study) {
    console.log(
      `  org=${s.organizationId}  «${s.productName}»  موجودی=${s.qtyOnHand}  تعداد مرجوعی بی‌بها=${s.zeroReturnCount}  ` +
        `بهای صحیح=${s.correctedUnitCost?.toLocaleString() ?? 'ناشناخته'}  ارزش صحیح=${s.correctedValue?.toLocaleString() ?? '—'}`,
    )
  }
  const sumOldCogs = 0 // همیشه صفر — دقیقاً همین صفر بودن باگ است
  const sumNewCogs = fixable.reduce((s, f) => s + f.newCost, 0)
  console.log('')
  console.log('جمع‌ها:')
  console.log(`  ردیف‌های قابل‌اصلاح: ${fixable.length + returns.length}`)
  console.log(`  Σ COGS قدیم (همیشه ۰): ${sumOldCogs.toLocaleString()}`)
  console.log(`  Σ COGS جدید (برآورد — COGS واقعیِ دوره‌ها تا این‌جا کمتر از واقع بوده): ${sumNewCogs.toLocaleString()}`)
  const byOrg = new Map<string, number>()
  for (const f of fixable) byOrg.set(f.organizationId, (byOrg.get(f.organizationId) ?? 0) + f.newCost)
  for (const [org, sum] of byOrg) console.log(`    سازمان ${org}: ${sum.toLocaleString()}`)
  console.log('═══════════════════════════════════════════════════════════════════════════════════\n')
}

// ═══════════════════════════════════════════════════════════════════════════════
// ۸ — main
// ═══════════════════════════════════════════════════════════════════════════════
async function main() {
  const args = parseArgs(process.argv.slice(2))
  console.log(`${args.apply ? '🔴 حالت --apply' : '🔎 حالت --report (پیش‌فرض، فقط‌خواندنی)'} — دیتابیس: ${DB_NAME}`)

  const candidates = await loadCandidateInvoiceItems()
  const { fixable, uncosted } = await classifyInvoiceItems(candidates)
  const { returns, ambiguous } = await loadCascadeReturnItems(fixable)
  const affectedDocs = collectAffectedDocs(fixable, returns)
  const blocked = await findBlockedDocs(affectedDocs)

  const allOrgIds = [...new Set(candidates.map((c) => c.organizationId))]
  const study = await buildReturnsStudy(allOrgIds, fixable, returns)

  printReport(fixable, uncosted, returns, ambiguous, blocked, study)

  if (!args.apply) {
    console.log(
      `این --report بود — چیزی نوشته نشد. برای نوشتن: --apply --expect-items ${fixable.length} --expect-returns ${returns.length}`,
    )
    return
  }

  if (args.expectItems === null || args.expectReturns === null) {
    console.error('🔴 --apply بدون --expect-items/--expect-returns رد شد — اول --report را اجرا کن و همان دو عدد را پاس بده.')
    process.exit(1)
  }
  if (args.expectItems !== fixable.length || args.expectReturns !== returns.length) {
    console.error(
      `🔴 رد شد: --expect-items ${args.expectItems} / --expect-returns ${args.expectReturns} با گزارش الان ` +
        `(${fixable.length} / ${returns.length}) نمی‌خواند — چیزی بین --report و --apply عوض شده؛ دوباره --report بگیر.`,
    )
    process.exit(1)
  }
  if (ambiguous.length > 0) {
    console.error('🔴 رد شد: گروه مرجوعی مبهم بالا پیدا شد — تا بررسی دستی نمی‌شوند دست‌نخورده می‌مانند؛ --apply روی کل اجرا نمی‌شود.')
    process.exit(1)
  }
  if (blocked.length > 0) {
    console.error('🔴 رد شد: سند(های) بالا داخل دورهٔ بسته یا پیش از اسنپ‌شات منجمدند — ق۷/ق۱۴. چیزی نوشته نشد.')
    process.exit(1)
  }
  if (fixable.length === 0 && returns.length === 0) {
    console.log('✅ هیچ ردیفی برای اصلاح نیست — idempotent، چیزی نوشته نشد.')
    return
  }

  try {
    await applyFixes(fixable, returns)
  } catch (e) {
    if (e instanceof ClosedPeriodError) {
      console.error(
        `🔴 رد شد: دورهٔ ${e.jalaliYear} فصل ${e.quarter} همین الان (مسابقه با یک بستن هم‌زمان) بسته شد — ` +
          'تراکنش کامل rollback شد، چیزی نوشته نشد. --report را دوباره بگیر.',
      )
      process.exit(1)
    }
    throw e
  }
  console.log(`✅ ${fixable.length} ردیف InvoiceItem و ${returns.length} ردیف SalesReturnItem اصلاح شد.`)
}

main()
  .catch((e) => {
    console.error(e)
    process.exit(1)
  })
  .finally(async () => {
    await db.$disconnect()
  })
