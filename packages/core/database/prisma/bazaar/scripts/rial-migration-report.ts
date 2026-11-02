// کارت ۰۲ — گزارش pre-migration «ریال ×۱۰» (OQ-15 = ج): روی production، اجرای دستی
// migration ۲۰۲۶۱۱۰۱۰۰۰۱۰۰ («rial_convert_amounts») فقط **بعد** از خوانده‌شدن این
// گزارش توسط یک انسان مجاز است. این فایل فقط می‌خواند — هیچ `UPDATE`، هیچ `APPLY=1`،
// هیچ نوشتنی در هیچ مسیری ندارد؛ برخلاف `restore-aaween-avin-base-prices.ts` که این
// فایل کپی‌شان الگویش است، این‌جا حتی حالت نوشتن هم وجود ندارد — نوشتن کار خود
// migration است (OQ-15 = ج: «گزارش dry-run اجباری پیش از APPLY=1»، و اینجا APPLY
// اصلاً معنی ندارد چون چیزی نمی‌نویسیم).
//
// spec: docs/bazaar/tasks/rial/PACK.md §Inventory A (۹۲ ستون) · §«۱» (سقف safe-integer) ·
// docs/bazaar/tasks/rial/cards/02.md
import { PrismaPg } from '@prisma/adapter-pg'
import { PrismaClient } from '@prisma/bazaar-client'

// ───── نگهبان دیتابیس — الگوی phase19-verify-fixture.ts:80-95، با امکان override ─────
// پیش‌فرض bazaar_rial_verify؛ برای هر دیتابیس دیگری (سنجش روی یک کپی شخصی، یا در
// نهایت روی production) باید عمداً ALLOW_DB=<همان‌نام> داده شود — یک رد خطا بهتر از
// یک گزارش اشتباه‌خوانده‌شده روی دیتابیس غلط است.
const DEFAULT_DB_NAME = 'bazaar_rial_verify'

function assertKnownDatabaseUrl(): string {
  const url = process.env.BAZAAR_DATABASE_URL
  if (!url) {
    console.error('🔴 BAZAAR_DATABASE_URL تنظیم نشده — این گزارش بدون آن اصلاً اجرا نمی‌شود.')
    process.exit(1)
  }
  let dbName: string
  try {
    dbName = new URL(url).pathname.replace(/^\//, '')
  } catch {
    console.error(`🔴 BAZAAR_DATABASE_URL نامعتبر است: ${url}`)
    process.exit(1)
  }
  const allowed = process.env.ALLOW_DB || DEFAULT_DB_NAME
  if (dbName !== allowed) {
    console.error(
      `🔴 رد شد: این گزارش فقط روی «${allowed}» اجازهٔ خوانده‌شدن دارد (دیتابیس درخواستی: «${dbName}»).\n` +
        `   برای یک دیتابیس دیگر عمداً ALLOW_DB=${dbName} بدهید — این گزارش چیزی نمی‌نویسد، پس` +
        '   ریسک واقعی فقط خواندن داده‌ی اشتباه و نتیجه‌گیری غلط است.',
    )
    process.exit(1)
  }
  return url
}

const DATABASE_URL = assertKnownDatabaseUrl()
const adapter = new PrismaPg({ connectionString: DATABASE_URL })
const db = new PrismaClient({ adapter })

// بیشینهٔ ریالی که بدون از دست رفتن دقت در یک number جاوااسکریپت جا می‌شود — همان سقفی
// که apps/bazaar/lib/money/decimal.ts `toRial()` بالاتر از آن throw می‌کند (کارت ۰۱b).
// عمداً این‌جا هم‌عدد ثابت می‌ماند، نه import از apps/bazaar: این یک اسکریپت دیتابیس
// است، نه کد برنامه، و packages/** نباید به apps/** گره بخورد.
const MAX_SAFE_RIAL = Number.MAX_SAFE_INTEGER // ۹,۰۰۷,۱۹۹,۲۵۴,۷۴۰,۹۹۱

// ۹۲ ستون پولی — عیناً فهرست کارت ۰۱ / `PACK.md` §Inventory A، به همان ترتیب جدولی،
// و همان ۹۲ ستونی که migration ۲۰۲۶۱۱۰۱۰۰۰۱۰۰ ×۱۰ می‌کند. اگر این فهرست و آن migration
// از هم جدا بیفتند، این گزارش چیزی را می‌سنجد که migration واقعی نیست.
const MONEY_COLUMNS: Array<[table: string, columns: string[]]> = [
  ['AccountingPeriod', [
    'openingInventoryValue', 'purchasesValue', 'closingInventoryValue', 'cogs', 'revenue',
    'grossProfit', 'periodExpenses', 'netProfit', 'depreciationExpense', 'operatingProfit',
    'nonOperatingIncome', 'nonOperatingExpense', 'wastageExpense',
  ]],
  ['AssetDisposal', ['proceeds', 'bookValueAtDisposal', 'result']],
  ['CapitalMove', ['amount']],
  ['Category', ['pricingThreshold', 'pricingStepBelow', 'pricingStepAtOrAbove']],
  ['DepreciationEntry', ['amount', 'openingBookValue', 'closingBookValue']],
  ['DepreciationRun', ['totalAmount']],
  ['ExpenseAllocation', ['amount']],
  ['ExpenseDoc', ['amount']],
  ['FixedAsset', ['cost', 'salvageValue', 'priorAccumulatedDepreciation']],
  ['ImportBatchItem', ['unitPrice', 'amount', 'discountAmount', 'netAmount']],
  ['InventoryValuationLine', ['unitCost', 'value']],
  ['InventoryValuationSnapshot', ['totalValue']],
  ['Invoice', ['subtotal', 'discount', 'total', 'customerAmount', 'discountAmount', 'eligibleAmount', 'sponsorAmount']],
  ['InvoiceItem', ['unitPrice', 'lineTotal', 'purchaseUnitCost', 'discountAmount']],
  ['Organization', ['cashRoundingStep', 'pricingThreshold', 'pricingStepBelow', 'pricingStepAtOrAbove']],
  ['Payment', ['amount']],
  ['PaymentOut', ['amount']],
  ['PriceCampaign', ['roundStep', 'charmDelta']],
  ['Product', ['price', 'purchasePrice', 'currentUnitCost']],
  ['ProductionInput', ['unitCost', 'amount']],
  ['ProductionOrder', ['totalCost', 'outputUnitCost']],
  ['ProfitDistribution', ['weightedCapital', 'managementAmount', 'capitalAmount', 'total', 'lossRecoveryAmount']],
  ['PurchaseInvoice', ['subtotal', 'discount', 'total']],
  ['PurchaseInvoiceItem', ['unitPrice', 'amount', 'discountAmount', 'netAmount', 'allocatedExpense', 'landedUnitCost']],
  ['SalesReturn', ['refundCustomer', 'refundSponsor', 'reversedDiscount', 'eligibleAmount', 'totalAmount']],
  ['SalesReturnItem', ['unitPrice', 'lineTotal', 'purchaseUnitCost', 'discountAmount']],
  ['Shift', ['openingCash', 'countedCash', 'expectedCash', 'difference']],
  ['SponsorAgreement', ['ceilingPerPerson']],
  ['SponsorBeneficiary', ['usedCeiling']],
  ['StockMove', ['unitCost']],
]

const TOTAL_COLUMNS = MONEY_COLUMNS.reduce((n, [, cols]) => n + cols.length, 0)

type ColumnStat = {
  table: string
  column: string
  rows: number
  min: number | null
  max: number | null
  overflowAfterX10: number
}

type RawStat = { rows: bigint | number; min: string | null; max: string | null; overflow: bigint | number }

async function statColumn(table: string, column: string): Promise<ColumnStat> {
  const sql =
    `SELECT COUNT(*)::bigint AS rows, MIN("${column}")::text AS min, MAX("${column}")::text AS max, ` +
    `COUNT(*) FILTER (WHERE "${column}" * 10 > ${MAX_SAFE_RIAL})::bigint AS overflow ` +
    `FROM "${table}"`
  const result = await db.$queryRawUnsafe<RawStat[]>(sql)
  const r = result[0]
  return {
    table,
    column,
    rows: Number(r.rows),
    min: r.min === null ? null : Number(r.min),
    max: r.max === null ? null : Number(r.max),
    overflowAfterX10: Number(r.overflow),
  }
}

type OrgRow = {
  id: string
  slug: string
  displayTomanInsteadOfRial: boolean
  tomanDisplayScope: string
}

async function main() {
  console.log(`\n=== گزارش پیش‌از‌اجرا — migration 20261101000100_rial_convert_amounts ===`)
  console.log(`دیتابیس: ${new URL(DATABASE_URL).pathname.replace(/^\//, '')}`)
  console.log(`سقف safe-integer (MAX_SAFE_RIAL): ${MAX_SAFE_RIAL.toLocaleString('en-US')} ریال\n`)

  const stats: ColumnStat[] = []
  for (const [table, columns] of MONEY_COLUMNS) {
    for (const column of columns) {
      stats.push(await statColumn(table, column))
    }
  }

  console.log(`--- ۱) ۹۲ ستون پولی (${stats.length} ردیف، باید ${TOTAL_COLUMNS} باشد) ---`)
  console.table(
    stats.map((s) => ({
      table: s.table,
      column: s.column,
      rows: s.rows,
      min: s.min,
      max: s.max,
      overflow_after_x10: s.overflowAfterX10,
    })),
  )

  const overflowing = stats.filter((s) => s.overflowAfterX10 > 0)

  console.log(`\n--- ۲) تنظیم نمایش تومان روی Organization (قبل → بعد) ---`)
  const orgs = await db.$queryRawUnsafe<OrgRow[]>(
    'SELECT "id", "slug", "displayTomanInsteadOfRial", "tomanDisplayScope" FROM "Organization" ORDER BY "slug"',
  )
  console.table(
    orgs.map((o) => ({
      slug: o.slug,
      'displayTomanInsteadOfRial (قبل)': o.displayTomanInsteadOfRial,
      'tomanDisplayScope (قبل)': o.tomanDisplayScope,
      'displayTomanInsteadOfRial (بعد)': true,
      'tomanDisplayScope (بعد)': 'INVOICE_AND_PRINT',
    })),
  )
  console.log(`(${orgs.length} سازمان — migration بی‌WHERE روی همه می‌نویسد.)\n`)

  if (stats.length !== TOTAL_COLUMNS) {
    console.error(`🔴 ${stats.length} ستون سنجیده شد، نه ${TOTAL_COLUMNS} — فهرست MONEY_COLUMNS با کارت ۰۱ هم‌راستا نیست.`)
    await db.$disconnect()
    process.exit(1)
  }

  if (overflowing.length > 0) {
    console.error(
      `🔴 ${overflowing.length} ستون بعد از ×۱۰ از سقف safe-integer رد می‌شود — ` +
        'toRial() کارت ۰۱b روی این ردیف‌ها بعد از migration throw می‌کند:',
    )
    for (const s of overflowing) {
      console.error(`   - "${s.table}"."${s.column}": ${s.overflowAfterX10} ردیف (max=${s.max})`)
    }
    await db.$disconnect()
    process.exit(1)
  }

  console.log('✅ هیچ ستونی بعد از ×۱۰ از سقف safe-integer رد نمی‌شود. اجرای migration بی‌خطر است (از این نظر).')
  await db.$disconnect()
}

main().catch(async (err) => {
  console.error('🔴 گزارش با خطا متوقف شد:', err)
  await db.$disconnect()
  process.exit(1)
})
