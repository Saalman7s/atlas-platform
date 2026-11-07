// فاز ۱۷ گام ۵ — کارت 13f: فیکسچر قابل‌تکرار برای تست زندهٔ کارت ۱۳ روی این ایستگاه.
//
// چرا این فایل لازم شد: کارت ۱۳ روی دیتابیس dev لپ‌تاپ نوشته شده بود (سازمان آوین،
// faezeh@aaween.local، …) که روی این ایستگاه اصلاً وجود ندارد. این اسکریپت همان صحنه را
// از صفر، روی یک دیتابیس **جدا** (`bazaar_phase17_verify`)، با داده‌ای می‌سازد که دقیقاً
// همان ستون‌هایی را پر می‌کند که بستن دورهٔ مالی (کارت‌های ۰۲–۰۸) می‌خواند —
// `StockMove.unitCost`, `confirmedAt`, `ExpenseAllocation` — وگرنه هیچ ردیف محاسباتی
// کارت ۱۳ معنا ندارد.
//
// 🔴 اجرا فقط با `tsx --tsconfig <مسیر tsconfig.json اپ بازار>`، نه با `tsx` خام:
// این فایل از پکیج `@atlas/database` اجرا می‌شود ولی منطق واقعی را از `apps/bazaar/lib`
// به‌صورت مستقیم import می‌کند (پایین توضیح داده شده) — آن importها از alias `@/*` اپ
// بازار استفاده می‌کنند و بدون نگاشت paths همان tsconfig resolve نمی‌شوند. دستور کامل و
// چرایی‌اش در docs/bazaar/tasks/phase-17/VERIFY_ENV.md است.
//
// ─── چرا منطق واقعی import می‌شود، نه بازنویسی دستی ───────────────────────────────
//
// کارت 13f صریحاً خواسته «برای ساخت سند، منطق خودِ اپ را صدا بزن (lib/inventory,
// lib/capital, …)، نه insert دستی» — وگرنه StockMove/confirmedAt/سرشکن‌ها دقیقاً مثل
// چیزی که production می‌نویسد نخواهند بود. این اسکریپت دقیقاً همین را می‌کند:
// `applyStockMove`، `openCreditForInvoice`، `buildProductionInputs`،
// `recomputeProductionCost`، `recomputeLandedCost` (از راه `replaceExpenseLines`)،
// `computePurchaseItems`، `computeReturnSplit` — همه مستقیماً از apps/bazaar/lib
// صدا زده می‌شوند، نه بازنویسی.
//
// ⚠️ یک استثنای عمدی: مسیرهای **تأیید** (`.../confirm/route.ts`) خودشان هیچ تابع
// جدا ندارند — منطقشان مستقیم داخل route handler نوشته شده و همه‌جا `confirmedAt: new
// Date()` (یعنی «همین لحظه») هاردکد است. این فیکسچر باید همهٔ اسناد را در یک **فصل
// گذشته** بسازد (کارت 13f: «فصل هدف در گذشته»)، پس آن تراکنش‌ها این‌جا دستی، ولی
// **بند‌به‌بند** از روی همان route handlerها بازنویسی شده‌اند — با `confirmedAt` و
// `StockMove.createdAt` عمداً جایگزین‌شده به تاریخ دلخواه به‌جای `now()`. هر جا این اتفاق
// افتاده با 🔁 علامت زده شده و مسیر منبع ذکر شده. هیچ فرمول/مبلغی بازنویسی نشده، فقط
// زمان رویداد.
import bcrypt from 'bcryptjs'
import { PrismaPg } from '@prisma/adapter-pg'
import { PrismaClient, Role } from '@prisma/bazaar-client'
import { normalizePersianText } from '@atlas/persian-text'

// ─── منطق واقعی اپ — همه مستقیماً از apps/bazaar/lib (نه بازنویسی) ──────────────────
import { jalaliQuarterRange } from '../../../../../../apps/bazaar/lib/periods/jalali-quarter'
import { computePurchaseItems, type PurchaseItemInput } from '../../../../../../apps/bazaar/lib/purchasing/compute-items'
import { replaceExpenseLines } from '../../../../../../apps/bazaar/lib/costing/expense-lines'
import { openCreditForInvoice, type PrePayment } from '../../../../../../apps/bazaar/lib/capital/credit-moves'
import { buildProductionInputs } from '../../../../../../apps/bazaar/lib/production/build-inputs'
import { recomputeProductionCost } from '../../../../../../apps/bazaar/lib/production/recompute-production-cost'
import { computeReturnSplit } from '../../../../../../apps/bazaar/lib/returns/compute-return-split'
import { resolveCostBasis } from '../../../../../../apps/bazaar/lib/pricing/pricing-settings'
import { valueStockAt } from '../../../../../../apps/bazaar/lib/inventory/valuation'
// کارت ۱۶ — مرز خواندن مبلغ (کارت ۰۱b/۰۱c): این فیکسچر کلاینت خودش را جدا از
// سینگلتون `@/lib/db` می‌سازد (DB دیگری، گارد پایین)، پس باید همان extension را خودش
// بگیرد — دقیقاً الگوی تست‌های یکپارچه (کامنت کارت ۰۱c در lib/db.ts). بدون آن، هر
// ستون پولی Decimal پس می‌داد، نه number، و resolveCostBasis/aggregate زیر کامپایل
// نمی‌شد (علامت واقعی: بدون این، ستون‌های پولی روی این کلاینت خام هنوز Decimal بودند —
// کارت توضیح می‌داد aggregate را، نه این را، پس اینجا سنجیده و اصلاح شد).
import { applyMoneyExtension, type Tx } from '../../../../../../apps/bazaar/lib/db'
import { sumRial } from '../../../../../../apps/bazaar/lib/money/decimal'

// ═══════════════════════════════════════════════════════════════════════════════
// ۰ — نگهبان دیتابیس: «به bazaar_db دست نزن» کارت 13f را اینجا به کد تبدیل می‌کنیم،
//     نه فقط به یک جملهٔ راهنما در مستند. اگر BAZAAR_DATABASE_URL هر چیزی غیر از
//     دقیقاً bazaar_phase17_verify باشد، اسکریپت حتی یک کوئری هم نمی‌زند.
// ═══════════════════════════════════════════════════════════════════════════════
const REQUIRED_DB_NAME = 'bazaar_phase17_verify'

function assertSafeDatabaseUrl(): string {
  const url = process.env.BAZAAR_DATABASE_URL
  if (!url) {
    console.error('🔴 BAZAAR_DATABASE_URL تنظیم نشده — این اسکریپت بدون آن اصلاً اجرا نمی‌شود.')
    process.exit(1)
  }
  let dbName: string
  try {
    dbName = new URL(url).pathname.replace(/^\//, '')
  } catch {
    console.error(`🔴 BAZAAR_DATABASE_URL نامعتبر است: ${url}`)
    process.exit(1)
  }
  if (dbName !== REQUIRED_DB_NAME) {
    console.error(
      `🔴 رد شد: BAZAAR_DATABASE_URL به دیتابیس «${dbName}» اشاره می‌کند، نه «${REQUIRED_DB_NAME}».\n` +
        '   این اسکریپت فقط روی دیتابیس تستی phase17-verify اجازهٔ نوشتن دارد — bazaar_db دست‌نخورده می‌ماند.',
    )
    process.exit(1)
  }
  return url
}

const DATABASE_URL = assertSafeDatabaseUrl()
const adapter = new PrismaPg({ connectionString: DATABASE_URL })
const db = applyMoneyExtension(new PrismaClient({ adapter }))

// ═══════════════════════════════════════════════════════════════════════════════
// ۱ — فصل هدف و فصل بعدی. ۱۴۰۵ فصل ۱ (فروردین–خرداد) کاملاً در گذشتهٔ همین ایستگاه است
//     (امروز طبق jalaliQuarterOf در فصل ۳ است) — هم فصل هدف هم فصل بعدی از قبل تمام
//     شده‌اند، پس کارت ۱۳ می‌تواند هر دو را ببندد (ردیف ۲۱: «فصل بعدی را هم ببند»).
// ═══════════════════════════════════════════════════════════════════════════════
const TARGET = { jalaliYear: 1405, quarter: 1 } as const
const FOLLOWING = { jalaliYear: 1405, quarter: 2 } as const
const targetRange = jalaliQuarterRange(TARGET.jalaliYear, TARGET.quarter)
const followingRange = jalaliQuarterRange(FOLLOWING.jalaliYear, FOLLOWING.quarter)

const DEV_PASSWORD = 'Phase17Verify#1405'

// تاریخ‌های دستی — همه داخل محدودهٔ فصل هدف یا فصل بعدی، دست‌چین‌شده تا با هم تداخل
// نکنند (خرید پیش از تولید، تولید پیش از فروش، فروش پیش از مرجوعی).
const D = {
  purchase1InvoiceDate: new Date('2026-04-05T08:00:00.000Z'),
  purchase1ConfirmedAt: new Date('2026-04-06T08:00:00.000Z'),
  payment1PaidAt: new Date('2026-04-05T09:00:00.000Z'),
  production1ProducedAt: new Date('2026-04-10T08:00:00.000Z'),
  production1ConfirmedAt: new Date('2026-04-11T08:00:00.000Z'),
  periodExpenseOccurredAt: new Date('2026-05-01T08:00:00.000Z'),
  invoice1ConfirmedAt: new Date('2026-04-20T08:00:00.000Z'),
  return1ConfirmedAt: new Date('2026-04-22T08:00:00.000Z'),
  purchase2DraftInvoiceDate: new Date('2026-06-18T08:00:00.000Z'), // ≤ پایان فصل هدف
  purchase3InvoiceDate: new Date('2026-07-05T08:00:00.000Z'), // فصل بعدی
  purchase3ConfirmedAt: new Date('2026-07-06T08:00:00.000Z'),
  invoice2ConfirmedAt: new Date('2026-07-15T08:00:00.000Z'), // فصل بعدی
  orgBInvoiceConfirmedAt: new Date('2026-04-15T08:00:00.000Z'),
}

for (const [label, d] of Object.entries(D)) {
  if (d < targetRange.startDate || d > followingRange.endDate) {
    throw new Error(`تاریخ ${label} خارج از بازهٔ فصل هدف/بعدی است — اسکریپت را اصلاح کن`)
  }
}

// ═══════════════════════════════════════════════════════════════════════════════
// ۲ — 🔁 بازنویسیِ بند‌به‌بندِ apps/bazaar/lib/inventory/apply-stock-move.ts با یک
//     اضافه: createdAt قابل‌تنظیم. تابع واقعی چنین پارامتری ندارد و نمی‌تواند داشته
//     باشد (ستون `@default(now())` در خودِ `tx.stockMove.create` پر می‌شود) — و چون
//     هیچ ستون تاریخ رویداد دیگری روی StockMove نیست (سند ق۳ پک)، بدون این بازنویسی
//     هر حرکت انبار این فیکسچر «امروز» ثبت می‌شد، نه داخل فصل هدف، و هیچ اسنپ‌شات
//     ارزش موجودی‌ای که کارت ۱۳ در آن فصل می‌گیرد این حرکت‌ها را نمی‌دید.
// ═══════════════════════════════════════════════════════════════════════════════
interface BackdatedStockMoveInput {
  organizationId: string
  productId: string
  type: 'PURCHASE' | 'SALE' | 'RETURN' | 'PRODUCTION_IN' | 'PRODUCTION_OUT'
  qty: number
  unitCost?: number | null
  invoiceId?: string | null
  salesReturnId?: string | null
  purchaseInvoiceId?: string | null
  note?: string | null
  createdById: string
  createdAt: Date
}

async function backdatedStockMove(tx: Tx, input: BackdatedStockMoveInput): Promise<void> {
  if (input.qty === 0) throw new Error('backdatedStockMove: qty نمی‌تواند صفر باشد')
  await tx.stockMove.create({
    data: {
      organizationId: input.organizationId,
      productId: input.productId,
      type: input.type,
      qty: input.qty,
      unitCost: input.unitCost ?? null,
      invoiceId: input.invoiceId ?? null,
      salesReturnId: input.salesReturnId ?? null,
      purchaseInvoiceId: input.purchaseInvoiceId ?? null,
      note: input.note ?? null,
      createdById: input.createdById,
      createdAt: input.createdAt, // ← تنها تفاوت با apply-stock-move.ts
    },
  })
  await tx.$queryRaw`
    UPDATE "Product"
    SET "stockQty" = COALESCE("stockQty", 0) + ${input.qty}
    WHERE "id" = ${input.productId} AND "organizationId" = ${input.organizationId}
  `
}

// ═══════════════════════════════════════════════════════════════════════════════
// ۳ — سازمان‌ها، کاربران، کاتالوگ پایه، ذی‌نفعان — همه idempotent (upsert) چون
//     بخش اسناد مالی پایین‌تر این‌طور نیست و باید جلوتر از آن رد شود.
// ═══════════════════════════════════════════════════════════════════════════════
async function ensureOrgA() {
  const org = await db.organization.upsert({
    where: { slug: 'phase17-verify-a' },
    update: { featureCapital: true },
    create: {
      name: 'آوین آزمایشی — فیکسچر ۱۳f',
      slug: 'phase17-verify-a',
      featureCapital: true, // ق۱۲: این سازمان واقعاً شریک دارد
    },
  })

  const passwordHash = await bcrypt.hash(DEV_PASSWORD, 10)
  const superAdmin = await db.user.upsert({
    where: { email: 'super-admin@phase17.verify.local' },
    update: { role: Role.SUPER_ADMIN, organizationId: org.id, isActive: true, password: passwordHash },
    create: {
      email: 'super-admin@phase17.verify.local',
      name: 'سوپر ادمین فیکسچر ۱۳f',
      password: passwordHash,
      role: Role.SUPER_ADMIN,
      organizationId: org.id,
      isActive: true,
    },
  })
  const admin = await db.user.upsert({
    where: { email: 'admin@phase17.verify.local' },
    update: { role: Role.ADMIN, organizationId: org.id, isActive: true, password: passwordHash },
    create: {
      email: 'admin@phase17.verify.local',
      name: 'ادمین فیکسچر ۱۳f',
      password: passwordHash,
      role: Role.ADMIN,
      organizationId: org.id,
      isActive: true,
    },
  })
  const operator = await db.user.upsert({
    where: { email: 'operator@phase17.verify.local' },
    update: { role: Role.OPERATOR, organizationId: org.id, isActive: true, password: passwordHash },
    create: {
      email: 'operator@phase17.verify.local',
      name: 'اپراتور فیکسچر ۱۳f',
      password: passwordHash,
      role: Role.OPERATOR,
      organizationId: org.id,
      isActive: true,
    },
  })

  // ق۳ پک کارت ۰۳ (اعتبارسنجی): Σ managementSharePercent شرکای فعال + capitalSharePercent === ۱۰۰
  const partner1 = await db.stakeholder.upsert({
    where: { organizationId_name: { organizationId: org.id, name: 'شریک یک (فیکسچر)' } },
    update: { isActive: true, managementSharePercent: 60, userId: superAdmin.id },
    create: {
      organizationId: org.id,
      name: 'شریک یک (فیکسچر)',
      kind: 'PARTNER',
      managementSharePercent: 60,
      userId: superAdmin.id,
      isActive: true,
    },
  })
  const partner2 = await db.stakeholder.upsert({
    where: { organizationId_name: { organizationId: org.id, name: 'شریک دو (فیکسچر)' } },
    update: { isActive: true, managementSharePercent: 40 },
    create: {
      organizationId: org.id,
      name: 'شریک دو (فیکسچر)',
      kind: 'PARTNER',
      managementSharePercent: 40,
      isActive: true,
    },
  })
  const investor1 = await db.stakeholder.upsert({
    where: { organizationId_name: { organizationId: org.id, name: 'سرمایه‌گذار یک (فیکسچر)' } },
    update: { isActive: true },
    create: {
      organizationId: org.id,
      name: 'سرمایه‌گذار یک (فیکسچر)',
      kind: 'INVESTOR',
      managementSharePercent: 0,
      isActive: true,
    },
  })

  await db.profitShareSetting.upsert({
    where: { organizationId: org.id },
    update: { capitalSharePercent: 0, lossBearing: 'CAPITAL_ONLY', retainedProfitEarnsCapitalReturn: true },
    create: {
      organizationId: org.id,
      capitalSharePercent: 0, // ۶۰+۴۰+۰ = ۱۰۰
      lossBearing: 'CAPITAL_ONLY',
      retainedProfitEarnsCapitalReturn: true,
    },
  })

  const category = await db.category.upsert({
    where: { organizationId_slug: { organizationId: org.id, slug: 'verify-dairy' } },
    update: {},
    create: {
      organizationId: org.id,
      name: 'لبنیات آزمایشی (فیکسچر)',
      slug: 'verify-dairy',
      skuPrefix: 'VRFY',
      numericCode: 90,
    },
  })
  const supplier = await db.supplier.upsert({
    where: { organizationId_name: { organizationId: org.id, name: 'تأمین‌کنندهٔ آزمایشی (فیکسچر)' } },
    update: {},
    create: { organizationId: org.id, name: 'تأمین‌کنندهٔ آزمایشی (فیکسچر)' },
  })

  const productA = await db.product.upsert({
    where: { organizationId_sku: { organizationId: org.id, sku: 'VRFY-00001' } },
    update: {},
    create: {
      organizationId: org.id,
      name: 'کرهٔ فلهٔ آزمایشی (فیکسچر)',
      nameNormalized: normalizePersianText('کرهٔ فلهٔ آزمایشی (فیکسچر)'),
      sku: 'VRFY-00001',
      skuSeq: 1,
      unit: 'کیلوگرم',
      categoryId: category.id,
      supplierId: supplier.id,
      trackInventory: true,
      stockQty: 0,
      noBarcode: true,
    },
  })
  const productB = await db.product.upsert({
    where: { organizationId_sku: { organizationId: org.id, sku: 'VRFY-00002' } },
    update: {},
    create: {
      organizationId: org.id,
      name: 'روغن زرد بسته‌بندی‌شدهٔ آزمایشی (فیکسچر)',
      nameNormalized: normalizePersianText('روغن زرد بسته‌بندی‌شدهٔ آزمایشی (فیکسچر)'),
      sku: 'VRFY-00002',
      skuSeq: 2,
      unit: 'کیلوگرم',
      categoryId: category.id,
      supplierId: supplier.id,
      trackInventory: true,
      stockQty: 0,
      noBarcode: true,
    },
  })

  return { org, superAdmin, admin, operator, partner1, partner2, investor1, category, supplier, productA, productB }
}

async function ensureOrgB() {
  const org = await db.organization.upsert({
    where: { slug: 'phase17-verify-b' },
    update: { featureCapital: false },
    create: {
      name: 'نمونهٔ تک‌مالکی آزمایشی — فیکسچر ۱۳f',
      slug: 'phase17-verify-b',
      featureCapital: false, // ق۱۲: بدون ذی‌نفع — دوره باید بسته شود، بدون هیچ ProfitDistribution/CapitalMove
    },
  })

  const passwordHash = await bcrypt.hash(DEV_PASSWORD, 10)
  const admin = await db.user.upsert({
    where: { email: 'admin-b@phase17.verify.local' },
    update: { role: Role.ADMIN, organizationId: org.id, isActive: true, password: passwordHash },
    create: {
      email: 'admin-b@phase17.verify.local',
      name: 'ادمین ب فیکسچر ۱۳f',
      password: passwordHash,
      role: Role.ADMIN,
      organizationId: org.id,
      isActive: true,
    },
  })

  const category = await db.category.upsert({
    where: { organizationId_slug: { organizationId: org.id, slug: 'verify-stationery' } },
    update: {},
    create: {
      organizationId: org.id,
      name: 'لوازم‌التحریر آزمایشی (فیکسچر)',
      slug: 'verify-stationery',
      skuPrefix: 'VRFYB',
      numericCode: 90,
    },
  })
  const supplier = await db.supplier.upsert({
    where: { organizationId_name: { organizationId: org.id, name: 'تأمین‌کنندهٔ ب آزمایشی (فیکسچر)' } },
    update: {},
    create: { organizationId: org.id, name: 'تأمین‌کنندهٔ ب آزمایشی (فیکسچر)' },
  })
  const productC = await db.product.upsert({
    where: { organizationId_sku: { organizationId: org.id, sku: 'VRFYB-00001' } },
    update: {},
    create: {
      organizationId: org.id,
      name: 'دفتر یادداشت آزمایشی (فیکسچر)',
      nameNormalized: normalizePersianText('دفتر یادداشت آزمایشی (فیکسچر)'),
      sku: 'VRFYB-00001',
      skuSeq: 1,
      unit: 'عدد',
      categoryId: category.id,
      supplierId: supplier.id,
      trackInventory: true,
      stockQty: 0,
      noBarcode: true,
    },
  })

  return { org, admin, productC }
}

// ═══════════════════════════════════════════════════════════════════════════════
// ۴ — اسناد مالی. فقط یک‌بار ساخته می‌شوند: اگر فاکتور خرید نشانه‌دارِ «VRFY-PI-1» از
//     قبل وجود دارد، یعنی اجرای قبلی موفق بوده — همهٔ این بخش رد می‌شود (idempotent:
//     «همان وضعیت»، نه خطا).
// ═══════════════════════════════════════════════════════════════════════════════
async function buildDocuments(ctx: Awaited<ReturnType<typeof ensureOrgA>>) {
  const { org, admin, partner1, partner2, productA, productB } = ctx

  const already = await db.purchaseInvoice.findFirst({
    where: { organizationId: org.id, number: 'VRFY-PI-1' },
    select: { id: true },
  })
  if (already) {
    console.log('ℹ️  اسناد مالی فیکسچر از اجرای قبلی موجودند — بدون تغییر رد شد (idempotent).')
    return
  }

  // ─── خرید ۱: تأییدشده، داخل فصل هدف، با هزینهٔ حمل سرشکن‌شده (PRODUCT_COST) و
  //     پرداخت نقدی جزئی یک شریک (⟹ CapitalMove از نوع CONTRIBUTION) ───────────────
  //
  // 🔁 ایجاد پیش‌نویس: بازنویسی apps/bazaar/app/api/purchase-invoices/route.ts POST.
  const purchase1Id = await db.$transaction(async (tx) => {
    const itemInput: PurchaseItemInput = { productId: productA.id, qty: 100, factor: 1, unitPrice: 100_000 }
    const computed = computePurchaseItems([itemInput], 0)
    if ('error' in computed) throw new Error(computed.error)

    const created = await tx.purchaseInvoice.create({
      data: {
        organizationId: org.id,
        supplierId: ctx.supplier.id,
        number: 'VRFY-PI-1',
        invoiceDate: D.purchase1InvoiceDate,
        subtotal: computed.subtotal,
        discount: computed.discount,
        total: computed.total,
        status: 'DRAFT',
        createdById: admin.id,
        items: { create: computed.items },
      },
      select: { id: true },
    })

    // ردیف هزینهٔ «حمل ورودی» روی خودِ همین فاکتور — ۱۰۰٪ سرشکن به نسبت netAmount.
    await replaceExpenseLines(tx, {
      organizationId: org.id,
      source: { kind: 'PURCHASE_INVOICE', purchaseInvoiceId: created.id },
      lines: [{ categoryName: 'حمل ورودی (فیکسچر)', categoryStage: 'PURCHASE', amount: 500_000, title: 'حمل ورودی' }],
      occurredAt: D.purchase1InvoiceDate,
      createdById: admin.id,
    })

    // پرداخت جزئی روی پیش‌نویس — نقد شریک یک. هنوز هیچ CapitalMove ساخته نمی‌شود
    // (تلهٔ ۱ سند credit-moves.ts) — آن کار فقط سر تأیید است، پایین‌تر.
    const payment = await tx.paymentOut.create({
      data: {
        organizationId: org.id,
        purchaseInvoiceId: created.id,
        amount: 6_500_000,
        method: 'CASH',
        paidAt: D.payment1PaidAt,
        paidByStakeholderId: partner1.id,
        createdById: admin.id,
      },
      select: { id: true, amount: true, paidAt: true, paidByStakeholderId: true },
    })

    return { id: created.id, payment }
  })

  // 🔁 تأیید: بازنویسی apps/bazaar/app/api/purchase-invoices/[id]/confirm/route.ts —
  //     با confirmedAt/StockMove.createdAt جایگزین‌شده به D.purchase1ConfirmedAt به‌جای
  //     `now()`. بقیهٔ منطق (applyStockMove، به‌روزرسانی Product، openCreditForInvoice)
  //     عیناً صدا زده می‌شود.
  await db.$transaction(async (tx) => {
    const invoice = await tx.purchaseInvoice.findUniqueOrThrow({
      where: { id: purchase1Id.id },
      include: { items: true },
    })
    await tx.purchaseInvoice.update({
      where: { id: invoice.id },
      data: { status: 'CONFIRMED', confirmedAt: D.purchase1ConfirmedAt },
    })

    for (const item of invoice.items) {
      await backdatedStockMove(tx, {
        organizationId: org.id,
        productId: item.productId,
        type: 'PURCHASE',
        qty: item.qty,
        unitCost: item.landedUnitCost,
        purchaseInvoiceId: invoice.id,
        note: `فاکتور خرید #${invoice.number} (فیکسچر)`,
        createdById: admin.id,
        createdAt: D.purchase1ConfirmedAt,
      })
      await tx.product.update({
        where: { id: item.productId },
        data: { purchasePrice: item.landedUnitCost, currentUnitCost: item.landedUnitCost },
      })
    }

    const prePayments: PrePayment[] = [purchase1Id.payment]
    await openCreditForInvoice(tx, {
      organizationId: org.id,
      purchaseInvoiceId: invoice.id,
      total: invoice.total,
      invoiceDate: invoice.invoiceDate,
      createdById: admin.id,
      featureCapital: true,
      prePayments,
    })
  })

  // ─── تولید ۱: مصرف ۱۰۰ کیلو کرهٔ همان خرید، اجرت PRODUCT_COST روی خودِ سند تولید،
  //     خروجی ۷۰ کیلو روغن زرد (نمونهٔ ۱-به-۱ ق۱ پک: inputsTotal ۱۰,۵۰۰,۰۰۰ + اجرت
  //     ۲,۰۰۰,۰۰۰ = totalCost ۱۲,۵۰۰,۰۰۰، conversion فقط ۲,۰۰۰,۰۰۰ — کارت ۱۶ ×۱۰) ──────────────────────
  //
  // 🔁 ایجاد پیش‌نویس: بازنویسی apps/bazaar/app/api/production-orders/route.ts POST.
  const production1Id = await db.$transaction(async (tx) => {
    const built = await buildProductionInputs(tx, {
      organizationId: org.id,
      inputs: [{ productId: productA.id, qty: 100 }],
    })
    const created = await tx.productionOrder.create({
      data: {
        organizationId: org.id,
        outputProductId: productB.id,
        outputQty: 70,
        producedAt: D.production1ProducedAt,
        status: 'DRAFT',
        createdById: admin.id,
        inputs: { create: built.rows },
      },
      select: { id: true },
    })

    await replaceExpenseLines(tx, {
      organizationId: org.id,
      source: { kind: 'PRODUCTION_ORDER', productionOrderId: created.id },
      lines: [{ categoryName: 'اجرت تولید (فیکسچر)', categoryStage: 'PRODUCTION', amount: 2_000_000, title: 'اجرت تولید' }],
      occurredAt: D.production1ProducedAt,
      createdById: admin.id,
    })

    await recomputeProductionCost(tx, created.id)
    return created.id
  })

  // 🔁 تأیید: بازنویسی apps/bazaar/app/api/production-orders/[id]/confirm/route.ts —
  //     با confirmedAt/StockMove.createdAt جایگزین‌شده به D.production1ConfirmedAt.
  await db.$transaction(async (tx) => {
    const order = await tx.productionOrder.findUniqueOrThrow({
      where: { id: production1Id },
      include: { inputs: true },
    })
    await tx.productionOrder.update({
      where: { id: order.id },
      data: { status: 'CONFIRMED', confirmedAt: D.production1ConfirmedAt },
    })

    // اسنپ‌شات تازهٔ بها «در لحظهٔ مصرف» — عیناً مثل مسیر تأیید واقعی.
    const built = await buildProductionInputs(tx, {
      organizationId: org.id,
      inputs: order.inputs.map((i) => ({ productId: i.productId, qty: i.qty })),
    })
    for (let i = 0; i < order.inputs.length; i++) {
      const row = order.inputs[i]!
      const fresh = built.rows[i]!
      await tx.productionInput.update({
        where: { id: row.id },
        data: {
          unitCost: fresh.unitCost,
          amount: fresh.amount,
          stockQtyAtProduction: fresh.stockQtyAtProduction,
          shortageQty: fresh.shortageQty,
        },
      })
      await backdatedStockMove(tx, {
        organizationId: org.id,
        productId: row.productId,
        type: 'PRODUCTION_OUT',
        qty: -row.qty,
        unitCost: fresh.unitCost,
        note: `مصرف در تولید — سند ${order.id.slice(0, 8)} (فیکسچر)`,
        createdById: admin.id,
        createdAt: D.production1ConfirmedAt,
      })
    }

    const cost = await recomputeProductionCost(tx, order.id)
    if (!cost) throw new Error('ORDER_VANISHED')

    await backdatedStockMove(tx, {
      organizationId: org.id,
      productId: order.outputProductId,
      type: 'PRODUCTION_IN',
      qty: order.outputQty,
      unitCost: cost.outputUnitCost,
      note: `تولید — سند ${order.id.slice(0, 8)} (فیکسچر)`,
      createdById: admin.id,
      createdAt: D.production1ConfirmedAt,
    })
    await tx.product.update({
      where: { id: order.outputProductId },
      data: { currentUnitCost: cost.outputUnitCost },
    })
  })

  // ─── هزینهٔ دورهٔ مستقل (PERIOD_COST) — بدون هیچ سرشکن، فقط سر بستن دوره جمع می‌شود
  await db.$transaction(async (tx) => {
    const category = await tx.expenseCategory.upsert({
      where: { organizationId_name: { organizationId: org.id, name: 'اجارهٔ انبار (فیکسچر)' } },
      update: {},
      create: { organizationId: org.id, name: 'اجارهٔ انبار (فیکسچر)', stage: 'OVERHEAD', kind: 'PERIOD_COST' },
    })
    await tx.expenseDoc.create({
      data: {
        organizationId: org.id,
        expenseCategoryId: category.id,
        title: 'اجارهٔ انبار فصل هدف (فیکسچر)',
        amount: 3_000_000,
        occurredAt: D.periodExpenseOccurredAt,
        createdById: admin.id,
      },
    })
  })

  // ─── فروش ۱ (POS، تأییدشده): ۲۰ کیلو روغن زرد ───────────────────────────────────
  //
  // 🔁 ساده‌شدهٔ apps/bazaar/app/api/invoices/route.ts POST: شیفت/شرکت پشتیبان/کمپین
  // قیمت عمداً حذف شدند (این فیکسچر هیچ‌کدام را ندارد) — فقط شکل سند و حرکت انبار
  // (applyStockMove نوع SALE) حفظ شده، با confirmedAt/StockMove.createdAt پس‌تاریخ‌شده.
  const invoice1Id = await db.$transaction(async (tx) => {
    const qty = 20
    const unitPrice = 250_000
    const lineTotal = qty * unitPrice
    // 🔁 apps/bazaar/app/api/invoices/route.ts:163 اسنپ‌شات را از `product.purchasePrice ?? 0`
    // می‌گیرد — که برای محصول تولیدی (هرگز خریداری‌نشده) همیشه null/۰ می‌ماند، چون همان
    // route آخرین‌بار همراه با resolveCostBasis به‌روز نشده (کارت ۱۳g این را روی POS واقعی
    // اصلاح نمی‌کند — خارج از مسیرهای این کارت). بهای واقعی این کالا در لحظه از
    // `resolveCostBasis` (apps/bazaar/lib/pricing/pricing-settings.ts) می‌آید — همان تابعی
    // که بهای تولیدی (`currentUnitCost`) را روی بهای خرید خام (`purchasePrice`) اولویت
    // می‌دهد؛ تأیید تولید (production-orders/[id]/confirm/route.ts:138-141) عمداً فقط
    // `currentUnitCost` را می‌نویسد. بدون این، بهای این قلمِ فروش صفر می‌ماند و حرکت
    // RETURN بعدی (بند پایین) آخرین حرکت ورودی باقیمت می‌شود با unitCost صفر — دقیقاً
    // باگ تشخیص‌دادهٔ کارت ۱۶.
    const productBFresh = await tx.product.findUniqueOrThrow({
      where: { id: productB.id },
      select: { currentUnitCost: true, purchasePrice: true },
    })
    const productBCost = resolveCostBasis(productBFresh) ?? 0
    const invoice = await tx.invoice.create({
      data: {
        organizationId: org.id,
        number: 'VRFY-INV-1',
        status: 'CONFIRMED',
        subtotal: lineTotal,
        discount: 0,
        total: lineTotal,
        createdById: admin.id,
        confirmedAt: D.invoice1ConfirmedAt,
        customerAmount: lineTotal,
        items: {
          create: [
            {
              productId: productB.id,
              productName: 'روغن زرد بسته‌بندی‌شدهٔ آزمایشی (فیکسچر)',
              unitPrice,
              qty,
              lineTotal,
              supplierId: ctx.supplier.id,
              purchaseUnitCost: productBCost,
            },
          ],
        },
      },
      include: { items: true },
    })
    for (const item of invoice.items) {
      await backdatedStockMove(tx, {
        organizationId: org.id,
        productId: item.productId,
        type: 'SALE',
        qty: -item.qty,
        invoiceId: invoice.id,
        createdById: admin.id,
        createdAt: D.invoice1ConfirmedAt,
      })
    }
    return invoice.id
  })

  // ─── مرجوعی ۱ (تأییدشده): ۵ از همان ۲۰ کیلو ─────────────────────────────────────
  //
  // 🔁 ساده‌شدهٔ apps/bazaar/app/api/returns/route.ts POST (بدون شرکت پشتیبان).
  await db.$transaction(async (tx) => {
    const invoice = await tx.invoice.findUniqueOrThrow({ where: { id: invoice1Id }, include: { items: true } })
    const invItem = invoice.items[0]!
    const returnQty = 5
    const returnItem = {
      invoiceItemId: invItem.id,
      productId: invItem.productId,
      qty: returnQty,
      unitPrice: invItem.unitPrice,
      lineTotal: invItem.unitPrice * returnQty,
      discountAmount: 0,
      supplierId: invItem.supplierId,
      purchaseUnitCost: invItem.purchaseUnitCost,
    }
    const split = computeReturnSplit(
      [returnItem],
      {
        total: invoice.total,
        customerAmount: invoice.customerAmount,
        sponsorAmount: invoice.sponsorAmount,
        discountAmount: invoice.discountAmount,
        eligibleAmount: invoice.eligibleAmount,
      },
      { refundCustomer: 0, refundSponsor: 0, reversedDiscount: 0, eligibleAmount: 0 },
      false, // این مرجوعی همهٔ فاکتور را تخلیه نمی‌کند (۵ از ۲۰)
    )

    const ret = await tx.salesReturn.create({
      data: {
        organizationId: org.id,
        number: 'VRFY-RET-1',
        invoiceId: invoice.id,
        status: 'CONFIRMED',
        refundCustomer: split.refundCustomer,
        refundSponsor: split.refundSponsor,
        reversedDiscount: split.reversedDiscount,
        eligibleAmount: split.eligibleAmount,
        totalAmount: split.totalAmount,
        createdById: admin.id,
        confirmedAt: D.return1ConfirmedAt,
        items: { create: [returnItem] },
      },
      include: { items: true },
    })
    for (const ri of ret.items) {
      await backdatedStockMove(tx, {
        organizationId: org.id,
        productId: ri.productId,
        type: 'RETURN',
        qty: ri.qty,
        unitCost: ri.purchaseUnitCost,
        salesReturnId: ret.id,
        createdById: admin.id,
        createdAt: D.return1ConfirmedAt,
      })
    }
  })

  // ─── خرید ۲ (پیش‌نویس، هرگز تأییدنشده): تاریخش ≤ پایان فصل هدف — کارت ۱۳ ردیف ۳ این
  //     را در «پیش‌نمایش پیش از بستن» باید نام ببرد ───────────────────────────────
  await db.purchaseInvoice.create({
    data: {
      organizationId: org.id,
      supplierId: ctx.supplier.id,
      number: 'VRFY-PI-2',
      invoiceDate: D.purchase2DraftInvoiceDate,
      subtotal: 3_000_000,
      discount: 0,
      total: 3_000_000,
      status: 'DRAFT',
      createdById: admin.id,
      items: {
        create: [
          {
            productId: productA.id,
            qty: 30,
            unitPrice: 100_000,
            amount: 3_000_000,
            netAmount: 3_000_000,
            landedUnitCost: 100_000,
          },
        ],
      },
    },
  })

  // ─── فصل بعدی (۱۴۰۵ فصل ۲): فعالیت زنجیرهٔ جایگزین — خرید تأییدشده (بدون پرداخت ⟹
  //     کل مانده CREDIT_OPEN) + یک فروش POS دیگر ──────────────────────────────────
  await db.$transaction(async (tx) => {
    const itemInput: PurchaseItemInput = { productId: productA.id, qty: 50, factor: 1, unitPrice: 110_000 }
    const computed = computePurchaseItems([itemInput], 0)
    if ('error' in computed) throw new Error(computed.error)

    const created = await tx.purchaseInvoice.create({
      data: {
        organizationId: org.id,
        supplierId: ctx.supplier.id,
        number: 'VRFY-PI-3',
        invoiceDate: D.purchase3InvoiceDate,
        subtotal: computed.subtotal,
        discount: computed.discount,
        total: computed.total,
        status: 'CONFIRMED',
        confirmedAt: D.purchase3ConfirmedAt,
        createdById: admin.id,
        items: { create: computed.items },
      },
      include: { items: true },
    })

    for (const item of created.items) {
      await backdatedStockMove(tx, {
        organizationId: org.id,
        productId: item.productId,
        type: 'PURCHASE',
        qty: item.qty,
        unitCost: item.landedUnitCost,
        purchaseInvoiceId: created.id,
        note: `فاکتور خرید #${created.number} (فیکسچر، فصل بعدی)`,
        createdById: admin.id,
        createdAt: D.purchase3ConfirmedAt,
      })
      await tx.product.update({
        where: { id: item.productId },
        data: { purchasePrice: item.landedUnitCost, currentUnitCost: item.landedUnitCost },
      })
    }

    await openCreditForInvoice(tx, {
      organizationId: org.id,
      purchaseInvoiceId: created.id,
      total: created.total,
      invoiceDate: created.invoiceDate,
      createdById: admin.id,
      featureCapital: true,
      prePayments: [], // بدون پرداخت پیش از تأیید ⟹ کل مانده CREDIT_OPEN بین دو شریک
    })
  })

  await db.$transaction(async (tx) => {
    const qty = 10
    const unitPrice = 260_000
    const lineTotal = qty * unitPrice
    // 🔁 همان منطق فروش ۱ بالا — resolveCostBasis، نه ۰ هاردکد.
    const productBFresh = await tx.product.findUniqueOrThrow({
      where: { id: productB.id },
      select: { currentUnitCost: true, purchasePrice: true },
    })
    const productBCost = resolveCostBasis(productBFresh) ?? 0
    const invoice = await tx.invoice.create({
      data: {
        organizationId: org.id,
        number: 'VRFY-INV-2',
        status: 'CONFIRMED',
        subtotal: lineTotal,
        discount: 0,
        total: lineTotal,
        createdById: admin.id,
        confirmedAt: D.invoice2ConfirmedAt,
        customerAmount: lineTotal,
        items: {
          create: [
            {
              productId: productB.id,
              productName: 'روغن زرد بسته‌بندی‌شدهٔ آزمایشی (فیکسچر)',
              unitPrice,
              qty,
              lineTotal,
              supplierId: ctx.supplier.id,
              purchaseUnitCost: productBCost,
            },
          ],
        },
      },
      include: { items: true },
    })
    for (const item of invoice.items) {
      await backdatedStockMove(tx, {
        organizationId: org.id,
        productId: item.productId,
        type: 'SALE',
        qty: -item.qty,
        invoiceId: invoice.id,
        createdById: admin.id,
        createdAt: D.invoice2ConfirmedAt,
      })
    }
  })

  console.log('✅ اسناد مالی سازمان آزمایشی A ساخته شدند.')
}

async function buildOrgBDocuments(ctx: Awaited<ReturnType<typeof ensureOrgB>>) {
  const { org, admin, productC } = ctx
  const already = await db.invoice.findFirst({
    where: { organizationId: org.id, number: 'VRFY-B-INV-1' },
    select: { id: true },
  })
  if (already) {
    console.log('ℹ️  اسناد سازمان B از اجرای قبلی موجودند — بدون تغییر رد شد (idempotent).')
    return
  }

  await db.$transaction(async (tx) => {
    const qty = 5
    const unitPrice = 200_000
    const lineTotal = qty * unitPrice
    // productC هرگز در این فیکسچر خریداری یا تولید نشده — بهای شناخته‌شده‌ای واقعاً ندارد
    // (نه currentUnitCost نه purchasePrice). این یکی از آن موارد «محصولی که واقعاً بهای
    // شناخته‌شده‌ای ندارد» است که کارت 13g صریحاً استثنا کرده، نه باگ هاردکدشدهٔ قبلی —
    // resolveCostBasis هم روی همین داده صفر برمی‌گرداند (مسیر fallback نهایی ?? 0)، نه
    // یک لیترال جداگانه؛ اگر فردا productC خریداری شود این عدد خودش واقعی می‌شود.
    const productCFresh = await tx.product.findUniqueOrThrow({
      where: { id: productC.id },
      select: { currentUnitCost: true, purchasePrice: true },
    })
    const productCCost = resolveCostBasis(productCFresh)
    if (productCCost === null) {
      console.log('ℹ️  productC (سازمان B) بهای شناخته‌شده‌ای ندارد — purchaseUnitCost این قلم عمداً ۰ است.')
    }
    const invoice = await tx.invoice.create({
      data: {
        organizationId: org.id,
        number: 'VRFY-B-INV-1',
        status: 'CONFIRMED',
        subtotal: lineTotal,
        discount: 0,
        total: lineTotal,
        createdById: admin.id,
        confirmedAt: D.orgBInvoiceConfirmedAt,
        customerAmount: lineTotal,
        items: {
          create: [
            {
              productId: productC.id,
              productName: 'دفتر یادداشت آزمایشی (فیکسچر)',
              unitPrice,
              qty,
              lineTotal,
              supplierId: ctx.productC.supplierId,
              purchaseUnitCost: productCCost ?? 0,
            },
          ],
        },
      },
      include: { items: true },
    })
    for (const item of invoice.items) {
      await backdatedStockMove(tx, {
        organizationId: org.id,
        productId: item.productId,
        type: 'SALE',
        qty: -item.qty,
        invoiceId: invoice.id,
        createdById: admin.id,
        createdAt: D.orgBInvoiceConfirmedAt,
      })
    }
  })

  console.log('✅ سند فروش سازمان آزمایشی B ساخته شد.')
}

// ═══════════════════════════════════════════════════════════════════════════════
// ۵ — خلاصهٔ قابل‌چسباندن برای راستی‌آزمایی — همه از DB خوانده می‌شود، نه از عددهای
//     ثابت بالا، تا دو اجرای پشت‌سرهم و هر بازخوانی بعدی همیشه عدد واقعی را بدهد.
// ═══════════════════════════════════════════════════════════════════════════════
async function printSummary(orgAId: string, orgBId: string) {
  const fmt = (d: Date) => d.toISOString()

  const [purchasesAgg, productionAgg, periodCostAgg, confirmedInvoices, confirmedReturns, productionTotalCostAgg] =
    await Promise.all([
      db.purchaseInvoiceItem.aggregate({
        where: {
          purchaseInvoice: {
            organizationId: orgAId,
            status: 'CONFIRMED',
            confirmedAt: { gte: targetRange.startDate, lte: targetRange.endDate },
          },
        },
        _sum: { netAmount: true, allocatedExpense: true },
      }),
      db.expenseAllocation.aggregate({
        where: {
          productionOrder: {
            organizationId: orgAId,
            status: 'CONFIRMED',
            confirmedAt: { gte: targetRange.startDate, lte: targetRange.endDate },
          },
        },
        _sum: { amount: true },
      }),
      db.expenseDoc.aggregate({
        where: {
          organizationId: orgAId,
          expenseCategory: { kind: 'PERIOD_COST' },
          occurredAt: { gte: targetRange.startDate, lte: targetRange.endDate },
        },
        _sum: { amount: true },
      }),
      db.invoice.aggregate({
        where: {
          organizationId: orgAId,
          status: 'CONFIRMED',
          confirmedAt: { gte: targetRange.startDate, lte: targetRange.endDate },
        },
        _sum: { customerAmount: true, sponsorAmount: true },
      }),
      db.salesReturn.aggregate({
        where: {
          organizationId: orgAId,
          status: 'CONFIRMED',
          confirmedAt: { gte: targetRange.startDate, lte: targetRange.endDate },
        },
        _sum: { refundCustomer: true, refundSponsor: true },
      }),
      db.productionOrder.aggregate({
        where: {
          organizationId: orgAId,
          status: 'CONFIRMED',
          confirmedAt: { gte: targetRange.startDate, lte: targetRange.endDate },
        },
        _sum: { totalCost: true },
      }),
    ])

  // کارت ۱۶ — §D پک: `aggregate`/`_sum` از extension نتیجهٔ `result` عبور نمی‌کند،
  // پس همیشه `Prisma.Decimal` پس می‌دهد، نه number — این سه فایل ۱۹ فایلِ سندشدهٔ §D را
  // بزرگ‌تر می‌کنند (آن‌جا شمرده نشده بودند)، هر شش `_sum` زیر با `sumRial` می‌آید.
  const purchasesValue = sumRial(purchasesAgg._sum.netAmount) + sumRial(purchasesAgg._sum.allocatedExpense)
  const productionConversion = sumRial(productionAgg._sum.amount)
  const periodExpenses = sumRial(periodCostAgg._sum.amount)
  const revenue =
    sumRial(confirmedInvoices._sum.customerAmount) +
    sumRial(confirmedInvoices._sum.sponsorAmount) -
    sumRial(confirmedReturns._sum.refundCustomer) -
    sumRial(confirmedReturns._sum.refundSponsor)
  const productionTotalCost = sumRial(productionTotalCostAgg._sum.totalCost)

  // ارزش‌گذاری PERIOD_END فصل هدف برای سازمان A — با همان تابع خالصِ کارت ۰۴
  // (apps/bazaar/lib/inventory/valuation.ts)، نه یک جمع دستی، تا این عدد همان چیزی باشد
  // که کارت ۱۳ و خودِ API ارزش‌گذاری هم می‌گیرند. کارت 13g: چاپ این عدد که کارت ۱۳ بسنجد.
  const orgAMoves = await db.stockMove.findMany({
    where: { organizationId: orgAId, createdAt: { lte: targetRange.endDate } },
    select: { productId: true, qty: true, unitCost: true, createdAt: true },
  })
  const orgAValuation = valueStockAt(orgAMoves, targetRange.endDate)

  const orgA = await db.organization.findUniqueOrThrow({ where: { id: orgAId } })
  const orgB = await db.organization.findUniqueOrThrow({ where: { id: orgBId } })
  const users = await db.user.findMany({
    where: { organizationId: { in: [orgAId, orgBId] } },
    select: { email: true, role: true, organizationId: true },
    orderBy: { email: 'asc' },
  })

  console.log('\n═══════════════════════ خلاصهٔ فیکسچر — برای چسباندن در گزارش ═══════════════════════')
  console.log(`organization A: ${orgA.name}  id=${orgA.id}  slug=${orgA.slug}  featureCapital=${orgA.featureCapital}`)
  console.log(`organization B: ${orgB.name}  id=${orgB.id}  slug=${orgB.slug}  featureCapital=${orgB.featureCapital}`)
  console.log('users:')
  for (const u of users) console.log(`  ${u.email}  role=${u.role}  org=${u.organizationId}`)
  console.log(
    `target quarter: jalaliYear=${TARGET.jalaliYear} quarter=${TARGET.quarter}  ` +
      `[${fmt(targetRange.startDate)} .. ${fmt(targetRange.endDate)}]`,
  )
  console.log(
    `following quarter: jalaliYear=${FOLLOWING.jalaliYear} quarter=${FOLLOWING.quarter}  ` +
      `[${fmt(followingRange.startDate)} .. ${fmt(followingRange.endDate)}]`,
  )
  console.log('expected key sums (target quarter, organization A):')
  console.log(`  purchasesValue        = Σ(netAmount+allocatedExpense) CONFIRMED invoices = ${purchasesValue.toLocaleString()}`)
  console.log(`  production conversion = Σ ExpenseAllocation.amount CONFIRMED orders      = ${productionConversion.toLocaleString()}`)
  console.log(`  (sanity) Σ ProductionOrder.totalCost CONFIRMED (must be STRICTLY >)     = ${productionTotalCost.toLocaleString()}`)
  console.log(`  periodExpenses (PERIOD_COST)                                            = ${periodExpenses.toLocaleString()}`)
  console.log(`  revenue (confirmed invoices − confirmed returns)                        = ${revenue.toLocaleString()}`)
  console.log(
    `  expected PERIOD_END inventory valuation @ ${fmt(targetRange.endDate)}             = ` +
      `${orgAValuation.totalValue.toLocaleString()}  (uncosted=${orgAValuation.uncostedProductCount}, negativeQty=${orgAValuation.negativeQtyProductCount})`,
  )
  if (orgAValuation.totalValue <= 0) {
    console.error('🔴 ارزش‌گذاری انتهای دورهٔ سازمان A باید > ۰ باشد — این صفر یا منفی است.')
    process.exitCode = 1
  }
  console.log('═══════════════════════════════════════════════════════════════════════════════════\n')
}

async function main() {
  const ctxA = await ensureOrgA()
  const ctxB = await ensureOrgB()
  await buildDocuments(ctxA)
  await buildOrgBDocuments(ctxB)
  await printSummary(ctxA.org.id, ctxB.org.id)
}

main()
  .catch((e) => {
    console.error(e)
    process.exit(1)
  })
  .finally(async () => {
    await db.$disconnect()
  })
