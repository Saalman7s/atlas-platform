// فاز ۲۱ کارت ۰۵ (سند fixed-assets.md §۳-۳، §۵-۲): اجرای ماهانهٔ استهلاک — یک
// `DepreciationRun`، یک `DepreciationEntry` به‌ازای هر دارایی `ACTIVE` با استهلاک
// غیرصفر، و دقیقاً یک `ExpenseDoc` سیستم‌ساختهٔ `PERIOD_COST`.
//
// 🔴 محاسبهٔ خودِ عدد ماهانه این‌جا دوباره نوشته نمی‌شود — `monthlyDepreciation`
// (کارت ۰۲، `lib/assets/depreciation-schedule.ts`) تنها جایی است که فرمول را می‌داند؛
// این فایل فقط `FixedAsset`های `ACTIVE` سازمان را می‌خواند، هرکدام را به شکل
// `DepreciableAsset` در می‌آورد (دارایی `ACTIVE` همیشه `disposedAtJalali* = null` —
// واگذاری کار کارت ۰۷ است و دارایی واگذارشده دیگر از این فیلتر رد نمی‌شود)، و نتیجه
// را جمع می‌زند.
//
// الگوی یک‌تابع‌محاسبه/پیش‌نمایش‌و‌commit: `apps/bazaar/app/api/inventory/valuation/route.ts`
// (فاز ۱۷ کارت ۰۵) — `computeDepreciationRun` این‌جا همان نقشِ `computeStockValuation`
// آن‌جا را دارد: هم GET (روی `db` معمولی) هم POST (روی `tx` داخل `$transaction`) از
// همین یک تابع عبور می‌کنند تا عدد پیش‌نمایش و عدد ذخیره‌شده هرگز واگرا نشوند (ق۶ پک).
import type { Prisma } from '@prisma/bazaar-client'
import { assertPeriodOpen } from '@/lib/periods/closed-period-guard'
import { jalaliMonthRange, type JalaliRange } from '@/lib/periods/jalali-quarter'
import { monthlyDepreciation, type DepreciableAsset } from '@/lib/assets/depreciation-schedule'
import { ensureDepreciationExpenseCategory } from '@/lib/assets/system-expense-category'

type Tx = Prisma.TransactionClient

/** عیناً ترتیب `jalaliQuarterRange`/تقویم فارسی — فروردین اول، اسفند آخر. */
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

export interface DepreciationPreviewLine {
  assetId: string
  assetName: string
  amount: number
  openingBookValue: number
  closingBookValue: number
}

/** یک دارایی `ACTIVE` «نه مشمول استهلاک» (ق۱۳ پک: `depreciationStartJalali* = NULL`). */
export interface NotInServiceAsset {
  id: string
  name: string
}

export interface DepreciationPreview {
  range: JalaliRange
  /** Σ `amount` فقط روی خطوطی که در `lines` هستند (یعنی استهلاک غیرصفر). */
  totalAmount: number
  /** فقط دارایی‌هایی که این ماه استهلاک > ۰ گرفته‌اند — یک دارایی پیش از شروع یا بعد
   *  از پایان عمر مفید هیچ خطی این‌جا ندارد (بند «زیرِ null» — نه ردیف صفر). */
  lines: DepreciationPreviewLine[]
  /** ق۱۳ پک، بند ۴ — دارایی‌های `ACTIVE` «نه مشمول استهلاک» این سازمان، بی‌ربط به
   *  ماهی که خواسته شده (هیچ وقت در `lines` نیستند، مبلغی ندارند، در `totalAmount`
   *  اثری ندارند — فقط یک یادآوری برای صفحهٔ اجرا، ق۱۳ بند ۴). */
  notInService: NotInServiceAsset[]
}

/**
 * پیش‌نمایش/محاسبهٔ خالصِ یک اجرای استهلاک یک ماه جلالی — هیچ‌چیز نمی‌نویسد.
 *
 * `client` می‌تواند `db` معمولی (GET، بدون تراکنش) یا `tx` داخل `$transaction` (POST)
 * باشد — هر دو همان رابط `fixedAsset.findMany` را دارند.
 */
export async function computeDepreciationRun(
  client: Tx,
  organizationId: string,
  jalaliYear: number,
  jalaliMonth: number,
): Promise<DepreciationPreview> {
  const range = jalaliMonthRange(jalaliYear, jalaliMonth)

  const assets = await client.fixedAsset.findMany({
    // ق۱۳ پک: «نه مشمول استهلاک» (هر دو NULL) هرگز داخل این walk نمی‌آید — فیلتر
    // ساختاری، نه یک شرط داخل حلقه که فراموش‌شدنی باشد.
    where: { organizationId, status: 'ACTIVE', depreciationStartJalaliYear: { not: null } },
    select: {
      id: true,
      name: true,
      cost: true,
      salvageValue: true,
      method: true,
      usefulLifeYears: true,
      annualRatePercent: true,
      depreciationStartJalaliYear: true,
      depreciationStartJalaliMonth: true,
      priorAccumulatedDepreciation: true,
    },
    // ترتیب قطعی — دو اجرای یکسان باید دقیقاً همان ترتیبِ خط‌ها را بدهند.
    orderBy: { id: 'asc' },
  })

  const lines: DepreciationPreviewLine[] = []
  let totalAmount = 0

  for (const asset of assets) {
    // 🔴 گارد دفاعی: نوع Prisma بر اساس `where` بالا تنگ نمی‌شود (هنوز `number | null`
    // است)، پس این‌جا هم به‌صراحت رد می‌شویم — نباید هرگز اتفاق بیفتد، ولی اگر
    // `where` یک‌جا عوض شد، این حلقه هرگز NULL را به `monthlyDepreciation` نمی‌دهد.
    if (asset.depreciationStartJalaliYear === null || asset.depreciationStartJalaliMonth === null) continue

    const input: DepreciableAsset = {
      cost: asset.cost,
      salvageValue: asset.salvageValue,
      method: asset.method,
      usefulLifeYears: asset.usefulLifeYears,
      annualRatePercent: asset.annualRatePercent,
      depreciationStartJalaliYear: asset.depreciationStartJalaliYear,
      depreciationStartJalaliMonth: asset.depreciationStartJalaliMonth,
      priorAccumulatedDepreciation: asset.priorAccumulatedDepreciation,
      // دارایی ACTIVE یعنی واگذار نشده — این فایل status را از قبل فیلتر کرده، پس
      // همیشه null (بند بالای فایل).
      disposedAtJalaliYear: null,
      disposedAtJalaliMonth: null,
    }

    const result = monthlyDepreciation(input, jalaliYear, jalaliMonth)
    if (result.amount <= 0) continue

    lines.push({
      assetId: asset.id,
      assetName: asset.name,
      amount: result.amount,
      openingBookValue: result.openingBookValue,
      closingBookValue: result.closingBookValue,
    })
    totalAmount += result.amount
  }

  // ق۱۳ پک، بند ۴ — یادآوری «نه مشمول»، بی‌ربط به ماه خواسته‌شده (بند بالای تایپ).
  const notInService = await client.fixedAsset.findMany({
    where: { organizationId, status: 'ACTIVE', depreciationStartJalaliYear: null },
    select: { id: true, name: true },
    orderBy: { name: 'asc' },
  })

  return { range, totalAmount, lines, notInService }
}

/** پرتاب می‌شود وقتی هیچ دارایی‌ای این ماه استهلاک غیرصفر ندارد — هیچ run/سندی ساخته نمی‌شود. */
export class NothingToDepreciateError extends Error {}

export interface RunDepreciationInput {
  organizationId: string
  jalaliYear: number
  jalaliMonth: number
  /** کاربری که این اجرا را ثبت می‌کند — `createdById` روی run و سند هزینه. */
  actorId: string
}

export interface RunDepreciationResult {
  runId: string
  jalaliYear: number
  jalaliMonth: number
  totalAmount: number
  entryCount: number
  expenseDocId: string
}

/**
 * یک ماه جلالی را استهلاک می‌کند — باید داخل یک `$transaction` صدا زده شود (`tx`).
 *
 * ترتیب، هر قدمش عمدی:
 *   ۱. محاسبهٔ خالص (فقط خواندن) — پیش از قفل، چون خودش نوشتن نیست.
 *   ۲. 🔴 `assertPeriodOpen` روی `range.endDate` — پیش از *هر* نوشتن (کارت این فایل).
 *   ۳. دارایی/مبلغ صفر ⟹ `NothingToDepreciateError`، بدون نوشتن.
 *   ۴. دستهٔ هزینهٔ سیستمی (پیدا یا ساخت).
 *   ۵. `ExpenseDoc` (هنوز بدون `depreciationRunId` — به id ِ run نیاز دارد که هنوز نیست).
 *   ۶. `DepreciationRun` (با `expenseDocId` همین سند).
 *   ۷. `DepreciationEntry`ها.
 *   ۸. `ExpenseDoc.depreciationRunId` را پر می‌کند — نشانِ دوطرفهٔ ق۵ پک.
 *
 * ایدمپوتنسی را این تابع پیش‌چک نمی‌کند — `@@unique([organizationId, jalaliYear,
 * jalaliMonth])` روی `DepreciationRun` خودش P2002 می‌دهد و تراکنش را کامل برمی‌گرداند
 * (پس `ExpenseDoc`ی که در قدم ۵ ساختیم هم rollback می‌شود)؛ گرفتن و تبدیل آن P2002 به
 * ۴۰۹ کار روت است، نه این تابع (کارت: «یک findFirst-سپس-insert یک race است»).
 */
export async function runDepreciation(tx: Tx, input: RunDepreciationInput): Promise<RunDepreciationResult> {
  const { organizationId, jalaliYear, jalaliMonth, actorId } = input

  const preview = await computeDepreciationRun(tx, organizationId, jalaliYear, jalaliMonth)

  await assertPeriodOpen(tx, organizationId, preview.range.endDate)

  if (preview.lines.length === 0 || preview.totalAmount <= 0) {
    throw new NothingToDepreciateError(
      'این ماه هیچ دارایی فعالی با استهلاک غیرصفر ندارد — اجرایی ثبت نشد',
    )
  }

  const category = await ensureDepreciationExpenseCategory(tx, organizationId)

  const monthName = JALALI_MONTH_NAMES[jalaliMonth - 1]
  const expenseDoc = await tx.expenseDoc.create({
    data: {
      organizationId,
      expenseCategoryId: category.id,
      title: `استهلاک ${monthName} ${jalaliYear}`,
      amount: preview.totalAmount,
      occurredAt: preview.range.endDate,
      createdById: actorId,
    },
    select: { id: true },
  })

  const run = await tx.depreciationRun.create({
    data: {
      organizationId,
      jalaliYear,
      jalaliMonth,
      periodStart: preview.range.startDate,
      periodEnd: preview.range.endDate,
      totalAmount: preview.totalAmount,
      expenseDocId: expenseDoc.id,
      createdById: actorId,
    },
    select: { id: true },
  })

  await tx.depreciationEntry.createMany({
    data: preview.lines.map((line) => ({
      runId: run.id,
      assetId: line.assetId,
      amount: line.amount,
      openingBookValue: line.openingBookValue,
      closingBookValue: line.closingBookValue,
    })),
  })

  // طرفِ دیگرِ نشانِ دوطرفهٔ ق۵ پک — باید بعد از ساختن run بیاید چون به run.id نیاز دارد.
  await tx.expenseDoc.update({
    where: { id: expenseDoc.id },
    data: { depreciationRunId: run.id },
  })

  return {
    runId: run.id,
    jalaliYear,
    jalaliMonth,
    totalAmount: preview.totalAmount,
    entryCount: preview.lines.length,
    expenseDocId: expenseDoc.id,
  }
}
