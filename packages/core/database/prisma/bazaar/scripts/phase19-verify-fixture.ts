// فاز ۱۹ — کارت ۱۹: فیکسچر قابل‌تکرار برای تست زندهٔ کارت‌های ۰۲–۱۸d روی این ایستگاه.
//
// نسل مستقیم `phase21-verify-fixture.ts` (کارت ۱۴ آن فاز) — همان الگو (DB guard،
// upsert idempotent، منطق واقعی import می‌شود نه بازنویسی دستی، خلاصهٔ چسباندنی در
// انتها) با یک فرق مهم: فاز ۲۱ یک فصل کاملاً **گذشته** را بازسازی می‌کرد و همه‌چیز
// backdated بود. اینجا برعکس — یک دورهٔ **CLOSED که پنجره‌اش «الان» را در خود دارد**
// لازم است (۰۴، ق۱۲ پک: چیزی جلوی بستن زودهنگام یک فصل را نمی‌گیرد)، پس همهٔ اسناد با
// زمان **واقعی** (`new Date()`) ساخته می‌شوند و هیچ `createdAt` دستی نیست.
//
// 🔴 کارت 19b (۱۴۰۵/۰۸/۰۵، بازبینی): دورهٔ CLOSED حاوی «الان» روی **سازمان C** است، نه
// A — نسخهٔ اول همهٔ دوره‌ها را روی سازمان A می‌ساخت و همین باعث می‌شد هر نوشتن زندهٔ
// سازمان A (شمارش، نتیجه‌دادن) با ۴۰۹/CHOICE_REQUIRED روبرو شود، چون دورهٔ بعدی‌اش هم
// هنوز شروع نشده بود. سازمان C زوج CLOSED(حاوی «الان»)+OPEN(هنوز شروع‌نشده) را گرفته،
// به‌علاوهٔ مغایرت OPEN خودش.
//
// 🔴 کارت 19c (۱۴۰۵/۰۸/۰۵، سه گپ از 22/22b): (۱) سازمان A یک دورهٔ CLOSED دیگر هم
// می‌گیرد — فصل *پیش از* فصل جاری‌اش (`ensureClosedPriorPeriod`، بخش ۷) — تا کارت ۲۲
// ردیف ۴ (UNRECORDED_PURCHASE با invoiceDate داخل یک دورهٔ CLOSED) روی سازمان A هم
// اجرا شود، نه فقط C (جایی که CHOICE_REQUIRED زودتر جواب می‌داد). (۲) یک کاربر
// SUPER_ADMIN (`ensureOrgA`) تا دستورالعمل OPEN_PERIOD_IN_PAST در VERIFY_ENV.md قابل‌اجرا
// باشد. (۳) همهٔ شش محصول سازمان A یک `price` غیرصفر می‌گیرند (قبلاً NULL بود). چهار
// ردیف `AccountingPeriod` در کل (۲ روی A، ۲ روی C)، همه در پایان، بعد از همهٔ
// نوشتن‌ها، مستقیماً با Prisma (نه از راه `closePeriod()` واقعی؛ دلیل در بخش ۷ پایین).
//
// 🔴 کارت 19d (۱۴۰۵/۰۸/۰۵، گپ ردیف ۴ `card22b-rerun.md`): نه A نه C نمی‌توانند
// OPEN_PERIOD_IN_PAST را زنده نشان دهند — A همیشه یک دورهٔ OPEN طبیعی دارد و C همیشه
// یک «فصل بعد» OPEN-هنوز-نشروع‌شده دارد که با `startDate` دیرتر همیشه در
// `latestOpenPeriod` می‌برد (resolution-period.ts:94-99). سازمان B («کنترل بی‌دخالت»
// تا این‌جا) حالا دو ردیف `AccountingPeriod` می‌گیرد — فصل جاری CLOSED، فصل پیش از آن
// OPEN به‌شکل «به‌ظاهر بازگشایی‌شده» — و **بدون هیچ فصل بعد**، تا همان دورهٔ قدیمی‌تر
// `latestOpenPeriod` بماند. شش ردیف `AccountingPeriod` در کل (۲ روی A، ۲ روی C، ۲ روی
// B)، به‌علاوهٔ دو `InventoryValuationSnapshot` تازهٔ سازمان B (بخش ۷ پایین توضیح
// می‌دهد کدام‌ها و چرا).
//
// ─── چرا منطق واقعی import می‌شود، نه بازنویسی دستی (الگوی کارت ۱۴ فاز ۱۷/۲۱) ───
// `buildProductionInputs`، `computePurchaseItems`، `replaceExpenseLines`،
// `openCreditForInvoice`، `recomputeProductionCost`، `resolveCostBasis`/
// `resolveInvoiceItemCost`، `resolveFreebieLine`، `computeAdjustment`،
// `resolveCountAdjustmentUnitCost`، `applyStockMove`، `openProductionShortageDiscrepancy`،
// `openStockCountDiscrepancy`، `resolveDiscrepancy`، `valueStockAt`/`movingAverageCostAt`،
// `jalaliQuarterRange`/`jalaliQuarterOf`، `assertPeriodOpen`، `writeValuationSnapshot`
// (کارت 19d) — همه از `apps/bazaar/lib`.
// فقط «ساخت سند تولید/خرید/فروش و تأییدش» این‌جا بندبه‌بند از routeهای واقعی کپی شده
// (آن‌ها خودشان تابع lib جدا ندارند، کامنت فایل‌های route همین را می‌گویند)، بدون
// هیچ فرمول بازنویسی‌شده.
//
// 🔴 اجرا فقط با `tsx --tsconfig <مسیر tsconfig.json اپ بازار>`، نه با `tsx` خام — این
// فایل از `@atlas/database` اجرا می‌شود ولی مستقیماً از `apps/bazaar/lib` import
// می‌کند (الیاس `@/*` اپ بازار). دستور کامل در docs/bazaar/tasks/phase-19/VERIFY_ENV.md.
import { PrismaPg } from '@prisma/adapter-pg'
import { PrismaClient, Prisma, Role } from '@prisma/bazaar-client'
import bcrypt from 'bcryptjs'
import { normalizePersianText } from '@atlas/persian-text'

import { computePurchaseItems, type PurchaseItemInput } from '../../../../../../apps/bazaar/lib/purchasing/compute-items'
import { replaceExpenseLines } from '../../../../../../apps/bazaar/lib/costing/expense-lines'
import { openCreditForInvoice, type PrePayment } from '../../../../../../apps/bazaar/lib/capital/credit-moves'
import { buildProductionInputs } from '../../../../../../apps/bazaar/lib/production/build-inputs'
import { recomputeProductionCost } from '../../../../../../apps/bazaar/lib/production/recompute-production-cost'
import { resolveCostBasis } from '../../../../../../apps/bazaar/lib/pricing/pricing-settings'
import { resolveInvoiceItemCost } from '../../../../../../apps/bazaar/lib/pricing/resolve-invoice-item-cost'
import { resolveFreebieLine } from '../../../../../../apps/bazaar/lib/pricing/freebie-line'
import { applyStockMove } from '../../../../../../apps/bazaar/lib/inventory/apply-stock-move'
import { openProductionShortageDiscrepancy } from '../../../../../../apps/bazaar/lib/inventory/open-discrepancy'
import { computeAdjustment } from '../../../../../../apps/bazaar/lib/inventory/compute-adjustment'
import { openStockCountDiscrepancy, resolveCountAdjustmentUnitCost } from '../../../../../../apps/bazaar/lib/inventory/count-discrepancy'
import { movingAverageCostAt, valueStockAt, type ValuationMove } from '../../../../../../apps/bazaar/lib/inventory/valuation'
import { writeValuationSnapshot } from '../../../../../../apps/bazaar/lib/inventory/write-valuation-snapshot'
import type { ValuationBasis } from '../../../../../../apps/bazaar/lib/inventory/valuation-as-of'
import { resolveDiscrepancy } from '../../../../../../apps/bazaar/lib/inventory/resolve-discrepancy'
import { jalaliQuarterOf, jalaliQuarterRange } from '../../../../../../apps/bazaar/lib/periods/jalali-quarter'
import { assertPeriodOpen, ClosedPeriodError } from '../../../../../../apps/bazaar/lib/periods/closed-period-guard'
// کارت ۱۶ — همان مرز خواندن مبلغ که phase17/phase21-verify-fixture.ts می‌گیرند
// (کامنت آن‌جا): این فیکسچر کلاینت خودش را جدا می‌سازد، پس applyMoneyExtension را
// خودش باید بگیرد، نه Prisma.TransactionClient خام.
import { applyMoneyExtension, type Tx } from '../../../../../../apps/bazaar/lib/db'

// ═══════════════════════════════════════════════════════════════════════════════
// ۰ — نگهبان دیتابیس: کارت می‌گوید «به bazaar_phase21_verify و هر DB دیگری دست نزن» —
//     همان نگهبان phase21-verify-fixture.ts:61-85، فقط REQUIRED_DB_NAME عوض شده.
// ═══════════════════════════════════════════════════════════════════════════════
const REQUIRED_DB_NAME = 'bazaar_phase19_verify'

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
        '   این اسکریپت فقط روی دیتابیس تستی phase19-verify اجازهٔ نوشتن دارد — bazaar_db، ' +
        'bazaar_phase17_verify و bazaar_phase21_verify دست‌نخورده می‌مانند.',
    )
    process.exit(1)
  }
  return url
}

const DATABASE_URL = assertSafeDatabaseUrl()
const adapter = new PrismaPg({ connectionString: DATABASE_URL })
const db = applyMoneyExtension(new PrismaClient({ adapter }))

const DEV_PASSWORD = 'Phase19Verify#1405'

// ═══════════════════════════════════════════════════════════════════════════════
// ۱ — سازمان‌ها، کاربران، کاتالوگ پایه — idempotent (upsert).
// ═══════════════════════════════════════════════════════════════════════════════
async function ensureOrgA() {
  const org = await db.organization.upsert({
    where: { slug: 'phase19-verify-a' },
    update: { featureCapital: false, featureFixedAssets: false },
    create: {
      name: 'آوین آزمایشی — فیکسچر فاز ۱۹ (A، پرونده کامل)',
      slug: 'phase19-verify-a',
      featureCapital: false,
      featureFixedAssets: false,
    },
  })

  const passwordHash = await bcrypt.hash(DEV_PASSWORD, 10)
  // کارت ۱۹ (افزودهٔ BZR-M25): دو کاربر POS — «مدیر» (ADMIN+، می‌تواند قلم اشانتیون
  // بسازد و نتیجهٔ مغایرت ثبت کند) و «اپراتور» (OPERATOR، نمی‌تواند).
  const admin = await db.user.upsert({
    where: { email: 'admin@phase19.verify.local' },
    update: { role: Role.ADMIN, organizationId: org.id, isActive: true, password: passwordHash },
    create: {
      email: 'admin@phase19.verify.local',
      name: 'مدیر فیکسچر فاز ۱۹ (A)',
      password: passwordHash,
      role: Role.ADMIN,
      organizationId: org.id,
      isActive: true,
    },
  })
  const operator = await db.user.upsert({
    where: { email: 'operator@phase19.verify.local' },
    update: { role: Role.OPERATOR, organizationId: org.id, isActive: true, password: passwordHash },
    create: {
      email: 'operator@phase19.verify.local',
      name: 'اپراتور فیکسچر فاز ۱۹ (A)',
      password: passwordHash,
      role: Role.OPERATOR,
      organizationId: org.id,
      isActive: true,
    },
  })

  const category = await db.category.upsert({
    where: { organizationId_slug: { organizationId: org.id, slug: 'verify19-dairy-a' } },
    update: {},
    create: {
      organizationId: org.id,
      name: 'لبنیات آزمایشی (فیکسچر ف۱۹ A)',
      slug: 'verify19-dairy-a',
      skuPrefix: 'VF19A',
      numericCode: 92,
    },
  })
  const supplier = await db.supplier.upsert({
    where: { organizationId_name: { organizationId: org.id, name: 'تأمین‌کنندهٔ آزمایشی ف۱۹ (A)' } },
    update: {},
    create: { organizationId: org.id, name: 'تأمین‌کنندهٔ آزمایشی ف۱۹ (A)' },
  })

  async function ensureProduct(seq: number, sku: string, name: string, price: number) {
    return db.product.upsert({
      where: { organizationId_sku: { organizationId: org.id, sku } },
      // 🔴 کارت 19c («باید»): قیمت در update هم ست می‌شود، نه فقط create — اجرای این
      // فیکسچر روی یک DB که این محصولات را از قبل (price=NULL) دارد هم باید قیمت بدهد،
      // نه فقط اولین بار که ردیف ساخته می‌شود.
      update: { price },
      create: {
        organizationId: org.id,
        name,
        nameNormalized: normalizePersianText(name),
        sku,
        skuSeq: seq,
        price,
        unit: 'کیلوگرم',
        categoryId: category.id,
        supplierId: supplier.id,
        trackInventory: true,
        stockQty: 0,
        noBarcode: true,
      },
    })
  }

  // پ۵ ب کارت: productMilk هرگز مصرف تولید نمی‌شود — تنها کارش نگه‌داشتن موجودی
  // مثبت با دو محموله‌ی وارد به بهای متفاوت است (🔴 ق۵ پک: «عدد»ی که OQ-1 را
  // اثبات‌پذیر می‌کند، سنجیده شد که هیچ DB موجودی ندارد).
  //
  // 🔴 کارت 19c: همهٔ شش محصول سازمان A قبلاً price=NULL داشتند (22b ردیف‌های ۶/۸ را
  // بی‌اثر می‌کرد — توتال اشانتیون POS از قبل صفر بود، و لغو اشانتیون قیمتی برای
  // بازگشت نداشت). هر شش عدد زیر متمایز و گرد هستند، بی‌ربط به unitPrice فاکتورهای
  // خرید/فروش بالا (آن‌ها رویدادند، این‌ها کاتالوگ لیست قیمت — schema.prisma:450).
  const productMilk = await ensureProduct(1, 'VF19A-00001', 'شیر خام آزمایشی (فیکسچر ف۱۹، دو محموله)', 300_000)
  // productX/productY ورودی سند تولید می‌شوند و کم می‌آیند (کسری ⟹ PRODUCTION_SHORTAGE).
  const productX = await ensureProduct(2, 'VF19A-00002', 'پودر پروتئین آزمایشی (فیکسچر ف۱۹، ورودی تولید ۱)', 450_000)
  const productY = await ensureProduct(3, 'VF19A-00003', 'طعم‌دهندهٔ آزمایشی (فیکسچر ف۱۹، ورودی تولید ۲، فاکتورش حمل دارد)', 600_000)
  const productZ = await ensureProduct(4, 'VF19A-00004', 'دوغ تولیدی آزمایشی (فیکسچر ف۱۹، خروجی تولید)', 200_000)
  const productNeg = await ensureProduct(5, 'VF19A-00005', 'پنیر آزمایشی (فیکسچر ف۱۹، موجودی منفی)', 500_000)
  const productCount = await ensureProduct(6, 'VF19A-00006', 'کشک آزمایشی (فیکسچر ف۱۹، کسری شمارش)', 350_000)
  // کارت 19e (۱۴۰۵/۰۸/۰۶، گپ card23.md ردیف ۲): محصولی که تنها حرکت انبارش یک ورودی
  // **بی‌بها** است — نه خرید، نه شمارش، هیچ میانگینی پیش از آن وجود ندارد.
  const productUncosted = await ensureProduct(7, 'VF19A-00007', 'کالای بی‌بها — فیکسچر ۱۹e', 550_000)

  // 🔴 کارت 19c («باید»): یک SUPER_ADMIN — تا الان هیچ‌کجای این DB نبود (22b ردیف ۴
  // «unobserved»). الگو از phase21-verify-fixture.ts:186-196 (همان ایمیل‌الگو، همان
  // سازمان A). سوییچ سازمان SUPER_ADMIN از راه کوکی است (api/organizations/active)،
  // نه عضویت — این کاربر هر سازمانی (از جمله C، برای دستور العمل OPEN_PERIOD_IN_PAST
  // در VERIFY_ENV.md) را می‌تواند سوییچ کند.
  const superAdmin = await db.user.upsert({
    where: { email: 'super-admin@phase19.verify.local' },
    update: { role: Role.SUPER_ADMIN, organizationId: org.id, isActive: true, password: passwordHash },
    create: {
      email: 'super-admin@phase19.verify.local',
      name: 'سوپر ادمین فیکسچر فاز ۱۹',
      password: passwordHash,
      role: Role.SUPER_ADMIN,
      organizationId: org.id,
      isActive: true,
    },
  })

  return { org, admin, operator, superAdmin, category, supplier, productMilk, productX, productY, productZ, productNeg, productCount, productUncosted }
}

async function ensureOrgB() {
  const org = await db.organization.upsert({
    where: { slug: 'phase19-verify-b' },
    update: { featureCapital: false, featureFixedAssets: false },
    create: {
      name: 'نمونهٔ بی‌دخالت — فیکسچر فاز ۱۹ (B، کنترل)',
      slug: 'phase19-verify-b',
      featureCapital: false,
      featureFixedAssets: false,
    },
  })
  const passwordHash = await bcrypt.hash(DEV_PASSWORD, 10)
  const admin = await db.user.upsert({
    where: { email: 'admin-b@phase19.verify.local' },
    update: { role: Role.ADMIN, organizationId: org.id, isActive: true, password: passwordHash },
    create: {
      email: 'admin-b@phase19.verify.local',
      name: 'مدیر فیکسچر فاز ۱۹ (B)',
      password: passwordHash,
      role: Role.ADMIN,
      organizationId: org.id,
      isActive: true,
    },
  })
  const category = await db.category.upsert({
    where: { organizationId_slug: { organizationId: org.id, slug: 'verify19-stationery-b' } },
    update: {},
    create: {
      organizationId: org.id,
      name: 'لوازم‌التحریر آزمایشی (فیکسچر ف۱۹ B)',
      slug: 'verify19-stationery-b',
      skuPrefix: 'VF19B',
      numericCode: 92,
    },
  })
  const supplier = await db.supplier.upsert({
    where: { organizationId_name: { organizationId: org.id, name: 'تأمین‌کنندهٔ آزمایشی ف۱۹ (B)' } },
    update: {},
    create: { organizationId: org.id, name: 'تأمین‌کنندهٔ آزمایشی ف۱۹ (B)' },
  })
  const product = await db.product.upsert({
    where: { organizationId_sku: { organizationId: org.id, sku: 'VF19B-00001' } },
    update: {},
    create: {
      organizationId: org.id,
      name: 'دفتر یادداشت آزمایشی (فیکسچر ف۱۹ B)',
      nameNormalized: normalizePersianText('دفتر یادداشت آزمایشی (فیکسچر ف۱۹ B)'),
      sku: 'VF19B-00001',
      skuSeq: 1,
      unit: 'عدد',
      categoryId: category.id,
      supplierId: supplier.id,
      trackInventory: true,
      stockQty: 0,
      noBarcode: true,
    },
  })
  return { org, admin, category, supplier, product }
}

async function ensureOrgC() {
  const org = await db.organization.upsert({
    where: { slug: 'phase19-verify-c' },
    update: { featureCapital: false, featureFixedAssets: false },
    create: {
      name: 'نمونهٔ ایزولهٔ دوم — فیکسچر فاز ۱۹ (C)',
      slug: 'phase19-verify-c',
      featureCapital: false,
      featureFixedAssets: false,
    },
  })
  const passwordHash = await bcrypt.hash(DEV_PASSWORD, 10)
  const admin = await db.user.upsert({
    where: { email: 'admin-c@phase19.verify.local' },
    update: { role: Role.ADMIN, organizationId: org.id, isActive: true, password: passwordHash },
    create: {
      email: 'admin-c@phase19.verify.local',
      name: 'مدیر فیکسچر فاز ۱۹ (C)',
      password: passwordHash,
      role: Role.ADMIN,
      organizationId: org.id,
      isActive: true,
    },
  })
  const category = await db.category.upsert({
    where: { organizationId_slug: { organizationId: org.id, slug: 'verify19-tools-c' } },
    update: {},
    create: {
      organizationId: org.id,
      name: 'ابزار آزمایشی (فیکسچر ف۱۹ C)',
      slug: 'verify19-tools-c',
      skuPrefix: 'VF19C',
      numericCode: 92,
    },
  })
  const supplier = await db.supplier.upsert({
    where: { organizationId_name: { organizationId: org.id, name: 'تأمین‌کنندهٔ آزمایشی ف۱۹ (C)' } },
    update: {},
    create: { organizationId: org.id, name: 'تأمین‌کنندهٔ آزمایشی ف۱۹ (C)' },
  })
  const product = await db.product.upsert({
    where: { organizationId_sku: { organizationId: org.id, sku: 'VF19C-00001' } },
    update: {},
    create: {
      organizationId: org.id,
      name: 'چسب نواری آزمایشی (فیکسچر ف۱۹ C)',
      nameNormalized: normalizePersianText('چسب نواری آزمایشی (فیکسچر ف۱۹ C)'),
      sku: 'VF19C-00001',
      skuSeq: 1,
      unit: 'عدد',
      categoryId: category.id,
      supplierId: supplier.id,
      trackInventory: true,
      stockQty: 0,
      noBarcode: true,
    },
  })
  return { org, admin, category, supplier, product }
}

// ═══════════════════════════════════════════════════════════════════════════════
// ۲ — 🔁 ساخت+تأیید یک فاکتور خرید، بندبه‌بند از app/api/purchase-invoices/route.ts
//     POST و app/api/purchase-invoices/[id]/confirm/route.ts (ق۶ پک) — فقط منطق
//     lib واقعی صدا زده می‌شود، هیچ فرمولی بازنویسی نشده. برخلاف فیکسچر فاز ۲۱، زمان
//     رویدادها «الان» واقعی است، نه backdated (بخش ۵ پایین توضیح می‌دهد چرا).
// ═══════════════════════════════════════════════════════════════════════════════
interface PurchaseSpec {
  number: string
  productId: string
  qty: number
  unitPrice: number
  /** PRODUCT_COST روی خودِ فاکتور — اگر پر باشد، سرشکن می‌شود (ق۶: allocatedExpense/landedUnitCost). */
  freightAmount?: number
  /** نپرداختن کامل یعنی ماندهٔ باز روی تأمین‌کننده (ق۷ پک: مانده مشتق است، نه ستون). */
  payAmount?: number
}

async function buildConfirmedPurchase(
  orgId: string,
  supplierId: string,
  adminId: string,
  spec: PurchaseSpec,
): Promise<{ invoiceId: string; itemId: string }> {
  const already = await db.purchaseInvoice.findFirst({
    where: { organizationId: orgId, number: spec.number },
    include: { items: { select: { id: true }, take: 1 } },
  })
  if (already) return { invoiceId: already.id, itemId: already.items[0]!.id }

  const invoiceId = await db.$transaction(async (tx) => {
    const itemInput: PurchaseItemInput = { productId: spec.productId, qty: spec.qty, factor: 1, unitPrice: spec.unitPrice }
    const computed = computePurchaseItems([itemInput], 0)
    if ('error' in computed) throw new Error(computed.error)

    const created = await tx.purchaseInvoice.create({
      data: {
        organizationId: orgId,
        supplierId,
        number: spec.number,
        invoiceDate: new Date(),
        subtotal: computed.subtotal,
        discount: computed.discount,
        total: computed.total,
        status: 'DRAFT',
        createdById: adminId,
        items: { create: computed.items },
      },
      select: { id: true },
    })

    if (spec.freightAmount) {
      await replaceExpenseLines(tx, {
        organizationId: orgId,
        source: { kind: 'PURCHASE_INVOICE', purchaseInvoiceId: created.id },
        lines: [{ categoryName: 'حمل ورودی (فیکسچر ف۱۹)', categoryStage: 'PURCHASE', amount: spec.freightAmount, title: 'حمل ورودی' }],
        occurredAt: new Date(),
        createdById: adminId,
      })
    }

    return created.id
  })

  await db.$transaction(async (tx) => {
    const invoice = await tx.purchaseInvoice.findUniqueOrThrow({ where: { id: invoiceId }, include: { items: true } })
    // ق۷ پک: دورهٔ بسته‌ای که invoiceDate داخلش می‌افتد این تأیید را رد می‌کند — هیچ
    // دوره‌ای برای این بازه هنوز ساخته نشده (بخش ۵ آن‌ها را بعد از همهٔ این نوشتن‌ها
    // می‌سازد)، پس این‌جا همیشه عبور می‌کند؛ گرفتنش این‌جا برای وفاداری به route واقعی است.
    await assertPeriodOpen(tx, orgId, invoice.invoiceDate)

    await tx.purchaseInvoice.update({
      where: { id: invoice.id },
      data: { status: 'CONFIRMED', confirmedAt: new Date() },
    })

    for (const item of invoice.items) {
      await applyStockMove(tx, {
        organizationId: orgId,
        productId: item.productId,
        type: 'PURCHASE',
        qty: item.qty,
        unitCost: item.landedUnitCost,
        purchaseInvoiceId: invoice.id,
        note: `فاکتور خرید #${invoice.number} (فیکسچر ف۱۹)`,
        createdById: adminId,
      })
      await tx.product.update({
        where: { id: item.productId },
        data: { purchasePrice: item.landedUnitCost, currentUnitCost: item.landedUnitCost },
      })
    }

    let prePayments: PrePayment[] = []
    if (spec.payAmount) {
      const payment = await tx.paymentOut.create({
        data: {
          organizationId: orgId,
          purchaseInvoiceId: invoice.id,
          amount: spec.payAmount,
          method: 'CASH',
          paidAt: new Date(),
          createdById: adminId,
        },
        select: { id: true, amount: true, paidAt: true, paidByStakeholderId: true },
      })
      prePayments = [payment]
    }

    // featureCapital=false در هر سه سازمان ⟹ هیچ CapitalMove ساخته نمی‌شود، فقط
    // ماندهٔ تأمین‌کننده (مشتق، ق۷ پک) اگر prePayments کمتر از total باشد باز می‌ماند.
    await openCreditForInvoice(tx, {
      organizationId: orgId,
      purchaseInvoiceId: invoice.id,
      total: invoice.total,
      invoiceDate: invoice.invoiceDate,
      createdById: adminId,
      featureCapital: false,
      prePayments,
    })
  })

  const item = await db.purchaseInvoiceItem.findFirstOrThrow({
    where: { purchaseInvoiceId: invoiceId, productId: spec.productId },
    select: { id: true },
  })
  return { invoiceId, itemId: item.id }
}

// ═══════════════════════════════════════════════════════════════════════════════
// ۳ — 🔁 ساخت+تأیید یک فاکتور فروش، بندبه‌بند از app/api/invoices/route.ts POST
//     (بی کمپین/تخفیف/نمایشگاه — این فیکسچر آن‌ها لازم ندارد) — پ۳/OQ-5 کارت ۱۷:
//     قلم اشانتیون با resolveFreebieLine واقعی، نه لیترال‌های دستی.
// ═══════════════════════════════════════════════════════════════════════════════
interface SaleLineSpec {
  productId: string
  qty: number
  unitPrice: number
  isFreebie?: boolean
}

async function buildConfirmedSale(orgId: string, adminId: string, number: string, lines: SaleLineSpec[]): Promise<string> {
  const already = await db.invoice.findFirst({ where: { organizationId: orgId, number }, select: { id: true } })
  if (already) return already.id

  const invoiceId = await db.$transaction(async (tx) => {
    const itemsData: Prisma.InvoiceItemCreateWithoutInvoiceInput[] = []
    for (const line of lines) {
      const product = await tx.product.findUniqueOrThrow({
        where: { id: line.productId },
        select: { name: true, currentUnitCost: true, purchasePrice: true, supplierId: true },
      })
      const lineTotal = line.unitPrice * line.qty
      // پ۳/OQ-5 = ب (PACK.md): قلم اشانتیون قیمتش صفر می‌شود، بهای تمام‌شدهٔ اسنپ‌شات
      // (resolveInvoiceItemCost، همان مسیر غیرِاشانتیون) دست‌نخورده — «بهایش از موجودی
      // کم می‌شود» (سند §۵ پ۳)، فقط قیمت فروش به مشتری صفر است.
      const resolved = resolveFreebieLine(Boolean(line.isFreebie), {
        unitPrice: line.unitPrice,
        lineTotal,
        discountAmount: 0,
        discountLabel: null,
        planEligible: false,
        purchaseUnitCost: resolveInvoiceItemCost(product),
      })
      // `planEligible` فقط برای محاسبهٔ `planEligibleBase` سطح فاکتور لازم است، ستونی
      // روی InvoiceItem نیست — دقیقاً همان حذف `items.map(({ planEligible, ...item }) =>
      // item)` در app/api/invoices/route.ts:295 پیش از `items: { create: ... }`.
      const { planEligible: _planEligible, ...resolvedForCreate } = resolved
      itemsData.push({
        productId: line.productId,
        productName: product.name,
        qty: line.qty,
        supplierId: product.supplierId,
        ...resolvedForCreate,
      })
    }
    const total = itemsData.reduce((sum, item) => sum + item.lineTotal, 0)

    const invoice = await tx.invoice.create({
      data: {
        organizationId: orgId,
        number,
        status: 'CONFIRMED',
        subtotal: total,
        discount: 0,
        total,
        createdById: adminId,
        confirmedAt: new Date(),
        customerAmount: total,
        items: { create: itemsData },
      },
      include: { items: true },
    })

    for (const item of invoice.items) {
      await applyStockMove(tx, {
        organizationId: orgId,
        productId: item.productId,
        type: 'SALE',
        qty: -item.qty,
        invoiceId: invoice.id,
        createdById: adminId,
      })
    }

    return invoice.id
  })

  return invoiceId
}

// ═══════════════════════════════════════════════════════════════════════════════
// ۴ — 🔁 ساخت+تأیید سند تولید با کسری، بندبه‌بند از
//     app/api/production-orders/[id]/confirm/route.ts (کارت ۰۲: openProductionShortageDiscrepancy
//     داخل همان $transaction، پیش از خروج ماده — دقیقاً مثل route واقعی).
// ═══════════════════════════════════════════════════════════════════════════════
async function buildShortProductionOrder(ctx: Awaited<ReturnType<typeof ensureOrgA>>): Promise<string | null> {
  const { org, admin, productX, productY, productZ } = ctx
  const already = await db.productionOrder.findFirst({
    where: { organizationId: org.id, outputProductId: productZ.id },
    select: { id: true, status: true },
  })
  if (already) return null // قبلاً ساخته و تأیید شده — ایدمپوتنسی در سطح main()

  const draftId = await db.$transaction(async (tx) => {
    const built = await buildProductionInputs(tx, {
      organizationId: org.id,
      // موجودی productX=10، productY=5 (از خریدهای بخش ۶) — تقاضا هر دو را کسری می‌کند.
      inputs: [
        { productId: productX.id, qty: 40 },
        { productId: productY.id, qty: 45 },
      ],
    })
    const created = await tx.productionOrder.create({
      data: {
        organizationId: org.id,
        outputProductId: productZ.id,
        outputQty: 70,
        producedAt: new Date(),
        status: 'DRAFT',
        createdById: admin.id,
        inputs: { create: built.rows },
      },
      select: { id: true },
    })
    await replaceExpenseLines(tx, {
      organizationId: org.id,
      source: { kind: 'PRODUCTION_ORDER', productionOrderId: created.id },
      lines: [{ categoryName: 'اجرت تولید (فیکسچر ف۱۹)', categoryStage: 'PRODUCTION', amount: 500_000, title: 'اجرت تولید' }],
      occurredAt: new Date(),
      createdById: admin.id,
    })
    await recomputeProductionCost(tx, created.id)
    return created.id
  })

  await db.$transaction(async (tx) => {
    const order = await tx.productionOrder.findUniqueOrThrow({
      where: { id: draftId },
      include: { inputs: { orderBy: { id: 'asc' } } },
    })
    await assertPeriodOpen(tx, org.id, order.producedAt)

    const claimed = await tx.productionOrder.updateMany({
      where: { id: order.id, organizationId: org.id, status: 'DRAFT' },
      data: { status: 'CONFIRMED', confirmedAt: new Date() },
    })
    if (claimed.count === 0) throw new Error('ALREADY_CONFIRMED')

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

      // کارت ۰۲ (سند §۲-۲ ردیف ۱): ردیف دفتر مغایرت OPEN برای کمبود همین ورودی،
      // هنوز داخل همین $transaction، پیش از applyStockMove پایین — دقیقاً سند کارت.
      await openProductionShortageDiscrepancy(tx, {
        organizationId: org.id,
        productId: row.productId,
        productionInputId: row.id,
        shortageQty: fresh.shortageQty,
        stockQtyAtProduction: fresh.stockQtyAtProduction,
        createdById: admin.id,
      })

      await applyStockMove(tx, {
        organizationId: org.id,
        productId: row.productId,
        type: 'PRODUCTION_OUT',
        qty: -row.qty,
        unitCost: fresh.unitCost,
        note: `مصرف در تولید — فیکسچر ف۱۹ (سند ${order.id.slice(0, 8)})`,
        createdById: admin.id,
      })
    }

    const cost = await recomputeProductionCost(tx, order.id)
    if (!cost) throw new Error('ORDER_VANISHED')

    await applyStockMove(tx, {
      organizationId: org.id,
      productId: order.outputProductId,
      type: 'PRODUCTION_IN',
      qty: order.outputQty,
      unitCost: cost.outputUnitCost,
      note: `تولید — فیکسچر ف۱۹ (سند ${order.id.slice(0, 8)})`,
      createdById: admin.id,
    })
    await tx.product.update({
      where: { id: order.outputProductId },
      data: { currentUnitCost: cost.outputUnitCost },
    })
  })

  return draftId
}

// ═══════════════════════════════════════════════════════════════════════════════
// ۵ — 🔁 شمارش انبار با کسری، بندبه‌بند از app/api/inventory/count/route.ts POST
//     (کارت ۰۳/۰۶) — سپس نتیجهٔ WASTAGE واقعی (resolveDiscrepancy) روی همان ردیف، تا
//     کارت ۰۸b (۴۰۹ روی سند هزینهٔ ضایعاتِ پیونددار) زنده قابل‌لمس باشد.
//
// 🔴 ترتیب حیاتی: این دو کار باید **پیش از** بخش ۷ (بستن دورهٔ حاوی «الان») اجرا شوند
//    — resolveDiscrepancy و مسیر شمارش هر دو assertPeriodOpen را با «الان» *واقعی*
//    می‌گیرند، پس اگر دورهٔ حاوی امروز قبلاً CLOSED بود، همین‌جا با ClosedPeriodError
//    شکست می‌خوردند. main() این ترتیب را تضمین می‌کند.
// ═══════════════════════════════════════════════════════════════════════════════
async function buildStockCountShortageAndResolveWastage(ctx: Awaited<ReturnType<typeof ensureOrgA>>): Promise<void> {
  const { org, admin, productCount } = ctx

  const existingDiscrepancy = await db.inventoryDiscrepancy.findFirst({
    where: { organizationId: org.id, productId: productCount.id, source: 'STOCK_COUNT' },
    select: { id: true, status: true },
  })

  let discrepancyId = existingDiscrepancy?.id ?? null

  if (!discrepancyId) {
    discrepancyId = await db.$transaction(async (tx) => {
      const now = new Date()
      await assertPeriodOpen(tx, org.id, now)

      const product = await tx.product.findFirstOrThrow({
        where: { id: productCount.id, organizationId: org.id },
        select: { stockQty: true },
      })
      const systemQty = product.stockQty ?? 0
      const countedQty = 15 // موجودی خریداری‌شده ۲۰ (بخش ۶) — شمارش واقعی ۱۵، کسری ۵.
      const diff = computeAdjustment(systemQty, countedQty)
      if (!diff.hasDifference) throw new Error('FIXTURE_ASSUMPTION_BROKEN: شمارش کشک باید اختلاف داشته باشد')

      const unitCost = diff.qty > 0 ? await resolveCountAdjustmentUnitCost(tx, org.id, productCount.id, now) : null
      await applyStockMove(tx, {
        organizationId: org.id,
        productId: productCount.id,
        type: 'ADJUSTMENT',
        qty: diff.qty,
        unitCost,
        note: 'شمارش انبار (فیکسچر ف۱۹)',
        createdById: admin.id,
      })

      const row = await openStockCountDiscrepancy(tx, {
        organizationId: org.id,
        productId: productCount.id,
        qty: -diff.qty,
        systemQtyAtDiscovery: systemQty,
        stockMoveId: null,
        createdById: admin.id,
      })
      return row.id
    })
  }

  const current = await db.inventoryDiscrepancy.findUniqueOrThrow({ where: { id: discrepancyId }, select: { status: true } })
  if (current.status === 'OPEN') {
    // پ۱۱ سند: ضایعات = اصلاح انبار + هزینهٔ دوره. این دقیقاً همان چیزی است که
    // resolveWastage (کارت ۰۸) می‌سازد؛ اینجا از راه دیسپچر واقعی صدا زده می‌شود تا
    // قفل خوش‌بینانهٔ status هم مثل مسیر زنده واقعی تجربه شود.
    await db.$transaction((tx) =>
      resolveDiscrepancy(tx, {
        discrepancyId,
        organizationId: org.id,
        actorId: admin.id,
        note: 'ضایعات کشک آزمایشی — پیش‌فرض‌سازی فیکسچر برای تست ۴۰۹ کارت ۰۸b روی سند ضایعات',
        kind: 'WASTAGE',
        payload: {},
      }),
    )
  }
}

// کارت 19e (۱۴۰۵/۰۸/۰۶، گپ `../verify-results/card23.md` ردیف ۲): تا امروز هیچ محصول
// سازمان A یک حرکت انبار **بی‌بها** (`unitCost: null`, qty>0) بدون هیچ ورودی باقیمتِ
// پیش از آن نداشت — `uncostedProductCount` همیشه ۰ بود و ق۱۰ («`null` ≠ صفر») فقط در
// `valuation.test.ts` اثبات می‌شد، نه زنده روی این DB. این تابع دقیقاً همان سناریوی
// `valuation.test.ts:151` («کالای فقط-ADJUSTMENT») را با `applyStockMove` واقعی (نه
// فرمول دستی) روی یک محصول تازه می‌سازد — نوع حرکت `RETURN` (مرجوعی بی‌بها، همان الگوی
// کامنت `productId='I'` در آن تست) چون معنای «ورود بدون سند خرید/شمارش پشتش» را دقیق‌تر
// از ADJUSTMENT می‌رساند. باید **پیش از** بخش ۷ (دوره‌ها) اجرا شود — `assertPeriodOpen`
// با «الان» واقعی، همان دلیل بخش‌های ۵/۶ بالا.
async function buildOrgAUncostedInbound(ctx: Awaited<ReturnType<typeof ensureOrgA>>): Promise<void> {
  const { org, admin, productUncosted } = ctx
  const existing = await db.stockMove.findFirst({ where: { organizationId: org.id, productId: productUncosted.id } })
  if (existing) return

  await db.$transaction(async (tx) => {
    const now = new Date()
    await assertPeriodOpen(tx, org.id, now)
    await applyStockMove(tx, {
      organizationId: org.id,
      productId: productUncosted.id,
      type: 'RETURN',
      qty: 12,
      unitCost: null,
      note: 'ورود بی‌بها (فیکسچر ف۱۹، کارت 19e) — ق۱۰: null ≠ صفر',
      createdById: admin.id,
    })
  })

  console.log('✅ ورودی بی‌بها (کارت 19e) ساخته شد.')
}

// ═══════════════════════════════════════════════════════════════════════════════
// ۶ — اسناد مالی سازمان A: خریدها (۵ فاکتور، یکی دو-محموله)، فروش عادی+اشانتیون،
//     فروشِ بیش از موجودی.
//
// 🔴 ایدمپوتنسی اینجا **عمداً** یک چک سرتاسری ندارد (سنجیده روی این ایستگاه، ۱۴۰۵/۰۸/۰۴:
// یک چک واحد روی اولین فاکتور، یک اجرای نیمه‌شکست‌خورده را برای همیشه ناقص رها می‌کرد —
// VF19A-PI-6 و فروش اشانتیون هرگز ساخته نمی‌شدند چون فقط VF19A-PI-1 بررسی می‌شد). هر
// فراخوان زیر خودش idempotent است (buildConfirmedPurchase/buildConfirmedSale، چک روی
// همان شماره سند)، پس اجرای دوبارهٔ این تابع چه کامل چه نیمه‌کاره، امن است.
async function buildOrgADocuments(ctx: Awaited<ReturnType<typeof ensureOrgA>>) {
  const { org, admin, supplier, productMilk, productX, productY, productNeg } = ctx

  // 🔴 کارت ۱۹ («باید»): محصولی با دو محموله‌ی ورودی به بهای متفاوت — ۱۰۰٬۰۰۰ سپس
  // ۱۴۰٬۰۰۰ — تا OQ-1 (میانگین متحرک دائمی) روی یک عدد واقعی قابل‌سنجش باشد (ق۵ پک؛ کارت ۱۶ ×۱۰).
  await buildConfirmedPurchase(org.id, supplier.id, admin.id, { number: 'VF19A-PI-1', productId: productMilk.id, qty: 40, unitPrice: 100_000, payAmount: 4_000_000 })
  await buildConfirmedPurchase(org.id, supplier.id, admin.id, { number: 'VF19A-PI-2', productId: productMilk.id, qty: 20, unitPrice: 140_000, payAmount: 2_800_000 })

  // productX — بدون حمل، کاملاً پرداخت‌شده. موجودی=۱۰، بعداً سند تولید ۴۰ مصرف می‌کند
  // (کسری ۳۰) — همین فاکتور/قلم هدف تست PURCHASE_INVOICE_ERROR (کارت ۱۲/correctedUnitPrice) است.
  await buildConfirmedPurchase(org.id, supplier.id, admin.id, { number: 'VF19A-PI-3', productId: productX.id, qty: 10, unitPrice: 80_000, payAmount: 800_000 })

  // 🔴 کارت ۱۹ («باید»): فاکتور تأییدشدهٔ دارای هزینهٔ سرشکن‌شده (حمل) — تا card 10/10c
  // (SUPPLIER_FREEBIE) با الحاق قلم اشانتیون landedUnitCost را واقعاً تکان دهد — و
  // **نپرداخته** می‌ماند ⟹ تأمین‌کننده ماندهٔ باز دارد (همان فاکتور، دو شرط یک‌جا).
  await buildConfirmedPurchase(org.id, supplier.id, admin.id, {
    number: 'VF19A-PI-4',
    productId: productY.id,
    qty: 5,
    unitPrice: 60_000,
    freightAmount: 100_000,
    // payAmount عمداً نیست — ماندهٔ باز = ۳۰۰٬۰۰۰ (کل فاکتور، صفر پرداخت؛ کارت ۱۶ ×۱۰).
  })

  // productNeg — خرید ۵، فروشِ ۱۲ (بیش از موجودی، فروش هرگز بلاک نمی‌شود، فاز ۰) ⟹
  // 🔴 کارت ۱۹ («باید»): stockQty منفی (۵−۱۲=−۷).
  await buildConfirmedPurchase(org.id, supplier.id, admin.id, { number: 'VF19A-PI-5', productId: productNeg.id, qty: 5, unitPrice: 80_000, payAmount: 400_000 })
  await buildConfirmedSale(org.id, admin.id, 'VF19A-INV-1', [{ productId: productNeg.id, qty: 12, unitPrice: 150_000 }])

  // productCount — خرید ۲۰ (بعداً بخش ۵ شمارش می‌کند و ۵ کسری پیدا می‌کند).
  await buildConfirmedPurchase(org.id, supplier.id, admin.id, { number: 'VF19A-PI-6', productId: ctx.productCount.id, qty: 20, unitPrice: 60_000, payAmount: 1_200_000 })

  // 🔴 افزودهٔ BZR-M25: فاکتور فروش تأییدشدهٔ دارای قلم اشانتیون (isFreebie=true، قیمت
  // صفر) — برچسب فیش/فاکتور و شمارندهٔ گزارش فروش (کارت‌های ۱۸b/۱۸d) چیزی برای نشان
  // دادن داشته باشند. از productMilk (موجودی ۶۰، دست‌نخورده از تولید) می‌فروشیم.
  await buildConfirmedSale(org.id, admin.id, 'VF19A-INV-2', [
    { productId: productMilk.id, qty: 10, unitPrice: 250_000 },
    { productId: productMilk.id, qty: 3, unitPrice: 250_000, isFreebie: true },
  ])

  console.log('✅ اسناد مالی سازمان A ساخته شدند.')
}

async function buildOrgBDocuments(ctx: Awaited<ReturnType<typeof ensureOrgB>>) {
  const { org, admin, supplier, product } = ctx
  await buildConfirmedPurchase(org.id, supplier.id, admin.id, { number: 'VF19B-PI-1', productId: product.id, qty: 40, unitPrice: 80_000, payAmount: 3_200_000 })
  await buildConfirmedSale(org.id, admin.id, 'VF19B-INV-1', [{ productId: product.id, qty: 10, unitPrice: 200_000 }])
  console.log('✅ اسناد سازمان B (کنترل — هیچ کارتی اینجا نمی‌نویسد) آماده‌اند.')
}

async function buildOrgCDocuments(ctx: Awaited<ReturnType<typeof ensureOrgC>>) {
  const { org, admin, supplier, product } = ctx
  await buildConfirmedPurchase(org.id, supplier.id, admin.id, { number: 'VF19C-PI-1', productId: product.id, qty: 30, unitPrice: 50_000, payAmount: 1_500_000 })
  console.log('✅ اسناد سازمان C آماده‌اند.')
}

// کارت 19b (۱۴۰۵/۰۸/۰۵): یک مغایرت OPEN در سازمان C هم لازم است — همان دلیل سازمان A
// (بخش ۵ پایین‌تر)، تا کارت ۲۱ بتواند CHOICE_REQUIRED/REOPEN_REQUIRED/
// OPEN_PERIOD_NOT_STARTED را روی **همین** سازمان زنده ببیند. برخلاف سازمان A، این
// ردیف هرگز resolve نمی‌شود — کارت‌های ۲۱/۲۲ خودشان آن را می‌بندند؛ اگر اینجا بسته
// می‌شد، همان سه مسیر دیگر قابل‌مشاهده نبودند. سازمان C برای تست ایزولگی هم همچنان
// کار می‌کند — این یک مغایرت اضافه چیزی از سازمان A درز نمی‌دهد (فیلتر organizationId
// همه‌جا، همان ناوردای کارت ۰۵).
async function buildOrgCOpenDiscrepancy(ctx: Awaited<ReturnType<typeof ensureOrgC>>): Promise<void> {
  const { org, admin, product } = ctx
  const existing = await db.inventoryDiscrepancy.findFirst({
    where: { organizationId: org.id, productId: product.id, source: 'STOCK_COUNT' },
    select: { id: true },
  })
  if (existing) return

  await db.$transaction(async (tx) => {
    const now = new Date()
    await assertPeriodOpen(tx, org.id, now) // باید پیش از بخش ۷ (دوره‌های C) اجرا شود — main() این را تضمین می‌کند.

    const p = await tx.product.findFirstOrThrow({ where: { id: product.id, organizationId: org.id }, select: { stockQty: true } })
    const systemQty = p.stockQty ?? 0
    const countedQty = Math.max(0, systemQty - 5) // کسری ۵ واحد نسبت به موجودی سیستمی فعلی.
    const diff = computeAdjustment(systemQty, countedQty)
    if (!diff.hasDifference) throw new Error('FIXTURE_ASSUMPTION_BROKEN: شمارش سازمان C باید اختلاف داشته باشد')

    const unitCost = diff.qty > 0 ? await resolveCountAdjustmentUnitCost(tx, org.id, product.id, now) : null
    await applyStockMove(tx, {
      organizationId: org.id,
      productId: product.id,
      type: 'ADJUSTMENT',
      qty: diff.qty,
      unitCost,
      note: 'شمارش انبار (فیکسچر ف۱۹، سازمان C)',
      createdById: admin.id,
    })
    await openStockCountDiscrepancy(tx, {
      organizationId: org.id,
      productId: product.id,
      qty: -diff.qty,
      systemQtyAtDiscovery: systemQty,
      stockMoveId: null,
      createdById: admin.id,
    })
  })

  console.log('✅ مغایرت OPEN سازمان C ساخته شد (resolve نمی‌شود — کار زنده‌سنجی کارت‌های ۲۱/۲۲).')
}

// کارت 19d (۱۴۰۵/۰۸/۰۵ — گپ ردیف ۴ card22b-rerun.md): سازمان B، تا الان «کنترل بی‌دخالت»
// (PACK.md ownership table — هیچ کارت دیگری اینجا نمی‌نویسد)، حالا تنها خانهٔ
// OPEN_PERIOD_IN_PAST می‌شود — دقیقاً به همان دلیلی که سازمان A/C نمی‌توانند: سازمان A
// همیشه یک دورهٔ OPEN طبیعی دارد (۱۹b)، سازمان C همیشه یک «فصل بعد» OPEN-هنوز-نشروع‌شده
// دارد (۱۹b) که با startDate دیرتر همیشه در latestOpenPeriod برنده می‌شود
// (resolution-period.ts:94-99) — رفتاری که card22b-rerun.md ردیف ۴ زنده سنجید. سازمان B
// هیچ‌کدام را ندارد، پس بعد از این یک مغایرت OPEN، تنها نیاز دورهٔ خودش (بخش ۷) است.
async function buildOrgBOpenDiscrepancy(ctx: Awaited<ReturnType<typeof ensureOrgB>>): Promise<void> {
  const { org, admin, product } = ctx
  const existing = await db.inventoryDiscrepancy.findFirst({
    where: { organizationId: org.id, productId: product.id, source: 'STOCK_COUNT' },
    select: { id: true },
  })
  if (existing) return

  await db.$transaction(async (tx) => {
    const now = new Date()
    await assertPeriodOpen(tx, org.id, now) // باید پیش از بخش ۷ (دوره‌های B) اجرا شود — main() این را تضمین می‌کند.

    const p = await tx.product.findFirstOrThrow({ where: { id: product.id, organizationId: org.id }, select: { stockQty: true } })
    const systemQty = p.stockQty ?? 0
    const countedQty = Math.max(0, systemQty - 5) // کسری ۵ واحد، همان الگوی A/C.
    const diff = computeAdjustment(systemQty, countedQty)
    if (!diff.hasDifference) throw new Error('FIXTURE_ASSUMPTION_BROKEN: شمارش سازمان B باید اختلاف داشته باشد')

    const unitCost = diff.qty > 0 ? await resolveCountAdjustmentUnitCost(tx, org.id, product.id, now) : null
    await applyStockMove(tx, {
      organizationId: org.id,
      productId: product.id,
      type: 'ADJUSTMENT',
      qty: diff.qty,
      unitCost,
      note: 'شمارش انبار (فیکسچر ف۱۹، سازمان B — کارت 19d)',
      createdById: admin.id,
    })
    await openStockCountDiscrepancy(tx, {
      organizationId: org.id,
      productId: product.id,
      qty: -diff.qty,
      systemQtyAtDiscovery: systemQty,
      stockMoveId: null,
      createdById: admin.id,
    })
  })

  console.log('✅ مغایرت OPEN سازمان B ساخته شد (کارت 19d — برای دستورالعمل OPEN_PERIOD_IN_PAST زندهٔ VERIFY_ENV.md).')
}

// ═══════════════════════════════════════════════════════════════════════════════
// ۷ — کارت 19b (۱۴۰۵/۰۸/۰۵، بازبینی کارت ۱۹) + کارت 19c (۱۴۰۵/۰۸/۰۵): دو دورهٔ متفاوت
//     روی دو سازمان متفاوت، به‌علاوهٔ یک دورهٔ CLOSED پیشین روی A —
//
//   سازمان A: دورهٔ فصل جاری **OPEN** (19b)، به‌علاوهٔ دورهٔ فصل *پیش از آن*، **CLOSED**
//     (19c، `ensureClosedPriorPeriod` پایین‌تر) — نه فصل جاری خودش. نسخهٔ اول کارت ۱۹
//     فصل جاری سازمان A را CLOSED می‌ساخت، که *هر* نوشتنِ زندهٔ سازمان A (شمارش انبار
//     کارت ۲۱ ردیف ۳، همهٔ نتیجه‌دادن‌های کارت ۲۲) را با ۴۰۹/CHOICE_REQUIRED روبرو
//     می‌کرد — و چون دورهٔ بعدی سازمان A هم هنوز شروع نشده بود، تنها راهِ خروج بازگشایی
//     می‌ماند؛ 19b همین را با نقل CLOSED به سازمان C درست کرد. سازمان A باقی کار
//     زنده‌سنجی (کارت‌های ۲۱–۲۲ روی نتایج پ۲/پ۳/پ۴/پ۵/پ۶) را روی یک دورهٔ باز می‌خواهد.
//     کارت ۲۱ ردیف ۵ (preflight بستن باید OPEN_INVENTORY_DISCREPANCY ببیند) از همین
//     دورهٔ OPEN سازمان A با یک تلاش زندهٔ بستن تغذیه می‌شود — ۲ مغایرت OPEN سازمان A
//     دست‌نخورده می‌مانند. دورهٔ CLOSED تازهٔ 19c هیچ اثری روی این مسیر ندارد (در فصل
//     دیگری‌ست)؛ تنها برای این است که کارت ۲۲ ردیف ۴ («UNRECORDED_PURCHASE با
//     invoiceDate داخل یک دورهٔ CLOSED → ۴۲۲») حالا روی سازمان A هم قابل‌اجرا باشد —
//     قبل از 19c این مسیر فقط روی سازمان C قابل‌رسیدن بود و آن‌جا دروازهٔ
//     CHOICE_REQUIRED زودتر جواب می‌داد (22b ردیف ۱۰).
//
//   سازمان C: زوج CLOSED(حاوی «الان»)+OPEN(هنوز شروع‌نشده) که قبلاً روی سازمان A بود،
//     حالا اینجاست — کارت ۲۱ ردیف ۴ صریحاً «دورهٔ بسته در یک سازمان جدا» خواسته. سازمان
//     C حالا هم ≥۱ مغایرت OPEN دارد (بخش ۵ پایین‌تر از بخش بالا، `buildOrgCOpenDiscrepancy`)
//     تا CHOICE_REQUIRED/REOPEN_REQUIRED/OPEN_PERIOD_NOT_STARTED روی *همین* سازمان
//     زنده دیده شوند.
//
// 🔴 چرا دورهٔ CLOSED سازمان C مستقیم با Prisma، نه با closePeriod() واقعی: همان دلیل
//    نسخهٔ قبلی — preflightBlocksClose واقعی به‌خاطر OPEN_DISCREPANCY (پ۸ الف، unackable)
//    این بستن را رد می‌کرد. مغایرت سازمان C پیش از این دو ردیف دوره ساخته می‌شود
//    (main() ترتیب را تضمین می‌کند)، یعنی وقتی ساخته شد هنوز هیچ دوره‌ای برای این بازه
//    نبود (عبور خودکار). ستون‌های اسنپ‌شات P&L این دوره عمداً صفر مانده‌اند.
// ═══════════════════════════════════════════════════════════════════════════════
async function ensureOpenCurrentPeriod(orgId: string) {
  const now = new Date()
  const cur = jalaliQuarterOf(now)
  const range = jalaliQuarterRange(cur.jalaliYear, cur.quarter)
  const existing = await db.accountingPeriod.findFirst({ where: { organizationId: orgId, jalaliYear: cur.jalaliYear, quarter: cur.quarter } })
  if (existing) {
    if (existing.status !== 'OPEN') {
      // بازگشت مستقیم به OPEN — اگر این دوره از اجرای قبلیِ همین فیکسچر CLOSED مانده
      // باشد (نسخهٔ پیش از کارت 19b)، closedAt/closedById هم پاک می‌شوند، دقیقاً
      // قرینهٔ بازگشایی (ق۱۴ فاز ۲۱)، فقط مستقیم.
      return db.accountingPeriod.update({ where: { id: existing.id }, data: { status: 'OPEN', closedAt: null, closedById: null } })
    }
    return existing
  }
  return db.accountingPeriod.create({
    data: {
      organizationId: orgId,
      jalaliYear: cur.jalaliYear,
      quarter: cur.quarter,
      startDate: range.startDate,
      endDate: range.endDate,
      status: 'OPEN',
    },
  })
}

async function ensureClosedCurrentPeriod(orgId: string, adminId: string) {
  const now = new Date()
  const cur = jalaliQuarterOf(now)
  const range = jalaliQuarterRange(cur.jalaliYear, cur.quarter)
  const existing = await db.accountingPeriod.findFirst({ where: { organizationId: orgId, jalaliYear: cur.jalaliYear, quarter: cur.quarter } })
  if (existing) {
    if (existing.status !== 'CLOSED') {
      await db.accountingPeriod.update({
        where: { id: existing.id },
        data: { status: 'CLOSED', closedAt: existing.closedAt ?? now, closedById: existing.closedById ?? adminId },
      })
    }
    return db.accountingPeriod.findUniqueOrThrow({ where: { id: existing.id } })
  }
  return db.accountingPeriod.create({
    data: {
      organizationId: orgId,
      jalaliYear: cur.jalaliYear,
      quarter: cur.quarter,
      startDate: range.startDate,
      endDate: range.endDate,
      status: 'CLOSED',
      closedAt: now,
      closedById: adminId,
    },
  })
}

// کارت 19c (۱۴۰۵/۰۸/۰۵): سازمان A هم یک دورهٔ CLOSED می‌گیرد — فصل *پیش از* فصل جاری
// (OPEN) آن، نه فصل جاری خودش (آن همان اشتباه کارت ۱۹ بود که 19b درستش کرد — بخش ۷
// بالا). این دوره کاملاً پیش از هر نوشتنی‌ست که main() با «الان» واقعی ساخته (همهٔ
// اسناد/مغایرت‌های سازمان A داخل فصل جاری‌اند)، پس هیچ ADJUSTMENT/StockMove ای داخلش
// لازم نیست — دقیقاً حرف کارت: «no stock movement needed inside it beyond what the
// CLOSE requires». مثل CLOSED سازمان C، مستقیم با Prisma (نه closePeriod واقعی)، با
// ستون‌های اسنپ‌شات P&L صفر — همان دلیل بخش ۷: این‌جا چیزی برای preflight رد کردن
// نیست (هیچ مغایرتی در این بازه نمی‌افتد)، فقط هدف ایجاد «یک دورهٔ بسته در سازمان A
// که CLOSED باشد» برای کارت ۲۲ ردیف ۴ (UNRECORDED_PURCHASE با invoiceDate داخل یک
// دورهٔ بسته → ۴۲۲) است.
async function ensureClosedPriorPeriod(orgId: string, adminId: string) {
  const now = new Date()
  const cur = jalaliQuarterOf(now)
  const prior = cur.quarter <= 1 ? { jalaliYear: cur.jalaliYear - 1, quarter: 4 } : { jalaliYear: cur.jalaliYear, quarter: cur.quarter - 1 }
  const range = jalaliQuarterRange(prior.jalaliYear, prior.quarter)
  const existing = await db.accountingPeriod.findFirst({ where: { organizationId: orgId, jalaliYear: prior.jalaliYear, quarter: prior.quarter } })
  if (existing) {
    if (existing.status !== 'CLOSED') {
      await db.accountingPeriod.update({
        where: { id: existing.id },
        data: { status: 'CLOSED', closedAt: existing.closedAt ?? now, closedById: existing.closedById ?? adminId },
      })
    }
    return db.accountingPeriod.findUniqueOrThrow({ where: { id: existing.id } })
  }
  return db.accountingPeriod.create({
    data: {
      organizationId: orgId,
      jalaliYear: prior.jalaliYear,
      quarter: prior.quarter,
      startDate: range.startDate,
      endDate: range.endDate,
      status: 'CLOSED',
      closedAt: now,
      closedById: adminId,
    },
  })
}

async function ensureOpenNotStartedNextPeriod(orgId: string) {
  const now = new Date()
  const cur = jalaliQuarterOf(now)
  const next = cur.quarter >= 4 ? { jalaliYear: cur.jalaliYear + 1, quarter: 1 } : { jalaliYear: cur.jalaliYear, quarter: cur.quarter + 1 }
  const range = jalaliQuarterRange(next.jalaliYear, next.quarter)
  const existing = await db.accountingPeriod.findFirst({ where: { organizationId: orgId, jalaliYear: next.jalaliYear, quarter: next.quarter } })
  if (existing) return existing
  return db.accountingPeriod.create({
    data: {
      organizationId: orgId,
      jalaliYear: next.jalaliYear,
      quarter: next.quarter,
      startDate: range.startDate,
      endDate: range.endDate,
      status: 'OPEN',
    },
  })
}

// کارت 19d (۱۴۰۵/۰۸/۰۵): فصل *پیش از* فصل جاری سازمان B، به‌شکل «به‌ظاهر بازگشایی‌شده
// توسط SUPER_ADMIN» — روایت: این دوره یک بار واقعاً بسته شده (closedAt/closedById
// زیر)، سپس super-admin@phase19.verify.local (تنها SUPER_ADMIN این DB، سازمان A) آن
// را بازگشایی کرده — عیناً همان چهار ستونی که reopenPeriod واقعی (گام ۷،
// reopen-period.ts) می‌نویسد: status→OPEN، reopenedAt، reopenedById، reopenCount++،
// entriesReissueRequired=true. closedAt/closedById هرگز پاک نمی‌شوند (ق۱۴ فاز ۱۷ —
// تاریخچه است، نه پرچم)، درست مثل بازگشایی واقعی.
//
// 🔴 عمداً هیچ InventoryValuationSnapshot (PERIOD_END) برای این بازه نوشته نمی‌شود:
// reopenPeriod واقعی دقیقاً همین اسنپ‌شات را حذف می‌کند (گام ۶، reopen-period.ts:432-438)
// — نوشتن و بعد حذفش همان نتیجهٔ نهایی می‌دهد، پس این‌جا مستقیم به آن نتیجه می‌رسیم.
// OPENING_SEED این بازه (section 7 پایین‌تر می‌نویسدش) دست‌نخورده می‌ماند — بازگشایی
// فقط PERIOD_END را حذف می‌کند، نه OPENING_SEED را.
//
// 🔴 عمداً هیچ «فصل بعدِ» OPEN-هنوز-نشروع‌شده‌ای برای سازمان B ساخته نمی‌شود (کارت 19d:
// «no later period») — همین غیاب است که این دوره را latestOpenPeriod می‌کند
// (resolution-period.ts:94-99: جدیدترین OPEN بر اساس startDate؛ سازمان C همیشه با
// فصل بعدش می‌برد، سازمان B چیزی برای رقابت ندارد) و چون endDate آن پیش از «الان»ست،
// open-period-in-past رسیدنی می‌شود — گپ ردیف ۴ card22b-rerun.md.
async function ensureReopenedPriorPeriod(orgId: string, closedById: string, reopenedById: string) {
  const now = new Date()
  const cur = jalaliQuarterOf(now)
  const prior = cur.quarter <= 1 ? { jalaliYear: cur.jalaliYear - 1, quarter: 4 } : { jalaliYear: cur.jalaliYear, quarter: cur.quarter - 1 }
  const range = jalaliQuarterRange(prior.jalaliYear, prior.quarter)
  const existing = await db.accountingPeriod.findFirst({ where: { organizationId: orgId, jalaliYear: prior.jalaliYear, quarter: prior.quarter } })
  if (existing) {
    // ایدمپوتنسی: اگر اجرای قبلی همین اسکریپت قبلاً این دوره را به حالت «بازگشایی‌شده»
    // رسانده، دوباره‌نویسی نمی‌کنیم — چاپ دوبارهٔ همین مقادیر باید عیناً یکی باشد
    // (کارت 19d، «Two runs identical»).
    if (existing.status === 'OPEN' && existing.reopenedAt) return existing
    return db.accountingPeriod.update({
      where: { id: existing.id },
      data: {
        status: 'OPEN',
        closedAt: existing.closedAt ?? now,
        closedById: existing.closedById ?? closedById,
        reopenedAt: now,
        reopenedById,
        reopenCount: (existing.reopenCount ?? 0) + 1,
        entriesReissueRequired: true,
      },
    })
  }
  return db.accountingPeriod.create({
    data: {
      organizationId: orgId,
      jalaliYear: prior.jalaliYear,
      quarter: prior.quarter,
      startDate: range.startDate,
      endDate: range.endDate,
      status: 'OPEN',
      closedAt: now,
      closedById,
      reopenedAt: now,
      reopenedById,
      reopenCount: 1,
      entriesReissueRequired: true,
    },
  })
}

// کارت 19d: نگهبان یک InventoryValuationSnapshot — همان `writeValuationSnapshot`
// واقعی (app/api/inventory/valuation/route.ts POST صدایش می‌زند) را صدا می‌زند، نه
// یک عدد دستی؛ فقط پیش از نوشتن چک می‌کند که @@unique([organizationId, asOf, basis])
// از قبل پر نشده باشد — idempotent بدون تکیه به P2002 (ق۷ پک: ایدمپوتنسی هر بخش
// مستقل است، همان الگوی توابع دوره‌های بالا).
async function ensureValuationSnapshot(orgId: string, asOf: Date, basis: ValuationBasis, createdById: string) {
  const existing = await db.inventoryValuationSnapshot.findUnique({
    where: { organizationId_asOf_basis: { organizationId: orgId, asOf, basis } },
  })
  if (existing) return existing
  return db.$transaction((tx) => writeValuationSnapshot(tx, { organizationId: orgId, asOf, basis, createdById }))
}

// ═══════════════════════════════════════════════════════════════════════════════
// ۸ — خلاصهٔ قابل‌چسباندن.
// ═══════════════════════════════════════════════════════════════════════════════
function lastCostedInboundValue(moves: ValuationMove[], asOf: Date): { unitCost: number | null; value: number; qtyNow: number } {
  const asOfMs = asOf.getTime()
  const relevant = moves.filter((m) => m.createdAt.getTime() <= asOfMs)
  const qtyNow = relevant.reduce((sum, m) => sum + m.qty, 0)
  const lastInbound = [...relevant]
    .filter((m) => m.qty > 0 && m.unitCost !== null)
    .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())[0]
  const unitCost = lastInbound?.unitCost ?? null
  // روش «رفتار امروزِ پیش از پ۱۳» (ق۴ پک): آخرین بهای ورودی × **کل** موجودی — نه فقط
  // محمولهٔ آخر. فقط برای مقایسه با OQ-1 ج چاپ می‌شود؛ هیچ‌جای اپ دیگر این را نمی‌سازد.
  const value = unitCost !== null && qtyNow > 0 ? unitCost * qtyNow : 0
  return { unitCost, value, qtyNow }
}

type PeriodSummary = { id: string; jalaliYear: number; quarter: number; status: string; startDate: Date; endDate: Date }

async function printSummary(ctx: {
  orgA: Awaited<ReturnType<typeof ensureOrgA>>
  orgB: Awaited<ReturnType<typeof ensureOrgB>>
  orgC: Awaited<ReturnType<typeof ensureOrgC>>
  periodOpenA: PeriodSummary
  periodClosedA: PeriodSummary
  periodClosedC: PeriodSummary
  periodOpenNotStartedC: PeriodSummary
  periodReopenedPriorB: PeriodSummary
  periodClosedB: PeriodSummary
}) {
  const { orgA, orgB, orgC, periodOpenA, periodClosedA, periodClosedC, periodOpenNotStartedC, periodReopenedPriorB, periodClosedB } = ctx
  const now = new Date()

  const milkMoves = await db.stockMove.findMany({
    where: { organizationId: orgA.org.id, productId: orgA.productMilk.id },
    select: { productId: true, qty: true, unitCost: true, createdAt: true },
  })
  const milkAvg = movingAverageCostAt(milkMoves, now)
  const milkLegacy = lastCostedInboundValue(milkMoves, now)
  const milkValuation = valueStockAt(milkMoves, now)

  // کارت 19e: ارزش‌گذاری کل سازمان A (نه فقط شیر) — تنها راهِ خواندن uncostedProductCount
  // واقعی سازمان (valueStockAt خودش بر اساس productId گروه‌بندی می‌کند؛ بخش ۸ بالا).
  const allOrgAMoves = await db.stockMove.findMany({
    where: { organizationId: orgA.org.id },
    select: { productId: true, qty: true, unitCost: true, createdAt: true },
  })
  const orgAValuation = valueStockAt(allOrgAMoves, now)
  const uncostedLine = orgAValuation.lines.find((l) => l.productId === orgA.productUncosted.id)

  const discrepancies = await db.inventoryDiscrepancy.findMany({
    where: { organizationId: orgA.org.id },
    select: { id: true, source: true, productId: true, qty: true, status: true, resolutionKind: true, expenseDocId: true },
    orderBy: { createdAt: 'asc' },
  })
  const productNames = await db.product.findMany({
    where: { organizationId: orgA.org.id },
    select: { id: true, name: true, sku: true, stockQty: true, price: true },
  })
  const productById = new Map(productNames.map((p) => [p.id, p]))

  const supplierBalance = await db.purchaseInvoice.findMany({
    where: { organizationId: orgA.org.id, supplierId: orgA.supplier.id, status: 'CONFIRMED' },
    include: { paymentsOut: { select: { amount: true } } },
  })
  const totalInvoiced = supplierBalance.reduce((sum, inv) => sum + inv.total, 0)
  const totalPaid = supplierBalance.reduce((sum, inv) => sum + inv.paymentsOut.reduce((s, p) => s + p.amount, 0), 0)

  const freebieItems = await db.invoiceItem.findMany({
    where: { invoice: { organizationId: orgA.org.id }, isFreebie: true },
    select: { id: true, qty: true, productId: true },
  })

  const invoicePI3 = await db.purchaseInvoice.findFirstOrThrow({ where: { organizationId: orgA.org.id, number: 'VF19A-PI-3' }, include: { items: true } })
  const invoicePI4 = await db.purchaseInvoice.findFirstOrThrow({ where: { organizationId: orgA.org.id, number: 'VF19A-PI-4' }, include: { items: true } })

  const discrepanciesC = await db.inventoryDiscrepancy.findMany({
    where: { organizationId: orgC.org.id },
    select: { id: true, source: true, productId: true, qty: true, status: true },
    orderBy: { createdAt: 'asc' },
  })

  const discrepanciesB = await db.inventoryDiscrepancy.findMany({
    where: { organizationId: orgB.org.id },
    select: { id: true, source: true, productId: true, qty: true, status: true },
    orderBy: { createdAt: 'asc' },
  })

  console.log('\n═══════════════════════ خلاصهٔ فیکسچر فاز ۱۹ — برای چسباندن در VERIFY_ENV.md ═══════════════════════')
  console.log(`organization A: ${orgA.org.name}  id=${orgA.org.id}  slug=${orgA.org.slug}`)
  console.log(`organization B (کنترل): ${orgB.org.name}  id=${orgB.org.id}  slug=${orgB.org.slug}`)
  console.log(`organization C (ایزوله): ${orgC.org.name}  id=${orgC.org.id}  slug=${orgC.org.slug}`)
  console.log('users (رمز مشترک Phase19Verify#1405):')
  console.log(`  ${orgA.admin.email}  role=ADMIN (مدیر)  org=A`)
  console.log(`  ${orgA.operator.email}  role=OPERATOR (اپراتور)  org=A`)
  console.log(`  ${orgA.superAdmin.email}  role=SUPER_ADMIN  org=A (می‌تواند با /api/organizations/active سوییچ کند — کارت 19c)`)
  console.log(`  ${orgB.admin.email}  role=ADMIN  org=B`)
  console.log(`  ${orgC.admin.email}  role=ADMIN  org=C`)

  console.log('\nپ۱۳/OQ-1 — محصول دو-محموله‌ای «شیر خام آزمایشی» (VF19A-00001):')
  console.log(`  qty فعلی = ${milkValuation.lines.find((l) => l.productId === orgA.productMilk.id)?.qty ?? 0}`)
  console.log(`  میانگین متحرک دائمی (OQ-1 ج، امروز) unitCost=${milkAvg}  value=${milkValuation.totalValue.toLocaleString()}`)
  console.log(`  آخرین بهای ورودی × کل موجودی (روش امروز پیش از پ۱۳) unitCost=${milkLegacy.unitCost}  value=${milkLegacy.value.toLocaleString()}`)

  console.log('\nق۱۰ — کارت 19e: ورودی بی‌بها، «کالای بی‌بها — فیکسچر ۱۹e» (VF19A-00007، card23.md ردیف ۲):')
  console.log(`  qty=${uncostedLine?.qty ?? 0}  unitCost=${uncostedLine?.unitCost ?? 'null'}  value=${(uncostedLine?.value ?? 0).toLocaleString()}`)
  console.log(`  uncostedProductCount (سازمان A، کل) = ${orgAValuation.uncostedProductCount}`)
  if (!uncostedLine || uncostedLine.unitCost !== null || uncostedLine.value !== 0) {
    console.error('🔴 کارت 19e: محصول بی‌بها باید unitCost=null و value=0 بماند.')
    process.exitCode = 1
  }
  if (orgAValuation.uncostedProductCount < 1) {
    console.error('🔴 کارت 19e: uncostedProductCount سازمان A باید دست‌کم ۱ باشد — این صفر است.')
    process.exitCode = 1
  }

  console.log('\nproducts (سازمان A):')
  for (const p of productNames) console.log(`  ${p.sku}  ${p.name}  id=${p.id}  stockQty=${p.stockQty}  price=${p.price?.toLocaleString() ?? 'NULL'}`)
  const nullPriceCount = productNames.filter((p) => p.price === null).length
  if (nullPriceCount > 0) {
    console.error(`🔴 ${nullPriceCount} محصول سازمان A هنوز price=NULL دارد — کارت 19c همهٔ آن‌ها را قیمت می‌خواست.`)
    process.exitCode = 1
  }

  console.log('\nsupplier balance (سازمان A، تأمین‌کنندهٔ مشترک همهٔ فاکتورها):')
  console.log(`  supplierId=${orgA.supplier.id}  Σtotal=${totalInvoiced.toLocaleString()}  Σpaid=${totalPaid.toLocaleString()}  مانده=${(totalInvoiced - totalPaid).toLocaleString()}`)

  console.log('\ninventory discrepancies (سازمان A):')
  for (const d of discrepancies) {
    const p = productById.get(d.productId)
    console.log(
      `  id=${d.id}  source=${d.source}  product=${p?.sku ?? d.productId}  qty=${d.qty}  status=${d.status}` +
        (d.resolutionKind ? `  resolvedAs=${d.resolutionKind}` : '') +
        (d.expenseDocId ? `  expenseDocId=${d.expenseDocId}` : ''),
    )
  }
  const openCount = discrepancies.filter((d) => d.status === 'OPEN').length
  console.log(
    `  جمع: ${discrepancies.length} ردیف، ${openCount} باز (OPEN) — کارت ۲۱ ردیف ۵ باید روی دورهٔ OPEN همین سازمان ` +
      'preflight بستن را بزند و OPEN_INVENTORY_DISCREPANCY (کارت ۱۴) را ببیند',
  )
  if (openCount < 1) {
    console.error('🔴 دست‌کم یک مغایرت باید OPEN بماند — این صفر است.')
    process.exitCode = 1
  }

  console.log('\ninventory discrepancies (سازمان C):')
  for (const d of discrepanciesC) {
    console.log(`  id=${d.id}  source=${d.source}  product=${d.productId}  qty=${d.qty}  status=${d.status}`)
  }
  const openCountC = discrepanciesC.filter((d) => d.status === 'OPEN').length
  console.log(`  جمع: ${discrepanciesC.length} ردیف، ${openCountC} باز (OPEN) — برای CHOICE_REQUIRED/REOPEN_REQUIRED/OPEN_PERIOD_NOT_STARTED روی این سازمان`)
  if (openCountC < 1) {
    console.error('🔴 سازمان C هم باید دست‌کم یک مغایرت OPEN داشته باشد (کارت 19b) — این صفر است.')
    process.exitCode = 1
  }

  console.log('\ninventory discrepancies (سازمان B):')
  for (const d of discrepanciesB) {
    console.log(`  id=${d.id}  source=${d.source}  product=${d.productId}  qty=${d.qty}  status=${d.status}`)
  }
  const openCountB = discrepanciesB.filter((d) => d.status === 'OPEN').length
  console.log(`  جمع: ${discrepanciesB.length} ردیف، ${openCountB} باز (OPEN) — کارت 19d: دستورالعمل OPEN_PERIOD_IN_PAST زندهٔ VERIFY_ENV.md روی همین ردیف`)
  if (openCountB < 1) {
    console.error('🔴 سازمان B هم باید دست‌کم یک مغایرت OPEN داشته باشد (کارت 19d) — این صفر است.')
    process.exitCode = 1
  }

  console.log('\nراهنمای کارت‌های ۲۱–۲۳ — کدام مغایرت برای کدام نوع نتیجه:')
  console.log(`  PURCHASE_INVOICE_ERROR (correctedUnitPrice): discrepancy از productX ← purchaseInvoiceId=${invoicePI3.id} purchaseInvoiceItemId=${invoicePI3.items[0]!.id}`)
  console.log(`  SUPPLIER_FREEBIE (OQ-7=ج، حمل سرشکن مجدد): discrepancy از productY ← purchaseInvoiceId=${invoicePI4.id} (فاکتور حمل دارد و ماندهٔ باز هم همین است)`)

  console.log('\nfreebie sale line (OQ-5=ب، کارت‌های ۱۷/۱۸b/۱۸d):')
  console.log(`  تعداد قلم اشانتیون=${freebieItems.length}  Σqty اشانتیون=${freebieItems.reduce((s, i) => s + i.qty, 0)}`)

  // toLocaleString('fa-IR') بی‌پارامتر سال ۴ رقمی را با جداکنندهٔ هزارگان می‌نویسد
  // («۱٬۴۰۵» نه «۱۴۰۵») — useGrouping:false همان رقم‌نویسی فارسیِ بدون جداکننده را می‌دهد.
  const faYear = (n: number) => n.toLocaleString('fa-IR', { useGrouping: false })
  console.log('\nperiods (سازمان A) — کارت 19b: فصل جاری OPEN · کارت 19c: فصل پیش از آن CLOSED:')
  console.log(
    `  OPEN (فصل جاری): id=${periodOpenA.id}  ${faYear(periodOpenA.jalaliYear)} ف${periodOpenA.quarter.toLocaleString('fa-IR')}  status=${periodOpenA.status}  ` +
      `[${periodOpenA.startDate.toISOString()} .. ${periodOpenA.endDate.toISOString()}]`,
  )
  console.log(
    `  CLOSED (فصل پیش از جاری): id=${periodClosedA.id}  ${faYear(periodClosedA.jalaliYear)} ف${periodClosedA.quarter.toLocaleString('fa-IR')}  status=${periodClosedA.status}  ` +
      `[${periodClosedA.startDate.toISOString()} .. ${periodClosedA.endDate.toISOString()}] — کارت ۲۲ ردیف ۴: UNRECORDED_PURCHASE با invoiceDate داخل این بازه باید ۴۲۲ بدهد`,
  )
  console.log('\nperiods (سازمان C) — کارت 19b: دورهٔ بسته منتقل‌شده به اینجا:')
  console.log(
    `  CLOSED حاوی «الان»: id=${periodClosedC.id}  ۱۴۰۵ ف${periodClosedC.quarter.toLocaleString('fa-IR')}  ` +
      `[${periodClosedC.startDate.toISOString()} .. ${periodClosedC.endDate.toISOString()}]`,
  )
  console.log(
    `  OPEN هنوز شروع‌نشده (فصل بعد): id=${periodOpenNotStartedC.id}  ۱۴۰۵ ف${periodOpenNotStartedC.quarter.toLocaleString('fa-IR')}  ` +
      `[${periodOpenNotStartedC.startDate.toISOString()} .. ${periodOpenNotStartedC.endDate.toISOString()}]`,
  )
  console.log('\nperiods (سازمان B) — کارت 19d: فصل جاری CLOSED · فصل پیش از آن OPEN (به‌ظاهر بازگشایی‌شده) · بدون فصل بعد:')
  console.log(
    `  CLOSED (فصل جاری): id=${periodClosedB.id}  ${faYear(periodClosedB.jalaliYear)} ف${periodClosedB.quarter.toLocaleString('fa-IR')}  status=${periodClosedB.status}  ` +
      `[${periodClosedB.startDate.toISOString()} .. ${periodClosedB.endDate.toISOString()}]`,
  )
  console.log(
    `  OPEN (فصل پیش از جاری، بازگشایی‌شده): id=${periodReopenedPriorB.id}  ${faYear(periodReopenedPriorB.jalaliYear)} ف${periodReopenedPriorB.quarter.toLocaleString('fa-IR')}  status=${periodReopenedPriorB.status}  ` +
      `[${periodReopenedPriorB.startDate.toISOString()} .. ${periodReopenedPriorB.endDate.toISOString()}] — latestOpenPeriod (resolution-period.ts) چون فصل بعدی برای B نیست؛ ` +
      'endDate آن پیش از «الان» ⟹ open-period-in-past روی «دورهٔ جاری»',
  )
  console.log('═══════════════════════════════════════════════════════════════════════════════════\n')
}

async function main() {
  const orgA = await ensureOrgA()
  const orgB = await ensureOrgB()
  const orgC = await ensureOrgC()

  await buildOrgADocuments(orgA)
  await buildOrgBDocuments(orgB)
  await buildOrgCDocuments(orgC)

  await buildShortProductionOrder(orgA)
  await buildStockCountShortageAndResolveWastage(orgA)
  await buildOrgAUncostedInbound(orgA) // کارت 19e — باید پیش از بخش ۷ (دوره‌ها) اجرا شود، همان دلیل بالا.
  await buildOrgCOpenDiscrepancy(orgC)
  await buildOrgBOpenDiscrepancy(orgB) // کارت 19d — باید پیش از بخش ۷ (دوره‌های B) اجرا شود، همان دلیل C.

  // 🔴 ترتیب: دوره‌ها همیشه آخر — همهٔ نوشتن‌های بالا به «الان» واقعی نیاز دارند که
  // هنوز هیچ دورهٔ CLOSED ای آن را نپوشانده (بخش ۷ بالاتر توضیح کامل می‌دهد).
  //
  // کارت 19b: سازمان A فصل جاری را فقط OPEN می‌گیرد؛ زوج CLOSED/OPEN-not-started روی
  // سازمان C است. کارت 19c: سازمان A یک دورهٔ CLOSED دیگر هم می‌گیرد — فصل *پیش از*
  // فصل جاری‌اش، نه خودش — که با فصل جاری هم‌پوشانی ندارد، پس ترتیب این سه خط مهم نیست.
  const periodOpenA = await ensureOpenCurrentPeriod(orgA.org.id)
  const periodClosedA = await ensureClosedPriorPeriod(orgA.org.id, orgA.admin.id)
  const periodClosedC = await ensureClosedCurrentPeriod(orgC.org.id, orgC.admin.id)
  const periodOpenNotStartedC = await ensureOpenNotStartedNextPeriod(orgC.org.id)

  // کارت 19d: سازمان B — فصل *پیش از* جاری «بازگشایی‌شده» (OPEN)، فصل جاری CLOSED،
  // بی‌هیچ فصل بعد. ترتیب روایی (پیش از این‌که مستقیم با Prisma نوشته شود): پیش از
  // جاری بسته شد، جاری بسته شد، بعد پیش از جاری بازگشایی شد — همان چیزی که دو خط
  // زیر و اسنپ‌شات‌های بعدش مدل می‌کنند.
  const periodReopenedPriorB = await ensureReopenedPriorPeriod(orgB.org.id, orgB.admin.id, orgA.superAdmin.id)
  const periodClosedB = await ensureClosedCurrentPeriod(orgB.org.id, orgB.admin.id)
  // OPENING_SEED دورهٔ پیش از جاری (اولین دورهٔ تاریخ سازمان B) — بازگشایی آن را حذف
  // نمی‌کند (reopen-period.ts گام ۶ فقط PERIOD_END را حذف می‌کند). PERIOD_END دورهٔ
  // جاری — برای بستن همان دوره لازم است و هیچ اقدام بعدی آن را حذف نمی‌کند. PERIOD_END
  // دورهٔ پیش از جاری عمداً نوشته نمی‌شود (توضیح کامل بالای ensureReopenedPriorPeriod).
  await ensureValuationSnapshot(orgB.org.id, periodReopenedPriorB.startDate, 'OPENING_SEED', orgB.admin.id)
  await ensureValuationSnapshot(orgB.org.id, periodClosedB.endDate, 'PERIOD_END', orgB.admin.id)

  await printSummary({
    orgA,
    orgB,
    orgC,
    periodOpenA,
    periodClosedA,
    periodClosedC,
    periodOpenNotStartedC,
    periodReopenedPriorB,
    periodClosedB,
  })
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
