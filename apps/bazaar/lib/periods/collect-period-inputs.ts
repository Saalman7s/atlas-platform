// فاز ۱۷ گام ۵ — کوئری‌های جمع‌آوری ورودی‌های صورت سود و زیان یک دوره، و پیش‌بررسی
// (preflight) پیش از بستن.
//
// 🔴 این فایل **تنها جای این مخزن** است که وضعیت‌ها (CONFIRMED/DRAFT/CANCELLED) و
// ستون‌های تاریخ ق۳ پک را می‌داند. کارت ۰۸ (گزارش دوره، app/api/reports/period/route.ts)
// از همین تابع import می‌کند و کوئری خودش را نمی‌نویسد — وگرنه دو عدد «یکسان» دیر یا
// زود از هم فاصله می‌گیرند (ق۶ پک: یک تابع محاسبه می‌کند، collectPeriodInputs یک‌جا
// جمع می‌کند). امضای `collectPeriodInputs(client, organizationId, range)` را کارت ۰۸
// از قبل commit کرده — این‌جا همان امضا حفظ شده، نه یک امضای جدید.
//
// 🔴 ق۱ — عبارت تولید این‌جا Σ ExpenseAllocation.amount روی سفارش‌های تولید CONFIRMED
// است، هرگز ستون «کل بهای تمام‌شدهٔ» خودِ سفارش تولید (دوباره‌شماری — توضیح کامل در
// lib/periods/period-pl.ts). 🔴 ق۴ — خریدها Σ (netAmount + allocatedExpense) است،
// هرگز qty × (بهای واحدِ گردشده‌ی تحویل‌شده).
//
// جدول ق۳ (یک کلون‌مدار — StockMove.createdAt — برای هر چیزی که سمت انبار دارد):
//   revenue            | Invoice−SalesReturn CONFIRMED | هرکدام روی confirmedAt خودش
//   purchasesValue     | PurchaseInvoiceItem، والد CONFIRMED | PurchaseInvoice.confirmedAt
//   production term    | ExpenseAllocation، والد ProductionOrder CONFIRMED | .confirmedAt
//   periodExpenses     | ExpenseDoc، expenseCategory.kind=PERIOD_COST | ExpenseDoc.occurredAt
//   opening/closing    | InventoryValuationSnapshot (ق۲) | snapshot.asOf
//   depreciationExpense (فاز ۲۱) | Σ DepreciationRun.totalAmount | run.jalaliYear/jalaliMonth
//     داخل ماه‌های `jalaliMonthsInRange(range)` — هرگز createdAt (ق۳ پک فاز ۲۱: اجرای
//     Mehr برای Shahrivar باید در دورهٔ Shahrivar بنشیند). این عدد یک تفکیک نمایشی از
//     periodExpenses است، نه ترم جدا — fixed-assets.md §۵-۲/§۵-۴.
//   wastageExpense (فاز ۱۹ کارت ۰۸) | Σ ExpenseDoc.amount دستهٔ سیستمی «ضایعات انبار» | ExpenseDoc.occurredAt
//     کلید روی expenseCategoryId همان دستهٔ سیستمی (wastage-expense-category.ts)، هرگز
//     روی عنوان سند — دقیقاً همان مرز depreciationExpense بالا: این عدد هم از قبل داخل
//     periodExpenses نشسته، فقط تفکیک نمایشی است، نه ترم جدا (🔴 PACK.md «The one thing»).
//   nonOperatingIncome/Expense (فاز ۲۱، ق۱۰) | Σ AssetDisposal.result (مثبت/منفی) | disposedAt،
//     هرگز createdAt — همان ساعت ق۳. تنها منبع هر دو ستون غیرعملیاتی AccountingPeriod.
//
// Preflight به‌جای confirmedAt از تاریخ **سند** استفاده می‌کند (invoiceDate/producedAt)
// چون DRAFT هیچ confirmedAt ندارد — و `<= endDate`، نه «داخل دوره» (ق۳).
import type { Tx } from '@/lib/db'
import { sumRial } from '@/lib/money/decimal'
import { getJalaliMonth, getJalaliYear, toJalali } from '@atlas/persian-date'
import type { JalaliRange } from './jalali-quarter'
import type { PeriodPLInput } from './period-pl'
import { validateProfitShares } from '@/lib/capital/share-settings'
import { computeStockValuation } from '@/lib/inventory/write-valuation-snapshot'
import { WASTAGE_EXPENSE_CATEGORY_NAME } from '@/lib/inventory/wastage-expense-category'
import type { DepreciableAsset } from '@/lib/assets/depreciation-schedule'
import {
  resolvePeriodDepreciation,
  jalaliMonthsInRange,
  type DepreciationCoverage,
  type JalaliMonth,
  type PeriodDepreciationRunFact,
} from '@/lib/assets/period-depreciation'


/** عیناً `JALALI_MONTH_NAMES` در `lib/assets/run-depreciation.ts` (کارت ۰۵) — آن ثابت
 *  export نشده و آن فایل مالِ این کارت نیست، پس این‌جا دوباره، نه import شده. */
const JALALI_MONTH_NAMES = [
  'فروردین',
  'اردیبهشت',
  'خرداد',
  'تیر',
  'مرداد',
  'شهریور',
  'مهر',
  'آبان',
  'آذر',
  'دی',
  'بهمن',
  'اسفند',
] as const

function jalaliMonthLabel(m: JalaliMonth): string {
  return `${JALALI_MONTH_NAMES[m.jalaliMonth - 1]} ${m.jalaliYear.toLocaleString('fa-IR')}`
}

export type PreflightFindingCode =
  | 'DRAFT_PURCHASE_INVOICE'
  | 'DRAFT_PRODUCTION_ORDER'
  | 'PRECEDING_PERIOD_OPEN'
  | 'PRECEDING_PERIOD_MISSING'
  | 'OPENING_SEED_MISSING'
  | 'PERIOD_END_SNAPSHOT_MISSING'
  | 'PRODUCT_COST_LEAK'
  | 'NO_ACTIVE_STAKEHOLDERS'
  | 'INVALID_PROFIT_SHARES'
  | 'DEPRECIATION_MONTHS_MISSING'
  // فاز ۱۹ کارت ۱۴ (پ۸ الف، ق۹ پک): ≥۱ `InventoryDiscrepancy` با status=OPEN که
  // `createdAt <= range.endDate` — `'blocker'` همیشه، هیچ‌وقت ackable (ق۹: این کد
  // عمداً در هیچ enum/زودِ تاییدیه‌ای وارد نمی‌شود).
  | 'OPEN_INVENTORY_DISCREPANCY'

/**
 * فاز ۲۱ کارت ۲۴ (ق۷ پک، 🔴 superseded by ۰۴'s answer to س۳ 1405/07/28): `'blocker'`
 * یعنی بستن اصلاً اتفاق نمی‌افتد؛ `'warning'` یعنی بستن با تاییدیهٔ صریح کاربر روی
 * همین `code` ادامه می‌یابد (`close-period.ts`، `acknowledgedWarnings`). هر کد امروز
 * `'blocker'` است جز `DEPRECIATION_MONTHS_MISSING`.
 */
export type PreflightFindingSeverity = 'blocker' | 'warning'

export interface PreflightFinding {
  code: PreflightFindingCode
  severity: PreflightFindingSeverity
  /** پیام فارسی — همیشه سند/دوره/ذی‌نفع مقصر را نام می‌برد، هرگز فقط یک شمارش. */
  message: string
}

/** شش عدد `computePeriodPL` به‌علاوهٔ دو شمارندهٔ ارزش‌گذاری — همان دو فیلدی که کارت ۰۸
 *  مستقیم از `inputs` (نه از `pl`) می‌خواند، چون `computePeriodPL` چیزی دربارهٔ شمارش
 *  کالای بدون‌بها یا منفی نمی‌داند (مرز ق۶: آن فرمول خالص است). */
export interface PeriodInputs extends PeriodPLInput {
  uncostedProductCount: number
  negativeQtyProductCount: number
  /** فاز ۲۱ — Σ `DepreciationRun.totalAmount` داخل دوره؛ از قبل در `periodExpenses`
   *  نشسته (یک کسر اضافه نیست)، فقط تفکیک نمایشی برای قید روی صفحهٔ بستن. */
  depreciationExpense: number
  /** فاز ۱۹ کارت ۰۸ — Σ `ExpenseDoc.amount` دستهٔ سیستمی «ضایعات انبار» داخل دوره؛ از
   *  قبل در `periodExpenses` نشسته (یک کسر اضافه نیست)، فقط تفکیک نمایشی — دقیقاً همان
   *  نقشِ `depreciationExpense` بالا. */
  wastageExpense: number
  depreciationCoverage: DepreciationCoverage
  /** فاز ۲۱ کارت ۳۶ — تعداد کل `FixedAsset`ی که این سازمان تا به‌حال داشته (ق۵). */
  depreciationAssetCount: number
  /** فاز ۲۱ کارت ۳۶ (OQ-6 = ب) — `true` یعنی `assetCount > 0` ولی هیچ ماهِ این دوره
   *  انتظار استهلاک نمی‌رفت؛ کارت ۴۳ از همین پرچم قید اطلاعاتی می‌سازد، نه از
   *  محاسبهٔ دوباره. */
  depreciationNoneSubject: boolean
}

const fa = (n: number) => n.toLocaleString('fa-IR')

/**
 * ماه‌های جلالیِ `range`، `assetCount` سازمان، دارایی‌های **در خدمت** (برای تشخیص
 * ماهِ «انتظاررفته»، ق۱۳ بند ۱) و اجراهای استهلاکِ آن ماه‌ها را می‌خواند و
 * `resolvePeriodDepreciation` (کارت ۰۳/۳۶، خالص) را روی آن‌ها صدا می‌زند — هم
 * `collectPeriodInputs` هم `runPeriodPreflight` از همین یک تابع عبور می‌کنند (ق۶ پک).
 */
async function resolveDepreciationForRange(tx: Tx, organizationId: string, range: JalaliRange) {
  const months = jalaliMonthsInRange(range)

  const [assetCount, assetRows, runRows] = await Promise.all([
    // ق۵ — بدون قید دیگری؛ «نه مشمول» و واگذارشده‌ها هم این‌جا شمرده می‌شوند.
    tx.fixedAsset.count({ where: { organizationId } }),
    // همان `where`ی که کارت ۳۵ روی `computeDepreciationRun` گذاشت، منهای `status`:
    // دارایی واگذارشده هم تا ماه واگذاری‌اش می‌تواند «انتظار رفته» باشد.
    tx.fixedAsset.findMany({
      where: { organizationId, depreciationStartJalaliYear: { not: null } },
      select: {
        cost: true,
        salvageValue: true,
        method: true,
        usefulLifeYears: true,
        annualRatePercent: true,
        depreciationStartJalaliYear: true,
        depreciationStartJalaliMonth: true,
        priorAccumulatedDepreciation: true,
        disposal: { select: { disposedAt: true } },
      },
    }),
    tx.depreciationRun.findMany({
      where: {
        organizationId,
        // ۵-۴: فقط ماه‌های داخل دوره، به‌صورت {jalaliYear, jalaliMonth} — هرگز periodStart/
        // periodEnd (createdAt-مانند) و هرگز بازهٔ تاریخ میلادی.
        OR: months.map((m) => ({ jalaliYear: m.jalaliYear, jalaliMonth: m.jalaliMonth })),
      },
      select: { jalaliYear: true, jalaliMonth: true, totalAmount: true },
    }),
  ])

  const assets: DepreciableAsset[] = assetRows.map((row) => {
    // 🔴 گارد دفاعی مثل `run-depreciation.ts`: نوع Prisma بر اساس `where` بالا تنگ
    // نمی‌شود، پس این‌جا هم به‌صراحت رد می‌شویم — نباید هرگز اتفاق بیفتد.
    if (row.depreciationStartJalaliYear === null || row.depreciationStartJalaliMonth === null) {
      throw new Error('resolveDepreciationForRange: دارایی بدون تاریخ شروع از where رد شده')
    }
    return {
      cost: row.cost,
      salvageValue: row.salvageValue,
      method: row.method,
      usefulLifeYears: row.usefulLifeYears,
      annualRatePercent: row.annualRatePercent,
      depreciationStartJalaliYear: row.depreciationStartJalaliYear,
      depreciationStartJalaliMonth: row.depreciationStartJalaliMonth,
      priorAccumulatedDepreciation: row.priorAccumulatedDepreciation,
      // disposedAt میلادی را هرگز toISOString نمی‌کنیم — فقط getJalaliYear/Month،
      // عیناً مرزی که بالای فایل برای ق۳ نوشته شده.
      disposedAtJalaliYear: row.disposal ? getJalaliYear(row.disposal.disposedAt) : null,
      disposedAtJalaliMonth: row.disposal ? getJalaliMonth(row.disposal.disposedAt) : null,
    }
  })

  const runs: PeriodDepreciationRunFact[] = runRows
  return resolvePeriodDepreciation({ months, runs, assetCount, assets })
}

// ───────────────────────────── ق۲: زنجیرهٔ موجودی ابتدای دوره ─────────────────────────

interface PrecedingResolution {
  openingInventoryValue: number
  finding: PreflightFinding | null
}

/**
 * ق۲ — openingInventoryValue:
 *   • دورهٔ N>1: closingInventoryValue **ذخیره‌شدهٔ** دورهٔ بستهٔ درست‌قبلی (هرگز دوباره
 *     محاسبه نمی‌شود — BRIEF ت۶). دورهٔ درست‌قبلی = آخرین AccountingPeriod با
 *     endDate < startDate همین دوره؛ چون جلالی‌کوارترها پیوسته‌اند (کارت ۰۲)،
 *     endDate آن دقیقاً startDate−۱میلی‌ثانیه است — نبودِ این تطابق یعنی حفره در زنجیره.
 *   • دورهٔ اول سازمان (هیچ دورهٔ قبلی‌ای در کل تاریخ سازمان نیست): اسنپ‌شات
 *     OPENING_SEED در startDate، تولیدشده با همان valueStockAt (کارت ۰۴).
 */
async function resolveOpeningInventoryValue(
  tx: Tx,
  organizationId: string,
  range: JalaliRange,
): Promise<PrecedingResolution> {
  const preceding = await tx.accountingPeriod.findFirst({
    where: { organizationId, endDate: { lt: range.startDate } },
    orderBy: { endDate: 'desc' },
    select: { jalaliYear: true, quarter: true, status: true, endDate: true, closingInventoryValue: true },
  })

  if (!preceding) {
    // هیچ دورهٔ قبلی‌ای برای این سازمان نیست — دورهٔ اول.
    const seed = await tx.inventoryValuationSnapshot.findUnique({
      where: { organizationId_asOf_basis: { organizationId, asOf: range.startDate, basis: 'OPENING_SEED' } },
      select: { totalValue: true },
    })
    if (!seed) {
      return {
        openingInventoryValue: 0,
        finding: {
          code: 'OPENING_SEED_MISSING',
          severity: 'blocker',
          message: `این اولین دورهٔ مالی این سازمان است و اسنپ‌شات ارزش‌گذاری اولیهٔ موجودی (OPENING_SEED) در تاریخ ${toJalali(range.startDate)} ثبت نشده است — پیش از بستن، آن را از «ارزش‌گذاری موجودی» بسازید`,
        },
      }
    }
    return { openingInventoryValue: seed.totalValue, finding: null }
  }

  const expectedPrecedingEndMs = range.startDate.getTime() - 1
  if (preceding.endDate.getTime() !== expectedPrecedingEndMs) {
    return {
      openingInventoryValue: 0,
      finding: {
        code: 'PRECEDING_PERIOD_MISSING',
        severity: 'blocker',
        message: `دورهٔ مالی درست پیش از این دوره ساخته نشده است — زنجیرهٔ دوره‌ها باید پیوسته باشد (آخرین دورهٔ موجود تا ${toJalali(preceding.endDate)} می‌رسد)`,
      },
    }
  }

  if (preceding.status !== 'CLOSED') {
    return {
      openingInventoryValue: 0,
      finding: {
        code: 'PRECEDING_PERIOD_OPEN',
        severity: 'blocker',
        message: `دورهٔ ${fa(preceding.jalaliYear)} فصل ${fa(preceding.quarter)} — درست پیش از این دوره — هنوز باز است و باید پیش از این دوره بسته شود`,
      },
    }
  }

  return { openingInventoryValue: preceding.closingInventoryValue, finding: null }
}

// ───────────────────────────── ق۲: ارزش موجودی پایان دوره ─────────────────────────────

interface ClosingResolution {
  closingInventoryValue: number
  uncostedProductCount: number
  negativeQtyProductCount: number
}

/**
 * closingInventoryValue — ق۳: از InventoryValuationSnapshot (basis=PERIOD_END، asOf=endDate)،
 * هرگز دوباره‌محاسبه‌شده برای یک دورهٔ بسته. وقتی چنین اسنپ‌شاتی هنوز نیست (گزارش زندهٔ
 * کارت ۰۸ روی دورهٔ باز یا یک ماه)، همان valueStockAt را مستقیم روی دفتر StockMove اجرا
 * می‌کنیم — دقیقاً همان تابعی که هر اسنپ‌شات دیگر هم استفاده می‌کند (ق۶: یک تابع محاسبه
 * می‌کند؛ computeStockValuation کارت ۰۵ است، این‌جا دوباره تایپ نشده).
 */
async function resolveClosingInventoryValue(
  tx: Tx,
  organizationId: string,
  range: JalaliRange,
): Promise<ClosingResolution> {
  const frozen = await tx.inventoryValuationSnapshot.findUnique({
    where: { organizationId_asOf_basis: { organizationId, asOf: range.endDate, basis: 'PERIOD_END' } },
    select: { totalValue: true, uncostedProductCount: true, negativeQtyProductCount: true },
  })
  if (frozen) {
    return {
      closingInventoryValue: frozen.totalValue,
      uncostedProductCount: frozen.uncostedProductCount,
      negativeQtyProductCount: frozen.negativeQtyProductCount,
    }
  }

  const live = await computeStockValuation(tx, organizationId, range.endDate)
  return {
    closingInventoryValue: live.totalValue,
    uncostedProductCount: live.uncostedProductCount,
    negativeQtyProductCount: live.negativeQtyProductCount,
  }
}

// ───────────────────────────── فاز ۱۹ کارت ۰۸: تفکیک نمایشی ضایعات ────────────────────

/**
 * Σ `ExpenseDoc.amount` دستهٔ سیستمی «ضایعات انبار» این سازمان، داخل `range`
 * (روی `ExpenseDoc.occurredAt`، همان ستون ق۳ که `periodExpenses` خودش رویش جمع می‌زند).
 *
 * 🔴 کلید همیشه `expenseCategoryId` دستهٔ سیستمی است، هرگز عنوان سند — یک سندِ دستی با
 * همان عنوان «ضایعات …» که کاربر مستقیم از «سند هزینه» ساخته باشد، دستهٔ دیگری دارد و
 * این‌جا شمرده نمی‌شود (دقیقاً سنجهٔ کارت). سازمانی که هنوز هیچ نتیجهٔ ضایعاتی نداشته
 * دسته‌اش اصلاً وجود ندارد — `0` بی‌کوئری دوم برمی‌گردد.
 */
async function resolveWastageExpense(tx: Tx, organizationId: string, range: JalaliRange): Promise<number> {
  const category = await tx.expenseCategory.findFirst({
    where: { organizationId, name: WASTAGE_EXPENSE_CATEGORY_NAME },
    select: { id: true },
  })
  if (!category) return 0

  const agg = await tx.expenseDoc.aggregate({
    where: { organizationId, expenseCategoryId: category.id, occurredAt: { gte: range.startDate, lte: range.endDate } },
    _sum: { amount: true },
  })
  return sumRial(agg._sum.amount)
}

// ───────────────────────────── شش عدد computePeriodPL ─────────────────────────────────

/**
 * شش عدد ورودی `computePeriodPL` را به‌علاوهٔ دو شمارندهٔ ارزش‌گذاری از دیتابیس جمع
 * می‌کند — تنها تابعی در کل مخزن که برای این کار کوئری می‌زند (کارت ۰۶ و کارت ۰۸ هر دو
 * همین را صدا می‌زنند، ق۶).
 */
export async function collectPeriodInputs(
  tx: Tx,
  organizationId: string,
  range: JalaliRange,
): Promise<PeriodInputs> {
  const { startDate, endDate } = range

  const [
    invoiceAgg,
    returnAgg,
    purchaseAgg,
    productionAgg,
    expenseAgg,
    disposalGainAgg,
    disposalLossAgg,
    opening,
    closing,
    depreciation,
    wastageExpense,
  ] = await Promise.all([
      tx.invoice.aggregate({
        where: { organizationId, status: 'CONFIRMED', confirmedAt: { gte: startDate, lte: endDate } },
        _sum: { customerAmount: true, sponsorAmount: true },
      }),
      tx.salesReturn.aggregate({
        where: { organizationId, status: 'CONFIRMED', confirmedAt: { gte: startDate, lte: endDate } },
        _sum: { refundCustomer: true, refundSponsor: true },
      }),
      tx.purchaseInvoiceItem.aggregate({
        where: {
          purchaseInvoice: { organizationId, status: 'CONFIRMED', confirmedAt: { gte: startDate, lte: endDate } },
        },
        _sum: { netAmount: true, allocatedExpense: true },
      }),
      // ق۱: فقط هزینهٔ تبدیل (ExpenseAllocation)، هرگز کل بهای تمام‌شدهٔ سفارش تولید.
      tx.expenseAllocation.aggregate({
        where: {
          productionOrder: { organizationId, status: 'CONFIRMED', confirmedAt: { gte: startDate, lte: endDate } },
        },
        _sum: { amount: true },
      }),
      // ق۱۰ — زیان واگذاری (پیش از ۱۴۰۵/۰۷/۲۸) دیگر ExpenseDoc نمی‌سازد، ولی سندهای
      // قدیمی باقی می‌مانند (بند ۶ سند). assetDisposalId: null یعنی آن سندهای قدیمی از
      // این مجموع کنار می‌روند، وگرنه زیان یک بار این‌جا و یک بار در nonOperatingExpense
      // دوباره‌شمار می‌شد.
      tx.expenseDoc.aggregate({
        where: {
          organizationId,
          occurredAt: { gte: startDate, lte: endDate },
          expenseCategory: { kind: 'PERIOD_COST' },
          assetDisposalId: null,
        },
        _sum: { amount: true },
      }),
      // ق۱۰ — تنها منبع nonOperatingIncome: Σ AssetDisposal.result > 0 در بازهٔ disposedAt.
      tx.assetDisposal.aggregate({
        where: { organizationId, disposedAt: { gte: startDate, lte: endDate }, result: { gt: 0 } },
        _sum: { result: true },
      }),
      // ق۱۰ — تنها منبع nonOperatingExpense: قدرِ مطلق Σ AssetDisposal.result < 0.
      tx.assetDisposal.aggregate({
        where: { organizationId, disposedAt: { gte: startDate, lte: endDate }, result: { lt: 0 } },
        _sum: { result: true },
      }),
      resolveOpeningInventoryValue(tx, organizationId, range),
      resolveClosingInventoryValue(tx, organizationId, range),
      resolveDepreciationForRange(tx, organizationId, range),
      resolveWastageExpense(tx, organizationId, range),
    ])

  const revenue =
    sumRial(invoiceAgg._sum.customerAmount) +
    sumRial(invoiceAgg._sum.sponsorAmount) -
    (sumRial(returnAgg._sum.refundCustomer) + sumRial(returnAgg._sum.refundSponsor))

  const purchasesValue = sumRial(purchaseAgg._sum.netAmount) + sumRial(purchaseAgg._sum.allocatedExpense)
  const productionConversionValue = sumRial(productionAgg._sum.amount)
  const periodExpenses = sumRial(expenseAgg._sum.amount)
  // ق۱۰ — هر دو ستون غیرمنفی؛ علامت از اتحاد computePeriodPL می‌آید، نه از این‌جا.
  // 🔴 Math.abs، نه `-(...)`: وقتی هیچ زیانی نیست disposalLossAgg._sum.result صفر
  // است و `-0` روی JSON/toLocaleString می‌تواند «-0−» چاپ شود — Math.abs همیشه صفرِ
  // مثبت برمی‌گرداند.
  const nonOperatingIncome = sumRial(disposalGainAgg._sum.result)
  const nonOperatingExpense = Math.abs(sumRial(disposalLossAgg._sum.result))

  return {
    openingInventoryValue: opening.openingInventoryValue,
    purchasesValue,
    productionConversionValue,
    closingInventoryValue: closing.closingInventoryValue,
    revenue,
    periodExpenses,
    nonOperatingIncome,
    nonOperatingExpense,
    uncostedProductCount: closing.uncostedProductCount,
    negativeQtyProductCount: closing.negativeQtyProductCount,
    depreciationExpense: depreciation.depreciationExpense,
    depreciationCoverage: depreciation.coverage,
    depreciationAssetCount: depreciation.assetCount,
    depreciationNoneSubject: depreciation.noneSubject,
    wastageExpense,
  }
}

// ───────────────────────────── preflight (GET و داخل بستن) ────────────────────────────

export interface PreflightOptions {
  featureCapital: boolean
}

/**
 * همهٔ بررسی‌های §۵-۴ گام ۱ — هر شش همیشه اجرا می‌شوند (بدون short-circuit)، تا بستنی با
 * چند مشکل همزمان همهٔ آن‌ها را یک‌جا نشان بدهد. فراخوان هم از `GET …/preflight`
 * (فقط‌خواندنی) و هم از داخل تراکنش بستن صدا زده می‌شود (کارت ۰۶، بند preflight).
 */
export async function runPeriodPreflight(
  tx: Tx,
  organizationId: string,
  range: JalaliRange,
  opts: PreflightOptions,
): Promise<PreflightFinding[]> {
  const { endDate, startDate } = range
  const findings: PreflightFinding[] = []

  const [
    draftInvoices,
    draftProductions,
    precedingResolution,
    productCostLeaks,
    periodEndSnapshot,
    depreciation,
    openDiscrepancies,
  ] = await Promise.all([
      // ق۳: تاریخ سند (invoiceDate)، نه confirmedAt — پیش‌نویس اصلاً تأیید نشده.
      // `<= endDate`، نه «داخل دوره».
      tx.purchaseInvoice.findMany({
        where: { organizationId, status: 'DRAFT', invoiceDate: { lte: endDate } },
        select: { number: true, invoiceDate: true },
        orderBy: [{ invoiceDate: 'asc' }, { number: 'asc' }],
      }),
      tx.productionOrder.findMany({
        where: { organizationId, status: 'DRAFT', producedAt: { lte: endDate } },
        select: { id: true, producedAt: true, outputProduct: { select: { name: true } } },
        orderBy: [{ producedAt: 'asc' }, { id: 'asc' }],
      }),
      resolveOpeningInventoryValue(tx, organizationId, range),
      // ق۱ — نشتی: سند هزینهٔ PRODUCT_COST بدون هیچ ExpenseAllocation (نمی‌شود رخ بدهد
      // چون app/api/expenses/route.ts رد می‌کند، ولی این‌جا سنجیده می‌شود، نه فرض).
      tx.expenseDoc.findMany({
        where: {
          organizationId,
          occurredAt: { gte: startDate, lte: endDate },
          expenseCategory: { kind: 'PRODUCT_COST' },
          allocations: { none: {} },
        },
        select: { id: true, title: true, occurredAt: true },
      }),
      // نبودِ اسنپ‌شات PERIOD_END در endDate — روی re-close هم (ق۱۴) دقیقاً همین‌جا بلاک
      // می‌شود؛ اسنپ‌شات پیشین با بازگشایی حذف شده و باید دوباره از «ثبت ارزش‌گذاری
      // موجودی» ساخته شود — این تابع آن را خودکار نمی‌سازد.
      tx.inventoryValuationSnapshot.findUnique({
        where: { organizationId_asOf_basis: { organizationId, asOf: endDate, basis: 'PERIOD_END' } },
        select: { id: true },
      }),
      resolveDepreciationForRange(tx, organizationId, range),
      // پ۸ الف (ق۹ پک): تاریخ **کشف** مغایرت (createdAt)، نه تاریخ سندِ منبع — همان
      // مرز «`<= endDate`، نه داخل دوره» که بالای فایل برای DRAFT_* نوشته شده: مغایرتی
      // که در سه‌ماههٔ دوم کشف و هنوز باز است باید بستن سه‌ماههٔ سوم را هم بلاک کند.
      tx.inventoryDiscrepancy.findMany({
        where: { organizationId, status: 'OPEN', createdAt: { lte: endDate } },
        select: { product: { select: { name: true } } },
        orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
      }),
    ])

  for (const inv of draftInvoices) {
    findings.push({
      code: 'DRAFT_PURCHASE_INVOICE',
      severity: 'blocker',
      message: `فاکتور خرید پیش‌نویس #${inv.number} با تاریخ ${toJalali(inv.invoiceDate)} باید تأیید یا لغو شود`,
    })
  }

  for (const po of draftProductions) {
    findings.push({
      code: 'DRAFT_PRODUCTION_ORDER',
      severity: 'blocker',
      message: `سفارش تولید پیش‌نویس «${po.outputProduct.name}» با تاریخ تولید ${toJalali(po.producedAt)} باید تأیید یا لغو شود`,
    })
  }

  if (precedingResolution.finding) findings.push(precedingResolution.finding)

  if (!periodEndSnapshot) {
    findings.push({
      code: 'PERIOD_END_SNAPSHOT_MISSING',
      severity: 'blocker',
      message: `اسنپ‌شات ارزش‌گذاری پایان دوره (PERIOD_END) در تاریخ ${toJalali(endDate)} ثبت نشده است — ابتدا آن را از «ارزش‌گذاری موجودی» بسازید`,
    })
  }

  for (const doc of productCostLeaks) {
    findings.push({
      code: 'PRODUCT_COST_LEAK',
      severity: 'blocker',
      message: `سند هزینهٔ «${doc.title}» (${toJalali(doc.occurredAt)}) از نوع هزینهٔ کالا هیچ سرشکنی ندارد و در هیچ سمت صورت سود شمرده نمی‌شود — پیش از بستن اصلاح کنید`,
    })
  }

  // پ۸ الف — یک یافتهٔ تجمیعی، نه یکی به‌ازای هر ردیف: پیام همیشه مقصر را نام می‌برد
  // («همیشه سند/دوره/ذی‌نفع مقصر را نام می‌برد، هرگز فقط یک شمارش» — بالای فایل)، ولی
  // ده‌ها مغایرت باز نباید ده‌ها خط جدا در preflight بسازد. فهرست حداکثر ۵ نام، بقیه
  // با شمارش (الگوی lib/migrate-sku-to-category-prefix.ts:100).
  if (openDiscrepancies.length > 0) {
    const shown = openDiscrepancies.slice(0, 5)
    const rest = openDiscrepancies.length - shown.length
    const names = shown.map((d) => `«${d.product.name}»`).join('، ')
    const namesText = rest > 0 ? `${names} و ${fa(rest)} مورد دیگر` : names
    findings.push({
      code: 'OPEN_INVENTORY_DISCREPANCY',
      severity: 'blocker',
      message: `${fa(openDiscrepancies.length)} مغایرت انبار باز برای کالای ${namesText} ثبت شده — پیش از بستن دوره باید در «دفتر مغایرت» بررسی و رفع شود`,
    })
  }

  // فاز ۲۱ کارت ۲۴ (🔴 ق۷ پک superseded — ۰۴ به س۳، ۱۴۰۵/۰۷/۲۸): PARTIAL یعنی ≥۱
  // دارایی هست ولی ≥۱ ماه اجرا نشده — این دیگر blocker نیست، warning است: بستن ادامه
  // می‌یابد اگر کاربر صریحاً همین `code` را در `acknowledgedWarnings` تایید کند
  // (close-period.ts). NO_ASSET_REGISTER هیچ یافته‌ای نمی‌سازد (سازمان بدون دفتر
  // دارایی، صادق است).
  if (depreciation.coverage === 'PARTIAL') {
    findings.push({
      code: 'DEPRECIATION_MONTHS_MISSING',
      severity: 'warning',
      message: `استهلاک ماه‌های ${depreciation.missingMonths.map(jalaliMonthLabel).join('، ')} هنوز اجرا نشده است — پیش از بستن دوره، استهلاک این ماه‌ها را ثبت کنید`,
    })
  }

  if (opts.featureCapital) {
    const activeStakeholders = await tx.stakeholder.findMany({
      where: { organizationId, isActive: true },
      select: { kind: true, managementSharePercent: true },
    })
    if (activeStakeholders.length === 0) {
      findings.push({
        code: 'NO_ACTIVE_STAKEHOLDERS',
        severity: 'blocker',
        message:
          'این سازمان ماژول سرمایه را روشن کرده ولی هیچ ذی‌نفع فعالی ندارد — پیش از بستن دوره، شریک یا سرمایه‌گذار را در «ذی‌نفعان و سرمایه» تعریف یا فعال کنید',
      })
    } else {
      const settings = await tx.profitShareSetting.findUnique({
        where: { organizationId },
        select: { capitalSharePercent: true },
      })
      const capitalSharePercent = settings?.capitalSharePercent ?? 40
      const activePartners = activeStakeholders.filter((s) => s.kind === 'PARTNER')
      const shareError = validateProfitShares(activePartners, capitalSharePercent)
      if (shareError) findings.push({ code: 'INVALID_PROFIT_SHARES', severity: 'blocker', message: shareError })
    }
  }

  return findings
}
