// فاز ۱۷ گام ۵ — موتور بازگشایی یک دورهٔ مالی بسته (کارت ۱۵ پک؛ ق۱۴ + ق۱۵).
//
// ۰۴ (۱۴۰۵/۰۷/۲۳، ۱۴۰۵/۰۷/۲۵): دورهٔ بسته قطعاً قابل بازگشایی است — با سوپرادمین،
// بکاپ الزامی، و اخطارهای تاییدیه‌پذیر (نه رد) برای «دورهٔ بعدی بسته» و «توزیع
// پرداخت‌شده». lib/periods/reopen-preconditions.ts (کارت 14b) این چهار شرط را به دو
// فهرست block/warn تقسیم می‌کند؛ این فایل آن تابع خالص را صدا می‌زند، هیچ شرطی را
// دوباره تایپ نمی‌کند، و کار دیتابیسی/تراکنشی بازگشایی را انجام می‌دهد.
//
// 🔴 ترتیب $transaction (ق۵، عیناً مثل close-period.ts کارت ۰۶):
//   ۱. pg_advisory_xact_lock(hashtext(periodCloseLockKey(organizationId))) — همان
//      کلیدی که بستن (کارت ۰۶) و هر مسیر تاریخ‌گذاری‌پذیر (کارت ۰۷) می‌گیرند؛ import
//      شده، نه بازنویسی.
//   ۲. checkReopenPreconditions — بلوکرها رد می‌کنند؛ اخطارها باید دقیقاً با
//      acknowledgedWarnings ورودی یکی باشند (نه کم، نه زیاد، نه قدیمی)، وگرنه رد.
//   ۳. نوشتن PeriodReopenBackup — پیش از هر تغییر. payload همهٔ دوره‌های سازمان
//      (با توزیع‌هایشان)، همهٔ CapitalMoveهای دارای periodId، اسنپ‌شات‌های ارزش‌گذاری
//      این دوره و دورهٔ بعدی‌اش، ProfitShareSetting، و ذی‌نفعان فعال.
//   ۴. deleteMany روی ProfitDistribution همین دوره — تنها حذف این کارت، چون گام ۳
//      همین الان بکاپش را گرفت.
//   ۵. برای هر CapitalMove این دوره یک ردیف جبرانی با −amount، همان kind، همان
//      occurredAt — هرگز delete/update روی CapitalMove.
//   ۶. حذف اسنپ‌شات PERIOD_END همین دوره (خطوطش cascade می‌شوند) — کار این کارت است،
//      نه کارت ۰۵ (آن مسیر عمداً upsert/delete-and-recreate نمی‌کند).
//   ۷. claim خوش‌بینانهٔ CLOSED→OPEN — همین claim هر دو ستون تأیید استهلاک را هم NULL
//      می‌کند (فاز ۲۱ کارت ۳۲، ق۱۲ بند ۴؛ `clearDepreciationApproval`).
//
// 🔴 هیچ JournalEntry، هیچ PaymentOut، و هیچ delete/update روی CapitalMove در این
// فایل نیست (گرپ پذیرش کارت ۱۵ همین را اثبات می‌کند).
import { createHash } from 'node:crypto'
import type { Prisma } from '@prisma/bazaar-client'
import type { Db, Tx } from '@/lib/db'
import { periodCloseLockKey } from './period-lock'
import { checkReopenPreconditions, type ReopenActorRole, type ReopenFinding } from './reopen-preconditions'

type DbOrTx = Db | Tx

// ─────────────────────────── بخش خالص — بدون DB، زیر تست مستقیم ───────────────────────

/** زیرمجموعهٔ CapitalMoveKind که این فایل لازم دارد — بدون import از Prisma Client. */
export type CompensatableCapitalMoveKind =
  | 'CONTRIBUTION'
  | 'WITHDRAWAL'
  | 'CREDIT_OPEN'
  | 'CREDIT_CLOSE'
  | 'PROFIT_RETAINED'
  | 'PROFIT_PAID'
  | 'LOSS_ABSORBED'
  | 'ADJUSTMENT'

export interface CompensatableCapitalMove {
  stakeholderId: string
  kind: CompensatableCapitalMoveKind
  amount: number
  occurredAt: Date
}

export interface CompensatingCapitalMove extends CompensatableCapitalMove {
  note: string
}

/**
 * برای هر CapitalMove این دوره یک ردیف جبرانی می‌سازد — همان kind، −amount، همان
 * occurredAt (تا وزن زمانی هیچ دورهٔ دیگری را تکان ندهد، ق۵/BRIEF ت۴). 🔴 هیچ‌وقت
 * ADJUSTMENT: kind باید «این بستن بود، و این بازگشاییِ آن بود» را خودش بگوید، نه یک
 * اصلاح بی‌نام. جمع هر جفت (اصلی + جبرانی) دقیقاً صفر است — این همان چیزی است که
 * `capitalBalance = Σ CapitalMove.amount` (ق۸) را دست‌نخورده نگه می‌دارد.
 */
export function buildCompensatingCapitalMoves(
  moves: CompensatableCapitalMove[],
  backupId: string,
): CompensatingCapitalMove[] {
  return moves.map((move) => ({
    stakeholderId: move.stakeholderId,
    kind: move.kind,
    amount: -move.amount,
    occurredAt: move.occurredAt,
    note: `اصلاح بازگشایی دوره — بکاپ ${backupId}`,
  }))
}

/**
 * کلید تاییدیهٔ یک یافتهٔ هشدار — دقیقاً همان قراردادی که reopen-preconditions.ts
 * روی فیلد `subjectId` توضیح داده: `code` تنها وقتی `subjectId` ندارد، وگرنه
 * `code:subjectId` (مثلاً `LATER_PERIOD_CLOSED:1405-3`، `DISTRIBUTION_PAID:<stakeholderId>`).
 */
export function warningKey(finding: Pick<ReopenFinding, 'code' | 'subjectId'>): string {
  return finding.subjectId ? `${finding.code}:${finding.subjectId}` : finding.code
}

/**
 * ق۱۵: اخطارها فقط با تاییدیهٔ **دقیقاً برابر** مجموعهٔ کلیدهای فعلی عبور می‌کنند —
 * کم (یکی تایید نشده)، زیاد (کلیدی که اصلاً هشدار نیست)، قدیمی (کلیدی که در این
 * فراخوانی دیگر وجود ندارد، مثلاً دورهٔ بعدی از وقتِ آخرین GET بازگشایی شده)، یا
 * تکراری هر چهار رد می‌شوند.
 *
 * 🔴 تکراری در `acknowledgedWarnings` دیدوپ **بی‌صدا** نمی‌شود، رد می‌شود — چون
 * طول آرایه با اندازهٔ مجموعهٔ فعلی برابر ماندن را وسیله‌ی تنها‌چکِ «کم نیست» قرار
 * داده بود: `{A,B}` با ورودی `['A','A']` طول و اندازه را هر دو ۲ می‌کرد و تست
 * عضویت هم برای 'A' دو بار true می‌داد، درحالی‌که B هرگز تایید نشده بود — یعنی
 * کاربر یک هشدار واقعی را بدون تاییدِ صریح رد می‌کرد. پس اول خودِ ورودی از نظر
 * تکراری‌نبودن بررسی می‌شود، تا طول و اندازه فقط وقتی مقایسه شوند که ورودی خودش
 * یک مجموعهٔ بدون تکرار باشد.
 */
export function acknowledgedWarningsMatch(warnings: ReopenFinding[], acknowledgedWarnings: string[]): boolean {
  const currentKeys = new Set(warnings.map(warningKey))
  const acknowledgedKeys = new Set(acknowledgedWarnings)
  if (acknowledgedKeys.size !== acknowledgedWarnings.length) return false // تکراری در ورودی
  if (acknowledgedKeys.size !== currentKeys.size) return false // کم یا زیاد
  for (const key of acknowledgedKeys) {
    if (!currentKeys.has(key)) return false // قدیمی/نامرتبط
  }
  return true
}

/**
 * JSON قطعی — کلیدهای هر شیء به‌ترتیب الفبا، `Date` به ISO — تا `payloadSha256` روی
 * یک ورودی همیشه یک خروجی بدهد (ترتیب کلید insertion در V8 معمولاً پایدار است، ولی
 * «معمولاً» برای یک هش بکاپ کافی نیست؛ ترتیب آرایه‌ها دست‌نخورده می‌ماند چون آن‌جا
 * ترتیب خودش معنادار است، نه فقط یک جزئیات سریال‌سازی).
 */
export function canonicalizeForBackup(value: unknown): unknown {
  if (value instanceof Date) return value.toISOString()
  if (Array.isArray(value)) return value.map(canonicalizeForBackup)
  if (value !== null && typeof value === 'object') {
    const entries = Object.entries(value as Record<string, unknown>).sort(([a], [b]) => a.localeCompare(b))
    const sorted: Record<string, unknown> = {}
    for (const [key, v] of entries) sorted[key] = canonicalizeForBackup(v)
    return sorted
  }
  return value
}

export function sha256Hex(text: string): string {
  return createHash('sha256').update(text, 'utf8').digest('hex')
}

/**
 * فاز ۲۱ کارت ۳۲ (ق۱۲ بند ۴) — بازگشایی هر دو ستون تأیید استهلاک را `NULL` می‌کند:
 * بستن دوباره یعنی عدد تازه، پس تأیید تازه لازم است (همان منطق ق۸: اسنپ‌شات پاک
 * می‌شود، تأییدِ روی اسنپ‌شات هم پاک می‌شود). خالص و جداگانه export شده تا این قاعده
 * بدون DB تست شود، نه فقط به چشم در data یک updateMany.
 */
export function clearDepreciationApproval(): {
  depreciationApprovedAt: null
  depreciationApprovedById: null
} {
  return { depreciationApprovedAt: null, depreciationApprovedById: null }
}

/**
 * فاز ۲۱ کارت ۴۵ (ق۸ + OQ-9) — بازگشایی قید اطلاعاتی «هیچ دارایی‌ای مشمول استهلاک
 * نیست» را هم پاک می‌کند: بستن دوباره یعنی `collectPeriodInputs` تازه، پس
 * `depreciationNoneSubject`/`depreciationAssetCount` باید دوباره از صفر محاسبه و
 * فریز شوند، نه مقدار دورهٔ بستهٔ قبلی را حمل کنند. خالص و جداگانه export شده —
 * عیناً همان دلیل `clearDepreciationApproval` بالا.
 */
export function clearDepreciationNoneSubjectSnapshot(): {
  depreciationNoneSubject: false
  depreciationAssetCount: 0
} {
  return { depreciationNoneSubject: false, depreciationAssetCount: 0 }
}

// ─────────────────────────── بخش دیتابیسی ───────────────────────────────────────────

export interface ReopenGateInput {
  organizationId: string
  periodId: string
  actorRole: ReopenActorRole
}

export interface ReopenGatePeriod {
  id: string
  status: 'OPEN' | 'CLOSED'
  jalaliYear: number
  quarter: number
  startDate: Date
  endDate: Date
  reopenCount: number
}

export interface ReopenGateResult {
  period: ReopenGatePeriod
  blockers: ReopenFinding[]
  warnings: ReopenFinding[]
}

/** پرتاب می‌شود وقتی دوره در این سازمان نیست. */
export class PeriodNotFoundError extends Error {
  constructor() {
    super('PERIOD_NOT_FOUND')
  }
}

/**
 * بلوکرها و اخطارهای بازگشایی یک دوره را جمع می‌کند و از `checkReopenPreconditions`
 * (کارت 14b) می‌گذراند — همان تابعی که هم GET (پیش‌نمایش) و هم POST (داخل تراکنش)
 * این فایل صدا می‌زنند، تا دو عدد «یکسان» از هم فاصله نگیرند (همان مرز ق۶ پک).
 *
 * `laterPeriods` بدون فیلتر «بعدی» پاس داده می‌شود — خودِ checkReopenPreconditions با
 * رتبهٔ واقعی این را ایمن می‌کند؛ این‌جا کوئری ساده‌تر می‌ماند.
 */
export async function computeReopenGate(client: DbOrTx, input: ReopenGateInput): Promise<ReopenGateResult> {
  const period = await client.accountingPeriod.findFirst({
    where: { id: input.periodId, organizationId: input.organizationId },
    select: {
      id: true,
      status: true,
      jalaliYear: true,
      quarter: true,
      startDate: true,
      endDate: true,
      reopenCount: true,
    },
  })
  if (!period) throw new PeriodNotFoundError()

  const [laterPeriods, distributions] = await Promise.all([
    client.accountingPeriod.findMany({
      where: { organizationId: input.organizationId, id: { not: period.id } },
      select: { jalaliYear: true, quarter: true, status: true },
    }),
    client.profitDistribution.findMany({
      where: { periodId: period.id },
      select: {
        stakeholderId: true,
        total: true,
        lossRecoveryAmount: true,
        settlement: true,
        stakeholder: { select: { name: true } },
      },
    }),
  ])

  const { blockers, warnings } = checkReopenPreconditions({
    actorRole: input.actorRole,
    period: { status: period.status, jalaliYear: period.jalaliYear, quarter: period.quarter },
    laterPeriods: laterPeriods.map((p) => ({ jalaliYear: p.jalaliYear, quarter: p.quarter, status: p.status })),
    distributions: distributions.map((d) => ({
      stakeholderId: d.stakeholderId,
      stakeholderName: d.stakeholder.name,
      settlement: d.settlement,
      // ق۹: پرداختی واقعی = total − lossRecoveryAmount، نه سهم ناخالص.
      paidAmount: d.total - d.lossRecoveryAmount,
    })),
  })

  return { period, blockers, warnings }
}

export interface ReopenHistoryEntry {
  id: string
  createdAt: Date
  createdByName: string
  reason: string
  payloadSha256: string
}

/**
 * ق۱۵ بند ۳ — تاریخچهٔ قابل‌مرور بازگشایی‌های یک دوره، بدون `payload` (آن بکاپ کامل
 * است، نه چیزی که در دیالوگ کارت ۱۰ نشان داده شود). همراه با closedAt/closedById/
 * reopenedAt/reopenedById خودِ AccountingPeriod (که کارت ۱۰ از GET دوره می‌خواند)،
 * این رکورد «عملکرد کاربران» ۰۴ است — یک لاگ عمومی همه‌کاربره در بازار وجود ندارد
 * (سنجیده‌شده BZR-M17، ۱۴۰۵/۰۷/۲۵) و بک‌لاگ ۰۴ است، نه این‌جا.
 */
export async function getPeriodReopenHistory(client: DbOrTx, periodId: string): Promise<ReopenHistoryEntry[]> {
  const rows = await client.periodReopenBackup.findMany({
    where: { periodId },
    orderBy: { createdAt: 'desc' },
    select: {
      id: true,
      createdAt: true,
      reason: true,
      payloadSha256: true,
      createdBy: { select: { name: true } },
    },
  })
  return rows.map((row) => ({
    id: row.id,
    createdAt: row.createdAt,
    createdByName: row.createdBy.name,
    reason: row.reason,
    payloadSha256: row.payloadSha256,
  }))
}

export interface ReopenPeriodInput {
  periodId: string
  organizationId: string
  actorId: string
  actorRole: ReopenActorRole
  reason: string
  acknowledgedWarnings: string[]
}

// کارت ۰۱c — مثل close-period.ts: از خودِ کوئری واقعی مشتق می‌شود تا با چیزی که `tx`
// گسترده‌شده برمی‌گرداند (number) هم‌قدم بماند، نه با Prisma.AccountingPeriodGetPayload
// خام (هنوز Decimal).
function loadReopenedPeriod(tx: Tx, periodId: string) {
  return tx.accountingPeriod.findUniqueOrThrow({
    where: { id: periodId },
    include: { distributions: true, capitalMoves: true },
  })
}

export interface ReopenPeriodResult {
  period: Awaited<ReturnType<typeof loadReopenedPeriod>>
  backupId: string
}

/** پرتاب می‌شود وقتی حداقل یک بلوکر هست — پاسخ ۴۰۹ روت باید همین `blockers` را نشان بدهد. */
export class ReopenBlockedError extends Error {
  constructor(public readonly blockers: ReopenFinding[]) {
    super('REOPEN_BLOCKED')
  }
}

/** پرتاب می‌شود وقتی acknowledgedWarnings با اخطارهای فعلی (داخل تراکنش) یکی نیست. */
export class ReopenWarningsNotAcknowledgedError extends Error {
  constructor(public readonly warnings: ReopenFinding[]) {
    super('REOPEN_WARNINGS_NOT_ACKNOWLEDGED')
  }
}

/**
 * بازگشایی یک دورهٔ بسته — کل هفت گام بالا در یک `$transaction`. اگر هر قدم پرتاب
 * کند، هیچ‌چیز نوشته نمی‌شود (همان تلهٔ ۶-۱ که close-period.ts رعایت می‌کند).
 *
 * خطاهایی که پرتاب می‌شوند (همه قبل از commit):
 *   - `PeriodNotFoundError` — دوره در این سازمان نیست
 *   - `ReopenBlockedError` — نقش کافی نیست یا دوره CLOSED نیست
 *   - `ReopenWarningsNotAcknowledgedError` — تاییدیه با اخطارهای همین لحظه یکی نیست
 *   - `Error('REOPEN_RACE_LOST')` — claim با یک بازگشایی/تغییر هم‌زمان باخت
 */
export async function reopenPeriod(db: Db, input: ReopenPeriodInput): Promise<ReopenPeriodResult> {
  return db.$transaction(async (tx) => {
    // ق۵ گام ۱ — قفل اول، پیش از هر خواندنی.
    await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${periodCloseLockKey(input.organizationId)}))`

    // گام ۲ — همان گیت GET، این‌بار داخل قفل: چیزی که از آخرین پیش‌نمایش کاربر تا این
    // لحظه تغییر کرده (مثلاً یک دورهٔ دیگر هم‌زمان بسته شد) این‌جا دوباره دیده می‌شود.
    const gate = await computeReopenGate(tx, {
      organizationId: input.organizationId,
      periodId: input.periodId,
      actorRole: input.actorRole,
    })
    if (gate.blockers.length > 0) throw new ReopenBlockedError(gate.blockers)
    if (!acknowledgedWarningsMatch(gate.warnings, input.acknowledgedWarnings)) {
      throw new ReopenWarningsNotAcknowledgedError(gate.warnings)
    }

    const period = gate.period

    // گام ۳ — بکاپ، پیش از هر نوشتنی. ق۲ بخش ۱: همهٔ دوره‌های سازمان، نه فقط همین
    // دوره — چون زنجیرهٔ openingInventoryValue یک واحد غیرقابل‌تفکیک برای rollback است.
    const [allPeriods, allCapitalMoves, profitShareSetting, activeStakeholders, successor] = await Promise.all([
      tx.accountingPeriod.findMany({
        where: { organizationId: input.organizationId },
        include: { distributions: true },
      }),
      tx.capitalMove.findMany({
        where: { organizationId: input.organizationId, periodId: { not: null } },
      }),
      tx.profitShareSetting.findUnique({ where: { organizationId: input.organizationId } }),
      tx.stakeholder.findMany({
        where: { organizationId: input.organizationId, isActive: true },
        select: { id: true, name: true, kind: true, managementSharePercent: true },
      }),
      // دورهٔ بعدیِ همین سازمان بر اساس زنجیرهٔ تاریخ — openingInventoryValue آن از
      // closingInventoryValue همین دوره گرفته شده (ق۲ بخش ۱)، پس اسنپ‌شات‌های هر دو
      // لب مرز بکاپ می‌شوند.
      tx.accountingPeriod.findFirst({
        where: { organizationId: input.organizationId, startDate: { gt: period.endDate } },
        orderBy: { startDate: 'asc' },
      }),
    ])

    const snapshotAsOfs = [period.startDate, period.endDate]
    if (successor) snapshotAsOfs.push(successor.startDate, successor.endDate)
    const inventorySnapshots = await tx.inventoryValuationSnapshot.findMany({
      where: { organizationId: input.organizationId, asOf: { in: snapshotAsOfs } },
      include: { lines: true },
    })

    const payload = {
      reason: input.reason,
      acknowledgedWarnings: input.acknowledgedWarnings,
      periods: allPeriods,
      capitalMoves: allCapitalMoves,
      inventorySnapshots,
      profitShareSetting,
      stakeholders: activeStakeholders,
    }
    // یک‌بار canonicalize می‌شود و همان نسخهٔ قطعی هم هش و هم ذخیره می‌شود — تا هش
    // واقعاً روی چیزی باشد که در ستون Json نشسته، نه یک محاسبهٔ موازی که می‌تواند از آن
    // جدا شود.
    const canonicalPayload = canonicalizeForBackup(payload)
    const payloadSha256 = sha256Hex(JSON.stringify(canonicalPayload))

    const backup = await tx.periodReopenBackup.create({
      data: {
        organizationId: input.organizationId,
        periodId: period.id,
        reason: input.reason,
        payload: canonicalPayload as Prisma.InputJsonValue,
        payloadSha256,
        createdById: input.actorId,
      },
    })

    // گام ۴ — تنها حذف این کارت: ProfitDistribution همین دوره، چون گام ۳ همین الان
    // بکاپش را گرفت. @@unique([periodId, stakeholderId]) یعنی بستن دوباره بدون این
    // حذف با P2002 شکست می‌خورد.
    await tx.profitDistribution.deleteMany({ where: { periodId: period.id } })

    // گام ۵ — هر CapitalMove این دوره یک ردیف جبرانی می‌گیرد؛ هرگز delete/update.
    const periodCapitalMoves = allCapitalMoves.filter((move) => move.periodId === period.id)
    if (periodCapitalMoves.length > 0) {
      const compensations = buildCompensatingCapitalMoves(
        periodCapitalMoves.map((move) => ({
          stakeholderId: move.stakeholderId,
          kind: move.kind,
          amount: move.amount,
          occurredAt: move.occurredAt,
        })),
        backup.id,
      )
      await tx.capitalMove.createMany({
        data: compensations.map((c) => ({
          organizationId: input.organizationId,
          stakeholderId: c.stakeholderId,
          kind: c.kind,
          amount: c.amount,
          occurredAt: c.occurredAt,
          periodId: period.id,
          note: c.note,
          createdById: input.actorId,
        })),
      })
    }

    // گام ۶ — حذف اسنپ‌شات PERIOD_END همین دوره (خطوطش cascade می‌شوند، schema.prisma
    // مدل InventoryValuationLine). کار این کارت است، نه کارت ۰۵: @@unique([organizationId,
    // asOf, basis]) وگرنه بستن دوبارهٔ این دوره روی اسنپ‌شات تازه P2002 می‌گیرد، و
    // app/api/inventory/valuation/route.ts (کارت ۰۵) عمداً upsert/delete-and-recreate
    // نمی‌کند.
    await tx.inventoryValuationSnapshot.deleteMany({
      where: { organizationId: input.organizationId, asOf: period.endDate, basis: 'PERIOD_END' },
    })

    // گام ۷ — claim خوش‌بینانهٔ CLOSED→OPEN. نه عدد اسنپ‌شات صفر می‌شود (آن‌ها تا
    // بستهٔ بعدی همین عدد را نشان می‌دهند — وگرنه بکاپ تنها نسخهٔ یک عدد منتشرشده
    // می‌شد)، نه entriesReissueRequired به false برمی‌گردد (آن کار گام ۸ فاز ۲۴ است).
    const claimed = await tx.accountingPeriod.updateMany({
      where: { id: period.id, organizationId: input.organizationId, status: 'CLOSED' },
      data: {
        status: 'OPEN',
        reopenedAt: new Date(),
        reopenedById: input.actorId,
        reopenCount: { increment: 1 },
        entriesReissueRequired: true,
        // ق۱۲ بند ۴ (فاز ۲۱ کارت ۳۲).
        ...clearDepreciationApproval(),
        // ق۸ + OQ-9 (فاز ۲۱ کارت ۴۵).
        ...clearDepreciationNoneSubjectSnapshot(),
      },
    })
    if (claimed.count === 0) throw new Error('REOPEN_RACE_LOST')

    const result = await loadReopenedPeriod(tx, period.id)

    return { period: result, backupId: backup.id }
  })
}
