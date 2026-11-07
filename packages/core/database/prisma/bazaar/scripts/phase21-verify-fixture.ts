// فاز ۲۱ — کارت ۱۴: فیکسچر قابل‌تکرار برای تست زندهٔ کارت‌های ۱۵–۱۸ روی این ایستگاه.
//
// نسل مستقیم `phase17-verify-fixture.ts` (گام ۵، کارت 13f/13g آن فاز) — همان الگو،
// همان دلیل: کارت‌های ۱۵–۱۸ باید روی صحنه‌ای واقعی تست شوند که دقیقاً همان ستون‌هایی
// را پر می‌کند که بستن دورهٔ مالی (کارت ۰۹) و موتور استهلاک (کارت‌های ۰۲/۰۳/۰۵) می‌خوانند
// — `ExpenseDoc.occurredAt`, `StockMove.unitCost`, `confirmedAt`, `ExpenseAllocation` —
// وگرنه هیچ ردیف محاسباتی آن کارت‌ها معنا ندارد.
//
// 🔴 اجرا فقط با `tsx --tsconfig <مسیر tsconfig.json اپ بازار>`، نه با `tsx` خام — همان
// دلیل نسخهٔ فاز ۱۷: این فایل از `@atlas/database` اجرا می‌شود ولی مستقیماً از
// `apps/bazaar/lib` import می‌کند (الیاس `@/*` اپ بازار). دستور کامل در
// docs/bazaar/tasks/phase-21/VERIFY_ENV.md است.
//
// ─── چرا منطق واقعی import می‌شود، نه بازنویسی دستی (کارت ۱۴: RETRO فاز ۱۷ یافتهٔ ۳) ───
//
// یک فیکسچر که عدد را دستی insert می‌کند می‌تواند همان باگی را که تست می‌کند دوباره‌تولید
// کند. پس ساخت سند از راه توابع خودِ اپ: `computePurchaseItems`، `replaceExpenseLines`،
// `openCreditForInvoice`، `buildProductionInputs`، `recomputeProductionCost`،
// `computeReturnSplit`، `resolveCostBasis`، `valueStockAt`، `expenseKindForStage`،
// `monthlyDepreciation` (کارت ۰۲ — هیچ فرمول استهلاک این‌جا دوباره نوشته نشده).
//
// ⚠️ استثنای عمدی: مسیرهای **تأیید** (`.../confirm/route.ts`) و مسیر ساخت دارایی
// (`app/api/assets/route.ts` POST) هیچ تابع لایهٔ `lib` جدایی ندارند — منطقشان مستقیم
// داخل route handler نوشته شده و `confirmedAt: new Date()` / پرداخت دارایی همه‌جا
// «همین لحظه» را هاردکد می‌کنند. این فیکسچر همهٔ اسناد را در یک **فصل جلالی گذشته**
// می‌سازد، پس آن تراکنش‌ها این‌جا دستی‌اند ولی **بند‌به‌بند** از روی همان route handler
// بازنویسی شده‌اند — با `confirmedAt`/`StockMove.createdAt`/`paidAt` جایگزین‌شده به
// تاریخ دلخواه به‌جای `now()`. هر جا این اتفاق افتاده با 🔁 علامت زده شده است. هیچ
// فرمول/مبلغ بازنویسی نشده، فقط زمان رویداد.
//
// 🔴 تلهٔ شناخته‌شدهٔ نسل قبلی (کارت ۱۴ خودش): نسخهٔ اولیهٔ فیکسچر فاز ۱۷
// `purchaseUnitCost: 0` را روی اقلام فروش/مرجوعی هاردکد کرده بود و همین ارزش‌گذاری
// انتهای دوره را صفر می‌کرد (کارت 13g آن را با `resolveCostBasis` اصلاح کرد). این
// فیکسچر از روز اول همان راه‌حل را می‌گیرد — `resolveCostBasis` روی اسنپ‌شات واقعی
// `currentUnitCost`/`purchasePrice`، هیچ‌جا لیترال `0`.
import bcrypt from 'bcryptjs'
import { PrismaPg } from '@prisma/adapter-pg'
import { PrismaClient, Role } from '@prisma/bazaar-client'
import { normalizePersianText } from '@atlas/persian-text'

// ─── منطق واقعی اپ — همه مستقیماً از apps/bazaar/lib (نه بازنویسی) ──────────────────
import { jalaliQuarterRange } from '../../../../../../apps/bazaar/lib/periods/jalali-quarter'
import { computePurchaseItems, type PurchaseItemInput } from '../../../../../../apps/bazaar/lib/purchasing/compute-items'
import { replaceExpenseLines } from '../../../../../../apps/bazaar/lib/costing/expense-lines'
import { expenseKindForStage } from '../../../../../../apps/bazaar/lib/costing/expense-stage'
import { openCreditForInvoice, type PrePayment } from '../../../../../../apps/bazaar/lib/capital/credit-moves'
import { buildProductionInputs } from '../../../../../../apps/bazaar/lib/production/build-inputs'
import { recomputeProductionCost } from '../../../../../../apps/bazaar/lib/production/recompute-production-cost'
import { computeReturnSplit } from '../../../../../../apps/bazaar/lib/returns/compute-return-split'
import { resolveCostBasis } from '../../../../../../apps/bazaar/lib/pricing/pricing-settings'
import { valueStockAt } from '../../../../../../apps/bazaar/lib/inventory/valuation'
import { assertPeriodOpen, ClosedPeriodError } from '../../../../../../apps/bazaar/lib/periods/closed-period-guard'
import { monthlyDepreciation, type DepreciableAsset } from '../../../../../../apps/bazaar/lib/assets/depreciation-schedule'
// کارت ۱۶ — همان مرز خواندن مبلغ که phase17-verify-fixture.ts می‌گیرد (کامنت آن‌جا):
// این فیکسچر کلاینت خودش را جدا می‌سازد، پس باید applyMoneyExtension را خودش بگیرد.
import { applyMoneyExtension, type Tx } from '../../../../../../apps/bazaar/lib/db'
import { sumRial } from '../../../../../../apps/bazaar/lib/money/decimal'

// ═══════════════════════════════════════════════════════════════════════════════
// ۰ — نگهبان دیتابیس: کارت ۱۴ («به bazaar_db و bazaar_phase17_verify دست نزن») اینجا
//     به کد تبدیل می‌شود، نه فقط به یک جملهٔ راهنما در مستند.
// ═══════════════════════════════════════════════════════════════════════════════
const REQUIRED_DB_NAME = 'bazaar_phase21_verify'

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
        '   این اسکریپت فقط روی دیتابیس تستی phase21-verify اجازهٔ نوشتن دارد — bazaar_db و ' +
        'bazaar_phase17_verify دست‌نخورده می‌مانند.',
    )
    process.exit(1)
  }
  return url
}

const DATABASE_URL = assertSafeDatabaseUrl()
const adapter = new PrismaPg({ connectionString: DATABASE_URL })
const db = applyMoneyExtension(new PrismaClient({ adapter }))

// ═══════════════════════════════════════════════════════════════════════════════
// ۱ — فصل هدف: ۱۴۰۵ فصل ۲ (تیر–شهریور). روی این ایستگاه امروز (پاییز ۱۴۰۵) این فصل
//     کاملاً در گذشته است — بر خلاف نسخهٔ قبلی، این‌جا در زمان اجرا هم بررسی می‌شود
//     (بهبود نسبت به فیکسچر فاز ۱۷: آن یکی فقط در کامنت ثبت کرده بود که فصل گذشته
//     است، بدون گارد — یک اجرای آینده روی همان کد می‌توانست بی‌صدا فصل را به آینده
//     ببرد و preflightهای کارت‌های ۱۵–۱۸ را بی‌معنا کند).
// ═══════════════════════════════════════════════════════════════════════════════
const TARGET = { jalaliYear: 1405, quarter: 2 } as const
const targetRange = jalaliQuarterRange(TARGET.jalaliYear, TARGET.quarter)

if (targetRange.endDate.getTime() >= Date.now()) {
  console.error(
    `🔴 فصل هدف (۱۴۰۵ ف${TARGET.quarter}) هنوز تمام نشده [پایان=${targetRange.endDate.toISOString()}] — ` +
      'این فیکسچر روی یک فصل کاملاً گذشته طراحی شده؛ TARGET را در فایل جلو ببرید.',
  )
  process.exit(1)
}

const DEV_PASSWORD = 'Phase21Verify#1405'

// تاریخ‌های دستی — همه داخل محدودهٔ فصل هدف، دست‌چین‌شده تا با هم تداخل نکنند (خرید
// پیش از تولید، تولید پیش از فروش، فروش پیش از مرجوعی).
const D = {
  purchaseAInvoiceDate: new Date('2026-07-05T08:00:00.000Z'),
  purchaseAConfirmedAt: new Date('2026-07-06T08:00:00.000Z'),
  paymentAPaidAt: new Date('2026-07-05T09:00:00.000Z'),
  asset3PaidAt: new Date('2026-07-10T09:00:00.000Z'),
  productionAProducedAt: new Date('2026-07-15T08:00:00.000Z'),
  productionAConfirmedAt: new Date('2026-07-16T08:00:00.000Z'),
  periodExpenseOccurredAt: new Date('2026-08-01T08:00:00.000Z'),
  invoiceAConfirmedAt: new Date('2026-07-25T08:00:00.000Z'),
  returnAConfirmedAt: new Date('2026-07-27T08:00:00.000Z'),
  purchaseBInvoiceDate: new Date('2026-07-08T08:00:00.000Z'),
  purchaseBConfirmedAt: new Date('2026-07-09T08:00:00.000Z'),
  invoiceBConfirmedAt: new Date('2026-07-20T08:00:00.000Z'),
  purchaseCInvoiceDate: new Date('2026-07-08T08:00:00.000Z'),
  purchaseCConfirmedAt: new Date('2026-07-09T08:00:00.000Z'),
  invoiceCConfirmedAt: new Date('2026-07-20T08:00:00.000Z'),
}

for (const [label, d] of Object.entries(D)) {
  if (d < targetRange.startDate || d > targetRange.endDate) {
    throw new Error(`تاریخ ${label} خارج از بازهٔ فصل هدف است — اسکریپت را اصلاح کن`)
  }
}

// دارایی‌های ثابت سازمان A و C عمداً خارج از فصل هدف اکتساب شده‌اند (ماه‌های جلالی
// شروع استهلاکشان ۱۴۰۵/۱ است، پیش از فصل هدف) — فقط acquiredAt باید واقع‌بینانه
// *پیش از* depreciationStart باشد؛ هیچ محدودیت دیتابیسی این را نمی‌سنجد ولی یک
// فیکسچر که تاریخ اکتساب را بعد از شروع استهلاک می‌گذارد خودش گیج‌کننده است.
const ASSET1_ACQUIRED_AT = new Date('2026-02-01T08:00:00.000Z') // پیش از ۱۴۰۵/۱
const ASSET3_ACQUIRED_AT = new Date('2026-07-10T08:00:00.000Z') // تیر ۱۴۰۵ — شروع استهلاک پیش‌فرض ماه بعد (مرداد)

// ═══════════════════════════════════════════════════════════════════════════════
// ۲ — 🔁 بازنویسیِ بند‌به‌بندِ apps/bazaar/lib/inventory/apply-stock-move.ts با یک
//     اضافه: createdAt قابل‌تنظیم (تابع واقعی چنین پارامتری ندارد و نمی‌تواند داشته
//     باشد — ستون @default(now()) در خودِ tx.stockMove.create پر می‌شود).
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
      importBatchId: null,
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
// ۳ — سازمان‌ها، کاربران، کاتالوگ پایه، ذی‌نفعان — همه idempotent (upsert).
// ═══════════════════════════════════════════════════════════════════════════════
async function ensureOrgA() {
  const org = await db.organization.upsert({
    where: { slug: 'phase21-verify-a' },
    update: { featureCapital: true, featureFixedAssets: true },
    create: {
      name: 'آوین آزمایشی — فیکسچر فاز ۲۱ (A)',
      slug: 'phase21-verify-a',
      featureCapital: true, // ≥۲ ذی‌نفع فعال ⟹ دفتر سرمایه لازم است
      featureFixedAssets: true, // org A باید به COVERED/PARTIAL برسد، نه NO_ASSET_REGISTER
    },
  })

  const passwordHash = await bcrypt.hash(DEV_PASSWORD, 10)
  const superAdmin = await db.user.upsert({
    where: { email: 'super-admin@phase21.verify.local' },
    update: { role: Role.SUPER_ADMIN, organizationId: org.id, isActive: true, password: passwordHash },
    create: {
      email: 'super-admin@phase21.verify.local',
      name: 'سوپر ادمین فیکسچر فاز ۲۱',
      password: passwordHash,
      role: Role.SUPER_ADMIN,
      organizationId: org.id,
      isActive: true,
    },
  })
  const admin = await db.user.upsert({
    where: { email: 'admin@phase21.verify.local' },
    update: { role: Role.ADMIN, organizationId: org.id, isActive: true, password: passwordHash },
    create: {
      email: 'admin@phase21.verify.local',
      name: 'ادمین فیکسچر فاز ۲۱',
      password: passwordHash,
      role: Role.ADMIN,
      organizationId: org.id,
      isActive: true,
    },
  })
  await db.user.upsert({
    where: { email: 'operator@phase21.verify.local' },
    update: { role: Role.OPERATOR, organizationId: org.id, isActive: true, password: passwordHash },
    create: {
      email: 'operator@phase21.verify.local',
      name: 'اپراتور فیکسچر فاز ۲۱',
      password: passwordHash,
      role: Role.OPERATOR,
      organizationId: org.id,
      isActive: true,
    },
  })

  // ق۳ پک فاز ۱۷ (اعتبارسنجی): Σ managementSharePercent شرکای فعال + capitalSharePercent === ۱۰۰
  const partner1 = await db.stakeholder.upsert({
    where: { organizationId_name: { organizationId: org.id, name: 'شریک یک (فیکسچر ف۲۱)' } },
    update: { isActive: true, managementSharePercent: 60, userId: superAdmin.id },
    create: {
      organizationId: org.id,
      name: 'شریک یک (فیکسچر ف۲۱)',
      kind: 'PARTNER',
      managementSharePercent: 60,
      userId: superAdmin.id,
      isActive: true,
    },
  })
  const partner2 = await db.stakeholder.upsert({
    where: { organizationId_name: { organizationId: org.id, name: 'شریک دو (فیکسچر ف۲۱)' } },
    update: { isActive: true, managementSharePercent: 40 },
    create: {
      organizationId: org.id,
      name: 'شریک دو (فیکسچر ف۲۱)',
      kind: 'PARTNER',
      managementSharePercent: 40,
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
    where: { organizationId_slug: { organizationId: org.id, slug: 'verify21-dairy' } },
    update: {},
    create: {
      organizationId: org.id,
      name: 'لبنیات آزمایشی (فیکسچر ف۲۱)',
      slug: 'verify21-dairy',
      skuPrefix: 'VF21A',
      numericCode: 91,
    },
  })
  const supplier = await db.supplier.upsert({
    where: { organizationId_name: { organizationId: org.id, name: 'تأمین‌کنندهٔ آزمایشی ف۲۱ (A)' } },
    update: {},
    create: { organizationId: org.id, name: 'تأمین‌کنندهٔ آزمایشی ف۲۱ (A)' },
  })

  const productA = await db.product.upsert({
    where: { organizationId_sku: { organizationId: org.id, sku: 'VF21A-00001' } },
    update: {},
    create: {
      organizationId: org.id,
      name: 'کرهٔ فلهٔ آزمایشی (فیکسچر ف۲۱)',
      nameNormalized: normalizePersianText('کرهٔ فلهٔ آزمایشی (فیکسچر ف۲۱)'),
      sku: 'VF21A-00001',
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
    where: { organizationId_sku: { organizationId: org.id, sku: 'VF21A-00002' } },
    update: {},
    create: {
      organizationId: org.id,
      name: 'روغن زرد بسته‌بندی‌شدهٔ آزمایشی (فیکسچر ف۲۱)',
      nameNormalized: normalizePersianText('روغن زرد بسته‌بندی‌شدهٔ آزمایشی (فیکسچر ف۲۱)'),
      sku: 'VF21A-00002',
      skuSeq: 2,
      unit: 'کیلوگرم',
      categoryId: category.id,
      supplierId: supplier.id,
      trackInventory: true,
      stockQty: 0,
      noBarcode: true,
    },
  })

  const assetGroup = await db.assetGroup.upsert({
    where: { organizationId_name: { organizationId: org.id, name: 'تجهیزات انبار (فیکسچر ف۲۱)' } },
    update: {},
    create: {
      organizationId: org.id,
      name: 'تجهیزات انبار (فیکسچر ف۲۱)',
      defaultMethod: 'STRAIGHT_LINE',
      defaultUsefulLifeYears: 5,
    },
  })

  return { org, superAdmin, admin, partner1, partner2, category, supplier, productA, productB, assetGroup }
}

async function ensureOrgB() {
  const org = await db.organization.upsert({
    where: { slug: 'phase21-verify-b' },
    update: { featureCapital: false, featureFixedAssets: false },
    create: {
      name: 'نمونهٔ بدون دفتر دارایی — فیکسچر فاز ۲۱ (B)',
      slug: 'phase21-verify-b',
      featureCapital: false,
      featureFixedAssets: false, // ⟹ NO_ASSET_REGISTER
    },
  })

  const passwordHash = await bcrypt.hash(DEV_PASSWORD, 10)
  const admin = await db.user.upsert({
    where: { email: 'admin-b@phase21.verify.local' },
    update: { role: Role.ADMIN, organizationId: org.id, isActive: true, password: passwordHash },
    create: {
      email: 'admin-b@phase21.verify.local',
      name: 'ادمین ب فیکسچر فاز ۲۱',
      password: passwordHash,
      role: Role.ADMIN,
      organizationId: org.id,
      isActive: true,
    },
  })

  const category = await db.category.upsert({
    where: { organizationId_slug: { organizationId: org.id, slug: 'verify21-stationery' } },
    update: {},
    create: {
      organizationId: org.id,
      name: 'لوازم‌التحریر آزمایشی (فیکسچر ف۲۱ ب)',
      slug: 'verify21-stationery',
      skuPrefix: 'VF21B',
      numericCode: 91,
    },
  })
  const supplier = await db.supplier.upsert({
    where: { organizationId_name: { organizationId: org.id, name: 'تأمین‌کنندهٔ آزمایشی ف۲۱ (B)' } },
    update: {},
    create: { organizationId: org.id, name: 'تأمین‌کنندهٔ آزمایشی ف۲۱ (B)' },
  })
  const product = await db.product.upsert({
    where: { organizationId_sku: { organizationId: org.id, sku: 'VF21B-00001' } },
    update: {},
    create: {
      organizationId: org.id,
      name: 'دفتر یادداشت آزمایشی (فیکسچر ف۲۱ ب)',
      nameNormalized: normalizePersianText('دفتر یادداشت آزمایشی (فیکسچر ف۲۱ ب)'),
      sku: 'VF21B-00001',
      skuSeq: 1,
      unit: 'عدد',
      categoryId: category.id,
      supplierId: supplier.id,
      trackInventory: true,
      stockQty: 0,
      noBarcode: true,
    },
  })

  return { org, admin, supplier, product }
}

async function ensureOrgC() {
  const org = await db.organization.upsert({
    where: { slug: 'phase21-verify-c' },
    update: { featureCapital: false, featureFixedAssets: true },
    create: {
      name: 'نمونهٔ دفتر دارایی ناقص — فیکسچر فاز ۲۱ (C)',
      slug: 'phase21-verify-c',
      featureCapital: false,
      featureFixedAssets: true, // ⟹ PARTIAL وقتی فقط یک ماه از فصل اجرا شود
    },
  })

  const passwordHash = await bcrypt.hash(DEV_PASSWORD, 10)
  const admin = await db.user.upsert({
    where: { email: 'admin-c@phase21.verify.local' },
    update: { role: Role.ADMIN, organizationId: org.id, isActive: true, password: passwordHash },
    create: {
      email: 'admin-c@phase21.verify.local',
      name: 'ادمین ج فیکسچر فاز ۲۱',
      password: passwordHash,
      role: Role.ADMIN,
      organizationId: org.id,
      isActive: true,
    },
  })

  const category = await db.category.upsert({
    where: { organizationId_slug: { organizationId: org.id, slug: 'verify21-tools' } },
    update: {},
    create: {
      organizationId: org.id,
      name: 'ابزار آزمایشی (فیکسچر ف۲۱ ج)',
      slug: 'verify21-tools',
      skuPrefix: 'VF21C',
      numericCode: 91,
    },
  })
  const supplier = await db.supplier.upsert({
    where: { organizationId_name: { organizationId: org.id, name: 'تأمین‌کنندهٔ آزمایشی ف۲۱ (C)' } },
    update: {},
    create: { organizationId: org.id, name: 'تأمین‌کنندهٔ آزمایشی ف۲۱ (C)' },
  })
  const product = await db.product.upsert({
    where: { organizationId_sku: { organizationId: org.id, sku: 'VF21C-00001' } },
    update: {},
    create: {
      organizationId: org.id,
      name: 'چسب نواری آزمایشی (فیکسچر ف۲۱ ج)',
      nameNormalized: normalizePersianText('چسب نواری آزمایشی (فیکسچر ف۲۱ ج)'),
      sku: 'VF21C-00001',
      skuSeq: 1,
      unit: 'عدد',
      categoryId: category.id,
      supplierId: supplier.id,
      trackInventory: true,
      stockQty: 0,
      noBarcode: true,
    },
  })

  return { org, admin, supplier, product }
}

// ═══════════════════════════════════════════════════════════════════════════════
// ۴ — اسناد مالی سازمان A: خرید (PRODUCT_COST سرشکن)، تولید، هزینهٔ دوره، فروش،
//     مرجوعی، و سه دارایی ثابت — فقط یک‌بار ساخته می‌شوند (idempotent روی VF21A-PI-1).
// ═══════════════════════════════════════════════════════════════════════════════
async function buildOrgADocuments(ctx: Awaited<ReturnType<typeof ensureOrgA>>) {
  const { org, admin, partner1, partner2, productA, productB, assetGroup } = ctx

  const already = await db.purchaseInvoice.findFirst({
    where: { organizationId: org.id, number: 'VF21A-PI-1' },
    select: { id: true },
  })
  if (already) {
    console.log('ℹ️  اسناد سازمان A از اجرای قبلی موجودند — بدون تغییر رد شد (idempotent).')
    return
  }

  // ─── خرید: تأییدشده، داخل فصل هدف، هزینهٔ حمل سرشکن‌شده (PRODUCT_COST) و پرداخت
  //     نقدی جزئی یک شریک (⟹ CapitalMove از نوع CONTRIBUTION سر تأیید) ─────────────
  //
  // 🔁 ایجاد پیش‌نویس: بازنویسی apps/bazaar/app/api/purchase-invoices/route.ts POST.
  const purchaseA = await db.$transaction(async (tx) => {
    const itemInput: PurchaseItemInput = { productId: productA.id, qty: 100, factor: 1, unitPrice: 100_000 }
    const computed = computePurchaseItems([itemInput], 0)
    if ('error' in computed) throw new Error(computed.error)

    const created = await tx.purchaseInvoice.create({
      data: {
        organizationId: org.id,
        supplierId: ctx.supplier.id,
        number: 'VF21A-PI-1',
        invoiceDate: D.purchaseAInvoiceDate,
        subtotal: computed.subtotal,
        discount: computed.discount,
        total: computed.total,
        status: 'DRAFT',
        createdById: admin.id,
        items: { create: computed.items },
      },
      select: { id: true },
    })

    await replaceExpenseLines(tx, {
      organizationId: org.id,
      source: { kind: 'PURCHASE_INVOICE', purchaseInvoiceId: created.id },
      lines: [{ categoryName: 'حمل ورودی (فیکسچر ف۲۱)', categoryStage: 'PURCHASE', amount: 500_000, title: 'حمل ورودی' }],
      occurredAt: D.purchaseAInvoiceDate,
      createdById: admin.id,
    })

    const payment = await tx.paymentOut.create({
      data: {
        organizationId: org.id,
        purchaseInvoiceId: created.id,
        amount: 6_500_000,
        method: 'CASH',
        paidAt: D.paymentAPaidAt,
        paidByStakeholderId: partner1.id,
        createdById: admin.id,
      },
      select: { id: true, amount: true, paidAt: true, paidByStakeholderId: true },
    })

    return { id: created.id, payment }
  })

  // 🔁 تأیید: بازنویسی apps/bazaar/app/api/purchase-invoices/[id]/confirm/route.ts —
  //     confirmedAt/StockMove.createdAt جایگزین‌شده به D.purchaseAConfirmedAt.
  await db.$transaction(async (tx) => {
    const invoice = await tx.purchaseInvoice.findUniqueOrThrow({
      where: { id: purchaseA.id },
      include: { items: true },
    })
    await tx.purchaseInvoice.update({
      where: { id: invoice.id },
      data: { status: 'CONFIRMED', confirmedAt: D.purchaseAConfirmedAt },
    })

    for (const item of invoice.items) {
      await backdatedStockMove(tx, {
        organizationId: org.id,
        productId: item.productId,
        type: 'PURCHASE',
        qty: item.qty,
        unitCost: item.landedUnitCost,
        purchaseInvoiceId: invoice.id,
        note: `فاکتور خرید #${invoice.number} (فیکسچر ف۲۱)`,
        createdById: admin.id,
        createdAt: D.purchaseAConfirmedAt,
      })
      await tx.product.update({
        where: { id: item.productId },
        data: { purchasePrice: item.landedUnitCost, currentUnitCost: item.landedUnitCost },
      })
    }

    const prePayments: PrePayment[] = [purchaseA.payment]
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

  // ─── تولید: مصرف ۱۰۰ کیلو کره، اجرت PRODUCT_COST روی خودِ سند، خروجی ۷۰ کیلو روغن ─
  //
  // 🔁 ایجاد پیش‌نویس: بازنویسی apps/bazaar/app/api/production-orders/route.ts POST.
  const productionA = await db.$transaction(async (tx) => {
    const built = await buildProductionInputs(tx, {
      organizationId: org.id,
      inputs: [{ productId: productA.id, qty: 100 }],
    })
    const created = await tx.productionOrder.create({
      data: {
        organizationId: org.id,
        outputProductId: productB.id,
        outputQty: 70,
        producedAt: D.productionAProducedAt,
        status: 'DRAFT',
        createdById: admin.id,
        inputs: { create: built.rows },
      },
      select: { id: true },
    })

    await replaceExpenseLines(tx, {
      organizationId: org.id,
      source: { kind: 'PRODUCTION_ORDER', productionOrderId: created.id },
      lines: [{ categoryName: 'اجرت تولید (فیکسچر ف۲۱)', categoryStage: 'PRODUCTION', amount: 2_000_000, title: 'اجرت تولید' }],
      occurredAt: D.productionAProducedAt,
      createdById: admin.id,
    })

    await recomputeProductionCost(tx, created.id)
    return created.id
  })

  // 🔁 تأیید: بازنویسی apps/bazaar/app/api/production-orders/[id]/confirm/route.ts.
  await db.$transaction(async (tx) => {
    const order = await tx.productionOrder.findUniqueOrThrow({
      where: { id: productionA },
      include: { inputs: true },
    })
    await tx.productionOrder.update({
      where: { id: order.id },
      data: { status: 'CONFIRMED', confirmedAt: D.productionAConfirmedAt },
    })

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
        note: `مصرف در تولید — سند ${order.id.slice(0, 8)} (فیکسچر ف۲۱)`,
        createdById: admin.id,
        createdAt: D.productionAConfirmedAt,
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
      note: `تولید — سند ${order.id.slice(0, 8)} (فیکسچر ف۲۱)`,
      createdById: admin.id,
      createdAt: D.productionAConfirmedAt,
    })
    await tx.product.update({
      where: { id: order.outputProductId },
      data: { currentUnitCost: cost.outputUnitCost },
    })
  })

  // ─── هزینهٔ دورهٔ مستقل (PERIOD_COST) — kind از expenseKindForStage('OVERHEAD')،
  //     هرگز لیترال، تا تناظر stage↔kind هیچ‌وقت دستی نوشته نشود ──────────────────
  await db.$transaction(async (tx) => {
    const category = await tx.expenseCategory.upsert({
      where: { organizationId_name: { organizationId: org.id, name: 'اجارهٔ انبار (فیکسچر ف۲۱)' } },
      update: {},
      create: {
        organizationId: org.id,
        name: 'اجارهٔ انبار (فیکسچر ف۲۱)',
        stage: 'OVERHEAD',
        kind: expenseKindForStage('OVERHEAD'),
      },
    })
    await tx.expenseDoc.create({
      data: {
        organizationId: org.id,
        expenseCategoryId: category.id,
        title: 'اجارهٔ انبار فصل هدف (فیکسچر ف۲۱)',
        amount: 3_000_000,
        occurredAt: D.periodExpenseOccurredAt,
        createdById: admin.id,
      },
    })
  })

  // ─── فروش POS (تأییدشده): ۲۰ کیلو روغن زرد ──────────────────────────────────────
  //
  // 🔁 ساده‌شدهٔ apps/bazaar/app/api/invoices/route.ts POST — فقط شکل سند و حرکت
  // انبار (SALE) حفظ شده. purchaseUnitCost از resolveCostBasis، نه لیترال ۰
  // (تلهٔ کارت ۱۴ — بالا توضیح داده شده).
  const invoiceAId = await db.$transaction(async (tx) => {
    const qty = 20
    const unitPrice = 250_000
    const lineTotal = qty * unitPrice
    const productBFresh = await tx.product.findUniqueOrThrow({
      where: { id: productB.id },
      select: { currentUnitCost: true, purchasePrice: true },
    })
    const productBCost = resolveCostBasis(productBFresh) ?? 0
    const invoice = await tx.invoice.create({
      data: {
        organizationId: org.id,
        number: 'VF21A-INV-1',
        status: 'CONFIRMED',
        subtotal: lineTotal,
        discount: 0,
        total: lineTotal,
        createdById: admin.id,
        confirmedAt: D.invoiceAConfirmedAt,
        customerAmount: lineTotal,
        items: {
          create: [
            {
              productId: productB.id,
              productName: 'روغن زرد بسته‌بندی‌شدهٔ آزمایشی (فیکسچر ف۲۱)',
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
        createdAt: D.invoiceAConfirmedAt,
      })
    }
    return invoice.id
  })

  // ─── مرجوعی (تأییدشده): ۵ از همان ۲۰ کیلو ───────────────────────────────────────
  await db.$transaction(async (tx) => {
    const invoice = await tx.invoice.findUniqueOrThrow({ where: { id: invoiceAId }, include: { items: true } })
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
      false,
    )

    const ret = await tx.salesReturn.create({
      data: {
        organizationId: org.id,
        number: 'VF21A-RET-1',
        invoiceId: invoice.id,
        status: 'CONFIRMED',
        refundCustomer: split.refundCustomer,
        refundSponsor: split.refundSponsor,
        reversedDiscount: split.reversedDiscount,
        eligibleAmount: split.eligibleAmount,
        totalAmount: split.totalAmount,
        createdById: admin.id,
        confirmedAt: D.returnAConfirmedAt,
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
        createdAt: D.returnAConfirmedAt,
      })
    }
  })

  // ─── سه دارایی ثابت — ق۱ پک فاز ۲۱: مستقل از فاکتور خرید، هیچ StockMove/Product/
  //     PurchaseInvoiceItem نمی‌سازند. ساخت دارایی هیچ تابع lib جدایی ندارد (منطق
  //     مستقیم داخل app/api/assets/route.ts POST است) — این‌جا همان تراکنش عیناً
  //     بازنویسی شده، شاملِ شاخهٔ پرداخت با ذی‌نفع و CapitalMove (ق۲ پک) ──────────
  async function createAsset(input: {
    name: string
    code: string
    cost: number
    salvageValue: number
    method: 'STRAIGHT_LINE' | 'DECLINING_BALANCE'
    usefulLifeYears: number | null
    annualRatePercent: number | null
    priorAccumulatedDepreciation: number
    depreciationStartJalaliYear: number
    depreciationStartJalaliMonth: number
    acquiredAt: Date
    payment?: { amount: number; paidAt: Date; stakeholderId: string | null }
  }) {
    return db.$transaction(async (tx) => {
      const created = await tx.fixedAsset.create({
        data: {
          organizationId: org.id,
          assetGroupId: assetGroup.id,
          name: input.name,
          code: input.code,
          acquiredAt: input.acquiredAt,
          cost: input.cost,
          salvageValue: input.salvageValue,
          method: input.method,
          usefulLifeYears: input.usefulLifeYears,
          annualRatePercent: input.annualRatePercent,
          depreciationStartJalaliYear: input.depreciationStartJalaliYear,
          depreciationStartJalaliMonth: input.depreciationStartJalaliMonth,
          priorAccumulatedDepreciation: input.priorAccumulatedDepreciation,
          note: 'فیکسچر فاز ۲۱ — کارت ۱۴',
          createdById: admin.id,
        },
      })

      if (input.payment) {
        // 🔁 بازنویسی بند‌به‌بند app/api/assets/route.ts POST (شاخهٔ پرداخت‌ها) —
        //     با paidAt جایگزین‌شده به تاریخ دلخواه به‌جای `now()`.
        await assertPeriodOpen(tx, org.id, input.payment.paidAt)
        const paymentOut = await tx.paymentOut.create({
          data: {
            organizationId: org.id,
            fixedAssetId: created.id,
            amount: input.payment.amount,
            method: 'CASH',
            paidAt: input.payment.paidAt,
            paidByStakeholderId: input.payment.stakeholderId,
            createdById: admin.id,
          },
        })
        if (input.payment.stakeholderId) {
          await tx.capitalMove.create({
            data: {
              organizationId: org.id,
              stakeholderId: input.payment.stakeholderId,
              kind: 'CONTRIBUTION',
              amount: input.payment.amount,
              occurredAt: input.payment.paidAt,
              paymentOutId: paymentOut.id,
              createdById: admin.id,
            },
          })
        }
      }

      return created
    })
  }

  // دارایی ۱ — STRAIGHT_LINE ساده، شروع استهلاک پیش از فصل هدف (۱۴۰۵/۱)، بدون پرداخت
  // ذی‌نفع (از صندوق شرکت).
  await createAsset({
    name: 'یخچال صنعتی (فیکسچر ف۲۱ — خط مستقیم)',
    code: 'FA21A-001',
    cost: 360_000_000,
    salvageValue: 0,
    method: 'STRAIGHT_LINE',
    usefulLifeYears: 3,
    annualRatePercent: null,
    priorAccumulatedDepreciation: 0,
    depreciationStartJalaliYear: 1405,
    depreciationStartJalaliMonth: 1,
    acquiredAt: ASSET1_ACQUIRED_AT,
  })

  // دارایی ۲ — DECLINING_BALANCE، همان ماه شروع، بدون پرداخت ذی‌نفع.
  await createAsset({
    name: 'وانت توزیع (فیکسچر ف۲۱ — نزولی)',
    code: 'FA21A-002',
    cost: 200_000_000,
    salvageValue: 20_000_000,
    method: 'DECLINING_BALANCE',
    usefulLifeYears: null,
    annualRatePercent: 20,
    priorAccumulatedDepreciation: 0,
    depreciationStartJalaliYear: 1405,
    depreciationStartJalaliMonth: 1,
    acquiredAt: ASSET1_ACQUIRED_AT,
  })

  // دارایی ۳ — priorAccumulatedDepreciation غیرصفر + شروع استهلاک *داخل* فصل هدف
  // (مرداد ۱۴۰۵، ماه دوم فصل) + پرداخت توسط شریک دو (⟹ CapitalMove CONTRIBUTION، ق۲ پک).
  await createAsset({
    name: 'دستگاه بسته‌بندی (فیکسچر ف۲۱ — با استهلاک قبلی)',
    code: 'FA21A-003',
    cost: 150_000_000,
    salvageValue: 0,
    method: 'STRAIGHT_LINE',
    usefulLifeYears: 2,
    annualRatePercent: null,
    priorAccumulatedDepreciation: 30_000_000,
    depreciationStartJalaliYear: 1405,
    depreciationStartJalaliMonth: 5, // مرداد — داخل فصل هدف (تیر-مرداد-شهریور)
    acquiredAt: ASSET3_ACQUIRED_AT,
    payment: { amount: 150_000_000, paidAt: D.asset3PaidAt, stakeholderId: partner2.id },
  })

  console.log('✅ اسناد مالی و دفتر دارایی سازمان A ساخته شدند.')
}

// ═══════════════════════════════════════════════════════════════════════════════
// ۵ — سازمان B: featureFixedAssets خاموش، صفر دارایی، فقط یک خرید+فروش تا ارزش‌گذاری
//     انتهای دوره معنا داشته باشد ⟹ NO_ASSET_REGISTER.
// ═══════════════════════════════════════════════════════════════════════════════
async function buildOrgBDocuments(ctx: Awaited<ReturnType<typeof ensureOrgB>>) {
  const { org, admin, supplier, product } = ctx
  const already = await db.purchaseInvoice.findFirst({
    where: { organizationId: org.id, number: 'VF21B-PI-1' },
    select: { id: true },
  })
  if (already) {
    console.log('ℹ️  اسناد سازمان B از اجرای قبلی موجودند — بدون تغییر رد شد (idempotent).')
    return
  }

  await db.$transaction(async (tx) => {
    const itemInput: PurchaseItemInput = { productId: product.id, qty: 40, factor: 1, unitPrice: 80_000 }
    const computed = computePurchaseItems([itemInput], 0)
    if ('error' in computed) throw new Error(computed.error)

    const created = await tx.purchaseInvoice.create({
      data: {
        organizationId: org.id,
        supplierId: supplier.id,
        number: 'VF21B-PI-1',
        invoiceDate: D.purchaseBInvoiceDate,
        subtotal: computed.subtotal,
        discount: computed.discount,
        total: computed.total,
        status: 'CONFIRMED',
        confirmedAt: D.purchaseBConfirmedAt,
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
        note: `فاکتور خرید #${created.number} (فیکسچر ف۲۱ ب)`,
        createdById: admin.id,
        createdAt: D.purchaseBConfirmedAt,
      })
      await tx.product.update({
        where: { id: item.productId },
        data: { purchasePrice: item.landedUnitCost, currentUnitCost: item.landedUnitCost },
      })
    }

    // featureCapital=false روی این سازمان ⟹ هیچ CapitalMove ساخته نمی‌شود (prePayments خالی).
    await openCreditForInvoice(tx, {
      organizationId: org.id,
      purchaseInvoiceId: created.id,
      total: created.total,
      invoiceDate: created.invoiceDate,
      createdById: admin.id,
      featureCapital: false,
      prePayments: [],
    })
  })

  await db.$transaction(async (tx) => {
    const qty = 10
    const unitPrice = 200_000
    const lineTotal = qty * unitPrice
    const fresh = await tx.product.findUniqueOrThrow({
      where: { id: product.id },
      select: { currentUnitCost: true, purchasePrice: true },
    })
    const cost = resolveCostBasis(fresh) ?? 0
    const invoice = await tx.invoice.create({
      data: {
        organizationId: org.id,
        number: 'VF21B-INV-1',
        status: 'CONFIRMED',
        subtotal: lineTotal,
        discount: 0,
        total: lineTotal,
        createdById: admin.id,
        confirmedAt: D.invoiceBConfirmedAt,
        customerAmount: lineTotal,
        items: {
          create: [
            {
              productId: product.id,
              productName: 'دفتر یادداشت آزمایشی (فیکسچر ف۲۱ ب)',
              unitPrice,
              qty,
              lineTotal,
              supplierId: supplier.id,
              purchaseUnitCost: cost,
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
        createdAt: D.invoiceBConfirmedAt,
      })
    }
  })

  console.log('✅ اسناد سازمان B ساخته شدند (صفر دارایی ثابت).')
}

// ═══════════════════════════════════════════════════════════════════════════════
// ۶ — سازمان C: featureFixedAssets روشن، یک دارایی که هر سه ماه فصل هدف را بدهکار
//     است، فقط یک خرید+فروش ⟹ وقتی کارت‌های ۱۵–۱۸ فقط یک ماه را اجرا کنند، PARTIAL.
// ═══════════════════════════════════════════════════════════════════════════════
async function buildOrgCDocuments(ctx: Awaited<ReturnType<typeof ensureOrgC>>) {
  const { org, admin, supplier, product } = ctx
  const already = await db.purchaseInvoice.findFirst({
    where: { organizationId: org.id, number: 'VF21C-PI-1' },
    select: { id: true },
  })
  if (already) {
    console.log('ℹ️  اسناد سازمان C از اجرای قبلی موجودند — بدون تغییر رد شد (idempotent).')
    return
  }

  await db.$transaction(async (tx) => {
    const itemInput: PurchaseItemInput = { productId: product.id, qty: 60, factor: 1, unitPrice: 50_000 }
    const computed = computePurchaseItems([itemInput], 0)
    if ('error' in computed) throw new Error(computed.error)

    const created = await tx.purchaseInvoice.create({
      data: {
        organizationId: org.id,
        supplierId: supplier.id,
        number: 'VF21C-PI-1',
        invoiceDate: D.purchaseCInvoiceDate,
        subtotal: computed.subtotal,
        discount: computed.discount,
        total: computed.total,
        status: 'CONFIRMED',
        confirmedAt: D.purchaseCConfirmedAt,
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
        note: `فاکتور خرید #${created.number} (فیکسچر ف۲۱ ج)`,
        createdById: admin.id,
        createdAt: D.purchaseCConfirmedAt,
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
      featureCapital: false,
      prePayments: [],
    })
  })

  await db.$transaction(async (tx) => {
    const qty = 15
    const unitPrice = 120_000
    const lineTotal = qty * unitPrice
    const fresh = await tx.product.findUniqueOrThrow({
      where: { id: product.id },
      select: { currentUnitCost: true, purchasePrice: true },
    })
    const cost = resolveCostBasis(fresh) ?? 0
    const invoice = await tx.invoice.create({
      data: {
        organizationId: org.id,
        number: 'VF21C-INV-1',
        status: 'CONFIRMED',
        subtotal: lineTotal,
        discount: 0,
        total: lineTotal,
        createdById: admin.id,
        confirmedAt: D.invoiceCConfirmedAt,
        customerAmount: lineTotal,
        items: {
          create: [
            {
              productId: product.id,
              productName: 'چسب نواری آزمایشی (فیکسچر ف۲۱ ج)',
              unitPrice,
              qty,
              lineTotal,
              supplierId: supplier.id,
              purchaseUnitCost: cost,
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
        createdAt: D.invoiceCConfirmedAt,
      })
    }
  })

  await db.fixedAsset.upsert({
    where: { organizationId_code: { organizationId: org.id, code: 'FA21C-001' } },
    update: {},
    create: {
      organizationId: org.id,
      name: 'ترازوی دیجیتال (فیکسچر ف۲۱ — ج)',
      code: 'FA21C-001',
      acquiredAt: ASSET1_ACQUIRED_AT,
      cost: 100_000_000,
      salvageValue: 0,
      method: 'STRAIGHT_LINE',
      usefulLifeYears: 5,
      depreciationStartJalaliYear: 1405,
      depreciationStartJalaliMonth: 1, // پیش از فصل هدف ⟹ هر سه ماه فصل هدف بدهکار استهلاکند
      priorAccumulatedDepreciation: 0,
      note: 'فیکسچر فاز ۲۱ — کارت ۱۴',
      createdById: admin.id,
    },
  })

  console.log('✅ اسناد و دفتر دارایی سازمان C ساخته شدند (یک دارایی، آمادهٔ PARTIAL).')
}

// ═══════════════════════════════════════════════════════════════════════════════
// ۷ — خلاصهٔ قابل‌چسباندن — همه از DB خوانده می‌شود، و استهلاک ماهانهٔ هر دارایی از
//     خودِ monthlyDepreciation (کارت ۰۲)، نه از یک عدد دستی.
// ═══════════════════════════════════════════════════════════════════════════════
function toDepreciable(asset: {
  cost: number
  salvageValue: number
  method: 'STRAIGHT_LINE' | 'DECLINING_BALANCE'
  usefulLifeYears: number | null
  annualRatePercent: number | null
  // ق۱۳ پک: ستون‌های DB حالا Int? هستند (NULL = «نه مشمول استهلاک»). این فیکسچر
  // هر چهار دارایی‌اش را با تاریخ شروع می‌سازد (createAsset بالا)، پس اینجا فقط
  // نوع DB را منعکس می‌کنیم و زیر، عیناً مرز `computeDepreciationRun`، باریک می‌کنیم.
  depreciationStartJalaliYear: number | null
  depreciationStartJalaliMonth: number | null
  priorAccumulatedDepreciation: number
}): DepreciableAsset {
  if (asset.depreciationStartJalaliYear === null || asset.depreciationStartJalaliMonth === null) {
    throw new Error('toDepreciable: فیکسچر فاز ۲۱ انتظار ندارد به دارایی «نه مشمول استهلاک» برسد')
  }
  return {
    cost: asset.cost,
    salvageValue: asset.salvageValue,
    method: asset.method,
    usefulLifeYears: asset.usefulLifeYears,
    annualRatePercent: asset.annualRatePercent,
    depreciationStartJalaliYear: asset.depreciationStartJalaliYear,
    depreciationStartJalaliMonth: asset.depreciationStartJalaliMonth,
    priorAccumulatedDepreciation: asset.priorAccumulatedDepreciation,
    disposedAtJalaliYear: null,
    disposedAtJalaliMonth: null,
  }
}

async function printSummary(orgAId: string, orgBId: string, orgCId: string) {
  const fmt = (d: Date) => d.toISOString()
  const months = [4, 5, 6] as const // تیر، مرداد، شهریور — سه ماه فصل هدف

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

  // کارت ۱۶ — §D پک: `aggregate`/`_sum` از نتیجهٔ extension عبور نمی‌کند، همیشه
  // `Prisma.Decimal` پس می‌دهد، نه number — همان نکتهٔ phase17-verify-fixture.ts.
  const purchasesValue = sumRial(purchasesAgg._sum.netAmount) + sumRial(purchasesAgg._sum.allocatedExpense)
  const productionConversion = sumRial(productionAgg._sum.amount)
  const periodExpenses = sumRial(periodCostAgg._sum.amount)
  const revenue =
    sumRial(confirmedInvoices._sum.customerAmount) +
    sumRial(confirmedInvoices._sum.sponsorAmount) -
    sumRial(confirmedReturns._sum.refundCustomer) -
    sumRial(confirmedReturns._sum.refundSponsor)
  const productionTotalCost = sumRial(productionTotalCostAgg._sum.totalCost)

  const orgAMoves = await db.stockMove.findMany({
    where: { organizationId: orgAId, createdAt: { lte: targetRange.endDate } },
    select: { productId: true, qty: true, unitCost: true, createdAt: true },
  })
  const orgAValuation = valueStockAt(orgAMoves, targetRange.endDate)

  const orgA = await db.organization.findUniqueOrThrow({ where: { id: orgAId } })
  const orgB = await db.organization.findUniqueOrThrow({ where: { id: orgBId } })
  const orgC = await db.organization.findUniqueOrThrow({ where: { id: orgCId } })
  const users = await db.user.findMany({
    where: { organizationId: { in: [orgAId, orgBId, orgCId] } },
    select: { email: true, role: true, organizationId: true },
    orderBy: { email: 'asc' },
  })

  const orgAAssets = await db.fixedAsset.findMany({
    where: { organizationId: orgAId },
    orderBy: { code: 'asc' },
  })
  const orgCAssets = await db.fixedAsset.findMany({ where: { organizationId: orgCId } })

  console.log('\n═══════════════════════ خلاصهٔ فیکسچر فاز ۲۱ — برای چسباندن در گزارش ═══════════════════════')
  console.log(`organization A: ${orgA.name}  id=${orgA.id}  slug=${orgA.slug}  featureFixedAssets=${orgA.featureFixedAssets}`)
  console.log(`organization B: ${orgB.name}  id=${orgB.id}  slug=${orgB.slug}  featureFixedAssets=${orgB.featureFixedAssets}`)
  console.log(`organization C: ${orgC.name}  id=${orgC.id}  slug=${orgC.slug}  featureFixedAssets=${orgC.featureFixedAssets}`)
  console.log('users:')
  for (const u of users) console.log(`  ${u.email}  role=${u.role}  org=${u.organizationId}`)
  console.log(
    `target quarter: jalaliYear=${TARGET.jalaliYear} quarter=${TARGET.quarter} (ماه‌های ۴،۵،۶)  ` +
      `[${fmt(targetRange.startDate)} .. ${fmt(targetRange.endDate)}]`,
  )
  console.log('expected key sums (target quarter, organization A):')
  console.log(`  purchasesValue        = Σ(netAmount+allocatedExpense) CONFIRMED invoices = ${purchasesValue.toLocaleString()}`)
  console.log(`  production conversion = Σ ExpenseAllocation.amount CONFIRMED orders      = ${productionConversion.toLocaleString()}`)
  console.log(`  (sanity) Σ ProductionOrder.totalCost CONFIRMED (must be STRICTLY >)     = ${productionTotalCost.toLocaleString()}`)
  console.log(`  periodExpenses (PERIOD_COST, پیش از استهلاک)                            = ${periodExpenses.toLocaleString()}`)
  console.log(`  revenue (confirmed invoices − confirmed returns)                        = ${revenue.toLocaleString()}`)
  console.log(
    `  expected PERIOD_END inventory valuation @ ${fmt(targetRange.endDate)}             = ` +
      `${orgAValuation.totalValue.toLocaleString()}  (uncosted=${orgAValuation.uncostedProductCount}, negativeQty=${orgAValuation.negativeQtyProductCount})`,
  )
  if (orgAValuation.totalValue <= 0) {
    console.error('🔴 ارزش‌گذاری انتهای دورهٔ سازمان A باید > ۰ باشد — این صفر یا منفی است.')
    process.exitCode = 1
  }

  console.log('\nper-asset monthly depreciation (organization A), via monthlyDepreciation() — hand-checkable:')
  for (const asset of orgAAssets) {
    console.log(`  ${asset.code} — ${asset.name} (${asset.method}, cost=${asset.cost.toLocaleString()})`)
    for (const m of months) {
      const r = monthlyDepreciation(toDepreciable(asset), TARGET.jalaliYear, m)
      console.log(
        `    ۱۴۰۵/${m}: amount=${r.amount.toLocaleString()}  opening=${r.openingBookValue.toLocaleString()}  closing=${r.closingBookValue.toLocaleString()}`,
      )
    }
  }

  console.log('\nper-asset monthly depreciation (organization C):')
  for (const asset of orgCAssets) {
    console.log(`  ${asset.code} — ${asset.name} (${asset.method}, cost=${asset.cost.toLocaleString()})`)
    for (const m of months) {
      const r = monthlyDepreciation(toDepreciable(asset), TARGET.jalaliYear, m)
      console.log(`    ۱۴۰۵/${m}: amount=${r.amount.toLocaleString()}`)
    }
  }
  console.log('═══════════════════════════════════════════════════════════════════════════════════\n')
}

async function main() {
  const ctxA = await ensureOrgA()
  const ctxB = await ensureOrgB()
  const ctxC = await ensureOrgC()
  await buildOrgADocuments(ctxA)
  await buildOrgBDocuments(ctxB)
  await buildOrgCDocuments(ctxC)
  await printSummary(ctxA.org.id, ctxB.org.id, ctxC.org.id)
}

main()
  .catch((e) => {
    if (e instanceof ClosedPeriodError) {
      console.error(`🔴 دورهٔ ${e.jalaliYear} فصل ${e.quarter} بسته است — این فیکسچر روی یک DB تازه نباید اصلاً به این خطا برسد.`)
    }
    console.error(e)
    process.exit(1)
  })
  .finally(async () => {
    await db.$disconnect()
  })
