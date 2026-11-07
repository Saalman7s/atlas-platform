// فاز ۱۷ گام ۵ (سند §۵-۴، هفت گام بستن دوره) — موتور بستن یک فصل جلالی.
//
// 🔴 ق۵ — ترتیب داخل `$transaction`: اول قفل مشورتی (`periodCloseLockKey`، پیش از هر
// خواندنی — تا تأیید/ثبتی در پرواز وسط بستن جا خوش نکند)، بعد preflight دوباره (همان
// ق۳/ق۲ کارت ۰۶)، بعد جمع‌آوری ورودی‌ها، بعد claim خوش‌بینانهٔ OPEN→CLOSED، بعد نوشتن
// اسنپ‌شات و حرکت‌های سرمایه. اگر هر قدم پرتاب کند، هیچ‌چیز نوشته نمی‌شود (تلهٔ ۶-۱) —
// چون claim هم *داخل* همین تراکنش است، نه پیش از آن.
//
// 🔴 ق۱۴ — این فایل هیچ `CLOSED → OPEN` نمی‌سازد (کار کارت ۱۵ است) و `entriesReissueRequired`
// را در یک بستن دوباره (reopenCount > 0) هرگز false نمی‌کند — شرط ۳ تصمیم ۰۴ تا گام ۸
// فاز ۲۴ باز می‌ماند.
//
// 🔴 ستون `AccountingPeriod.purchasesValue` طبق کامنت خودِ schema («تمام‌شدهٔ خریدها +
// تولیدها») **ترکیب** purchasesValue و productionConversionValue است — مدل هیچ ستون
// سومی برای تولید ندارد. اگر این دو جدا نوشته شوند، cogs منتشرشده دیگر با همین دو عدد
// قابل بازسازی نیست (دقیقاً تله‌ای که ق۴ در فرمول خودش حل کرده بود، این‌جا دوباره).
import type { Prisma } from '@prisma/bazaar-client'
import type { Db, Tx } from '@/lib/db'
import { periodCloseLockKey } from './period-lock'
import {
  collectPeriodInputs,
  runPeriodPreflight,
  type PreflightFinding,
  type PreflightFindingCode,
} from './collect-period-inputs'
import type { DepreciationCoverage } from '@/lib/assets/period-depreciation'
import { computePeriodPL } from './period-pl'
import { computeWeightedCapital, type CapitalMoveForWeight } from '@/lib/capital/weighted-capital'
import { splitPeriodProfit, type StakeholderShareInput } from '@/lib/capital/profit-split'

/** پرتاب می‌شود وقتی preflight حداقل یک یافته دارد — پاسخ ۴۲۲ روت باید همین `findings` را نشان بدهد. */
export class PeriodPreflightFailedError extends Error {
  constructor(public readonly findings: PreflightFinding[]) {
    super('PREFLIGHT_FAILED')
  }
}

/**
 * فاز ۲۱ کارت ۳۲ (ق۱۲ بند ۲الف): پرتاب می‌شود وقتی `approveDepreciation: true` بود ولی
 * پوشش استهلاک همان لحظه (داخل تراکنش) `COVERED` نیست — پاسخ ۴۲۲ روت. دوره **بسته
 * نمی‌شود** (این throw پیش از claim خوش‌بینانهٔ خط ۱۳۰ است).
 */
export class DepreciationApprovalNotCoveredError extends Error {
  constructor(public readonly coverage: DepreciationCoverage) {
    super('DEPRECIATION_APPROVAL_NOT_COVERED')
  }
}

/**
 * فاز ۲۱ کارت ۳۲ (ق۱۲ بند ۲الف) — خالص، بدون DB: `approveDepreciation` فقط وقتی
 * پوشش `COVERED` است عبور می‌کند؛ `false`/`undefined` همیشه عبور می‌کند (بستن بدون
 * تیک، «دقیقاً مثل امروز»). نیاز به `requireAdmin` از قبل در سطح روت برآورده است —
 * close/route.ts برای *هر* بستنی (با یا بی این تیک) همین گیت را دارد.
 */
export function assertDepreciationApprovable(
  coverage: DepreciationCoverage,
  approveDepreciation: boolean | undefined,
): void {
  if (approveDepreciation && coverage !== 'COVERED') {
    throw new DepreciationApprovalNotCoveredError(coverage)
  }
}

/**
 * فاز ۲۱ کارت ۲۴ (س۳، ۰۴ ۱۴۰۵/۰۷/۲۸): بستن رد می‌شود اگر ≥۱ یافته `blocker` باشد یا
 * ≥۱ یافتهٔ `warning` در `acknowledgedWarnings` نباشد — خالص و بدون DB، تا بدون
 * تراکنش/mock تست شود. 🔴 عمداً نامتقارن با `acknowledgedWarningsMatch` (ق۱۵
 * `reopen-period.ts`): این‌جا تاییدیهٔ کهنه برای کدی که دیگر یافته نیست **بی‌ضرر**
 * است (کارت: «A stale ack … is harmless») — فقط یافته‌های *فعلی* بررسی می‌شوند، نه
 * اینکه هر عضو `acknowledgedWarnings` هم یک یافتهٔ فعلی داشته باشد.
 */
export function preflightBlocksClose(
  findings: PreflightFinding[],
  acknowledgedWarnings: readonly PreflightFindingCode[],
): boolean {
  const acknowledged = new Set(acknowledgedWarnings)
  return findings.some((f) => f.severity === 'blocker' || !acknowledged.has(f.code))
}

export interface ClosePeriodInput {
  periodId: string
  organizationId: string
  actorId: string
  /** ق۸: پیش‌فرض RETAINED، همان «روال استاندارد» BRIEF ت۹. PAID هم پشتیبانی می‌شود —
   *  درخواست‌کننده صریح انتخاب می‌کند؛ هیچ ستونی روی Stakeholder/ProfitShareSetting
   *  این را به‌جای او تعیین نمی‌کند. */
  settlement?: 'RETAINED' | 'PAID'
  /** فقط وقتی settlement=PAID استفاده می‌شود — پرداخت سود به ذی‌نفع، نه پرداخت بابت سند خرید. */
  paymentMethod?: 'CASH' | 'CARD_TRANSFER' | 'CARD_READER'
  /** فاز ۲۱ کارت ۲۴ (س۳): کدهای یافته‌هایی با severity='warning' که کاربر صریحاً
   *  تایید کرده — فقط `DEPRECIATION_MONTHS_MISSING` امروز. پیش‌فرض خالی (بلاکر همچنان
   *  رد می‌کند؛ هیچ warning تاییدنشده هم رد می‌کند). */
  acknowledgedWarnings?: PreflightFindingCode[]
  /** فاز ۲۱ کارت ۳۲ (ق۱۲ بند ۲الف) — تیک «تأیید استهلاک توسط مدیر» هنگام بستن. دوره
   *  بی این تیک هم بسته می‌شود (پیش‌فرض false/undefined)؛ با تیک، فقط اگر پوشش همان
   *  لحظه `COVERED` باشد پذیرفته می‌شود، وگرنه `DepreciationApprovalNotCoveredError`
   *  و دوره بسته نمی‌شود. مجوز «مدیر» همان `requireAdmin` ای است که close/route.ts
   *  برای *هر* بستنی از قبل دارد — این تیک permission تازه‌ای اضافه نمی‌کند. */
  approveDepreciation?: boolean
}

// کارت ۰۱c — این تایپ قبلاً از `Prisma.AccountingPeriodGetPayload` خام مشتق می‌شد که
// فیلدهای پولی (۱۳ فیلد خودِ AccountingPeriod + CapitalMove.amount) را هنوز Decimal
// می‌دانست. مشتق‌کردن از خودِ کوئری واقعی (`loadClosedPeriod` پایین) تایپ را با چیزی که
// `tx` گسترده‌شده واقعاً برمی‌گرداند (number) هم‌قدم نگه می‌دارد، بدون شمارش دستی فیلدها.
function loadClosedPeriod(tx: Tx, periodId: string) {
  return tx.accountingPeriod.findUniqueOrThrow({
    where: { id: periodId },
    include: { distributions: true, capitalMoves: true },
  })
}

export interface ClosePeriodResult {
  period: Awaited<ReturnType<typeof loadClosedPeriod>>
}

const fa = (n: number) => n.toLocaleString('fa-IR')

/**
 * بستن یک دورهٔ مالی — کل هفت گام سند §۵-۴ در یک `$transaction`.
 *
 * خطاهایی که پرتاب می‌شوند (همه قبل از commit — تراکنش کامل rollback می‌شود):
 *   - `'PERIOD_NOT_FOUND'` — دوره در این سازمان نیست
 *   - `'ALREADY_CLOSED'` — یا از قبل CLOSED بود، یا claim با رقیب هم‌زمان باخت
 *   - `PeriodPreflightFailedError` — `preflightBlocksClose` true است: حداقل یک
 *     یافتهٔ blocker، یا یک یافتهٔ warning که در `acknowledgedWarnings` نیست
 *   - `DepreciationApprovalNotCoveredError` (فاز ۲۱ کارت ۳۲) — `approveDepreciation`
 *     تیک خورده ولی پوشش استهلاک همین لحظه `COVERED` نیست
 *   - `NoActiveStakeholdersError` (از profit-split.ts) — featureCapital روشن، صفر ذی‌نفع
 *     فعال؛ در عمل preflight زودتر همین را می‌گیرد، این فقط دفاع دوم است
 */
export async function closePeriod(
  db: Db,
  input: ClosePeriodInput,
): Promise<ClosePeriodResult> {
  const settlement = input.settlement ?? 'RETAINED'

  return db.$transaction(async (tx) => {
    // ق۵ — قفل اول، پیش از هر خواندنی.
    await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${periodCloseLockKey(input.organizationId)}))`

    const period = await tx.accountingPeriod.findFirst({
      where: { id: input.periodId, organizationId: input.organizationId },
    })
    if (!period) throw new Error('PERIOD_NOT_FOUND')
    if (period.status !== 'OPEN') throw new Error('ALREADY_CLOSED')

    const organization = await tx.organization.findUnique({
      where: { id: input.organizationId },
      select: { featureCapital: true },
    })
    if (!organization) throw new Error('ORGANIZATION_NOT_FOUND')

    const range = { startDate: period.startDate, endDate: period.endDate }

    // preflight دوباره، داخل همان قفل — چیزی که از آخرین GET تا این لحظه تغییر کرده
    // باشد (فاکتور تأییدشده، هزینه ثبت‌شده) این‌جا دوباره دیده می‌شود.
    const findings = await runPeriodPreflight(tx, input.organizationId, range, {
      featureCapital: organization.featureCapital,
    })
    if (preflightBlocksClose(findings, input.acknowledgedWarnings ?? [])) {
      throw new PeriodPreflightFailedError(findings)
    }

    const inputs = await collectPeriodInputs(tx, input.organizationId, range)
    const pl = computePeriodPL(inputs)

    // ق۱۲ بند ۲الف — فقط اگر تیک زده شده؛ پوشش همین تراکنش (نه یک GET قبلی) معیار
    // است، همان الگوی preflight دوباره بالاتر. throw پیش از claim خط ۱۳۰ است، پس هیچ
    // ردیفی نوشته نمی‌شود.
    assertDepreciationApprovable(inputs.depreciationCoverage, input.approveDepreciation)

    const now = new Date()

    // ق۱۴: یک بستن دوباره هرگز entriesReissueRequired را پاک نمی‌کند — فقط گام ۸ فاز
    // ۲۴ این کار را می‌کند. روی اولین بستن (reopenCount===۰) مقدار فعلی (پیش‌فرض false)
    // دست‌نخورده می‌ماند.
    const entriesReissueRequired = period.reopenCount > 0 ? true : period.entriesReissueRequired

    const claimed = await tx.accountingPeriod.updateMany({
      where: { id: period.id, organizationId: input.organizationId, status: 'OPEN' },
      data: {
        status: 'CLOSED',
        closedAt: now,
        closedById: input.actorId,
        openingInventoryValue: pl.openingInventoryValue,
        // 🔴 ستون ترکیبی schema (کامنت کنار فیلد): خرید + تولید، چون هیچ ستون سومی نیست.
        purchasesValue: pl.purchasesValue + pl.productionConversionValue,
        closingInventoryValue: pl.closingInventoryValue,
        cogs: pl.cogs,
        revenue: pl.revenue,
        grossProfit: pl.grossProfit,
        periodExpenses: pl.periodExpenses,
        // ق۱۰ (فاز ۲۱، کارت ۲۰): اتحاد تازه، سه ستون — operatingProfit دقیقاً همان
        // netProfit قدیم فاز ۱۷ است، فریز هم‌زمان با بقیهٔ این بلاک.
        operatingProfit: pl.operatingProfit,
        nonOperatingIncome: pl.nonOperatingIncome,
        nonOperatingExpense: pl.nonOperatingExpense,
        netProfit: pl.netProfit,
        uncostedProductCount: inputs.uncostedProductCount,
        negativeQtyProductCount: inputs.negativeQtyProductCount,
        // فاز ۲۱ §۵-۴: فریز هم‌زمان با بقیهٔ این بلاک — تفکیک نمایشی از periodExpenses
        // بالا، نه کسر اضافه از netProfit (کامنت schema.prisma همین‌جا تکرار شده).
        depreciationExpense: inputs.depreciationExpense,
        wastageExpense: inputs.wastageExpense,
        depreciationCoverage: inputs.depreciationCoverage,
        // فاز ۲۱ کارت ۴۵ (OQ-9) — عیناً همان freeze بالا، همان inputs: قید اطلاعاتی
        // «هیچ دارایی‌ای مشمول استهلاک نیست» باید روی دورهٔ بسته هم بماند.
        depreciationNoneSubject: inputs.depreciationNoneSubject,
        depreciationAssetCount: inputs.depreciationAssetCount,
        // ق۱۲ بند ۲الف/۳: تایید هم‌زمان با بقیهٔ این بلوک فریز می‌شود. بی‌تیک (یا تیکِ
        // رد نشده بالاتر) هر دو صریحاً null — هم روی اولین بستن، هم روی بستن دوباره
        // بعد از بازگشایی (که این دو ستون را از قبل null کرده، ق۱۲ بند ۴).
        depreciationApprovedAt: input.approveDepreciation ? now : null,
        depreciationApprovedById: input.approveDepreciation ? input.actorId : null,
        entriesReissueRequired,
      },
    })
    // claim خوش‌بینانه — الگوی خط ۶۲ confirm/route.ts: اگر بین preflight بالا و همین
    // UPDATE یک بستن رقیب برنده شد، count=۰ می‌شود و هیچ‌چیز دیگری نوشته نمی‌شود چون
    // بقیهٔ این فایل زیر همین throw هرگز اجرا نمی‌شود (تلهٔ ۶-۱).
    if (claimed.count === 0) throw new Error('ALREADY_CLOSED')

    // ق۱۲ — featureCapital خاموش: صفر CapitalMove، صفر ProfitDistribution، دوره با
    // صورت سود خودش بسته می‌شود. هیچ throw ای نیست.
    if (organization.featureCapital) {
      await createCapitalMovesAndDistributions(tx, {
        organizationId: input.organizationId,
        period,
        netProfit: pl.netProfit,
        actorId: input.actorId,
        settlement,
        paymentMethod: input.paymentMethod ?? 'CARD_TRANSFER',
      })
    }

    const result = await loadClosedPeriod(tx, period.id)
    return { period: result }
  })
}

interface CreateCapitalMovesInput {
  organizationId: string
  period: { id: string; startDate: Date; endDate: Date; jalaliYear: number; quarter: number }
  netProfit: number
  actorId: string
  settlement: 'RETAINED' | 'PAID'
  paymentMethod: 'CASH' | 'CARD_TRANSFER' | 'CARD_READER'
}

/**
 * ذی‌نفعان فعال + تنظیمات تقسیم سود + دفتر سرمایهٔ تا endDate را می‌خواند، `splitPeriodProfit`
 * (کارت ۰۳) را صدا می‌زند، و `ProfitDistribution` + `CapitalMove`های حاصل را می‌نویسد.
 */
async function createCapitalMovesAndDistributions(tx: Tx, input: CreateCapitalMovesInput): Promise<void> {
  const { organizationId, period } = input

  const [settings, stakeholders] = await Promise.all([
    tx.profitShareSetting.findUnique({ where: { organizationId } }),
    tx.stakeholder.findMany({
      where: { organizationId, isActive: true },
      select: { id: true, createdAt: true, kind: true, managementSharePercent: true },
    }),
  ])

  const capitalSharePercent = settings?.capitalSharePercent ?? 40
  const lossBearing = settings?.lossBearing ?? 'CAPITAL_ONLY'
  const retainedProfitEarnsCapitalReturn = settings?.retainedProfitEarnsCapitalReturn ?? true

  // تا endDate — هم برای وزن زمانی (ق۱۱) هم برای مانده‌ی جبران زیان (ق۹). یک کوئری،
  // یک پیمایش؛ هر دو از همین ردیف‌ها مشتق می‌شوند.
  const moves: (CapitalMoveForWeight & { stakeholderId: string })[] = await tx.capitalMove.findMany({
    where: { organizationId, occurredAt: { lte: period.endDate } },
    select: { stakeholderId: true, amount: true, occurredAt: true, kind: true },
  })

  const capitalBalanceAtEndDate = new Map<string, number>()
  for (const m of moves) {
    capitalBalanceAtEndDate.set(m.stakeholderId, (capitalBalanceAtEndDate.get(m.stakeholderId) ?? 0) + m.amount)
  }

  const weightedCapital = computeWeightedCapital(
    moves,
    { from: period.startDate, to: period.endDate },
    { includeRetainedProfit: retainedProfitEarnsCapitalReturn },
  )

  const shareInputs: StakeholderShareInput[] = stakeholders

  // featureCapital=true تا این‌جا می‌رسد؛ اگر صفر ذی‌نفع فعال باشد splitPeriodProfit
  // خودش NoActiveStakeholdersError پرتاب می‌کند — دفاع دوم، چون preflight بالاتر از
  // همین تراکنش همین شرط را زودتر گرفته است (ق۱۲).
  const splits = splitPeriodProfit({
    netProfit: input.netProfit,
    capitalSharePercent,
    lossBearing,
    featureCapital: true,
    stakeholders: shareInputs,
    weightedCapital,
    capitalBalanceAtEndDate,
  })

  if (splits.length === 0) return

  // روی یک بستن دوباره، ردیف‌های قبلی را بازگشایی (کارت ۱۵) حذف کرده — پس
  // @@unique([periodId, stakeholderId]) آزاد است. اگر با این حال P2002 بدهد، بازگشایی
  // درست انجام نشده — نباید upsert شود، باید کل بستن fail شود (کارت فرموله کرده).
  await tx.profitDistribution.createMany({
    data: splits.map((s) => ({
      periodId: period.id,
      stakeholderId: s.stakeholderId,
      weightedCapital: Math.round(s.weightedCapital),
      managementAmount: s.managementAmount,
      capitalAmount: s.capitalAmount,
      total: s.total,
      lossRecoveryAmount: s.lossRecoveryAmount,
      settlement: input.settlement,
    })),
  })

  const capitalMoves: Prisma.CapitalMoveCreateManyInput[] = []

  for (const s of splits) {
    // ق۸: هیچ ردیف صفرمبلغ ساخته نمی‌شود.
    if (s.total > 0) {
      capitalMoves.push({
        organizationId,
        stakeholderId: s.stakeholderId,
        kind: 'PROFIT_RETAINED',
        amount: s.total,
        // 🔴 occurredAt، هرگز createdAt (BRIEF ت۴) — تاریخ پایان دوره، نه لحظهٔ ثبت.
        occurredAt: period.endDate,
        periodId: period.id,
        createdById: input.actorId,
      })

      if (input.settlement === 'PAID') {
        // ق۸: پرداخت واقعی = total − lossRecoveryAmount (ق۹) — بخشی که صرف جبران
        // مانده‌ی منفی شد اصلاً نقد خارج نشده، فقط در دفتر سرمایه جابه‌جا شده.
        const payable = s.total - s.lossRecoveryAmount
        const paymentOut = await tx.paymentOut.create({
          data: {
            organizationId,
            amount: payable,
            method: input.paymentMethod,
            paidAt: period.endDate,
            note: `پرداخت سود دورهٔ ${fa(period.jalaliYear)} فصل ${fa(period.quarter)}`,
            createdById: input.actorId,
          },
        })
        capitalMoves.push({
          organizationId,
          stakeholderId: s.stakeholderId,
          kind: 'PROFIT_PAID',
          amount: -s.total,
          occurredAt: period.endDate,
          periodId: period.id,
          paymentOutId: paymentOut.id,
          createdById: input.actorId,
        })
      }
    } else if (s.total < 0) {
      capitalMoves.push({
        organizationId,
        stakeholderId: s.stakeholderId,
        kind: 'LOSS_ABSORBED',
        amount: s.total,
        occurredAt: period.endDate,
        periodId: period.id,
        createdById: input.actorId,
      })
    }
  }

  if (capitalMoves.length > 0) {
    await tx.capitalMove.createMany({ data: capitalMoves })
  }
}
