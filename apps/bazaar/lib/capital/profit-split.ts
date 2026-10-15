// فاز ۱۷ گام ۵ — تقسیم سود/زیان دورهٔ مالی بین ذی‌نفعان.
// spec: docs/bazaar/features/purchasing-costing-and-investors.md §۴-۵ (فرمول) · §۶-۹ (تله ۹)
// pack: docs/bazaar/tasks/phase-17/PACK.md ق۴ (گرد کردن) · ق۸ (تسویه) · ق۹ (جبران زیان) ·
//        ق۱۱ (وزن سرمایه) · ق۱۲ (featureCapital خاموش) · BRIEF ت۳ ت۴ ت۹ ت۱۰
//
// این ماژول خالص است: هیچ `db`، هیچ import اجرایی از Prisma — فقط آرایه‌های ساده و
// Mapهای از‌قبل‌محاسبه‌شده (`computeWeightedCapital` همین پوشه). تایپ enum از
// @prisma/bazaar-client فقط زمان کامپایل است (الگوی lib/accounting/types.ts).
//
// 🔴 هر تقسیمی از `splitProportional` (lib/money/allocate.ts) می‌گذرد تا Σ سهم‌های
// ذخیره‌شده دقیقاً برابر مبلغ اصلی بماند — شامل سهم مدیریت، که چون درصد است وسوسه می‌کند
// مستقیم `Math.round(netProfit * p / 100)` زده شود؛ همین باعث می‌شود جمع چند درصد گرد‌شده
// از یک عدد تومانی فرد، با خود آن عدد نخواند. به همین دلیل سهم مدیریت و استخر سرمایه با
// **یک** فراخوانی splitProportional محاسبه می‌شوند (وزن‌ها: درصد مدیریت هر شریک به‌ترتیب،
// و در آخر درصد سرمایه) — نه دو عدد جدا که هرکدام رو به پایین/بالا گرد شوند.
import type { $Enums } from '@prisma/bazaar-client'
import { splitProportional } from '@/lib/money/allocate'

export type StakeholderKind = $Enums.StakeholderKind
export type LossBearing = $Enums.LossBearing

/** پرتاب می‌شود وقتی featureCapital روشن است ولی هیچ ذی‌نفع فعالی وجود ندارد (ق۱۲). */
export class NoActiveStakeholdersError extends Error {
  constructor() {
    super('NO_ACTIVE_STAKEHOLDERS')
  }
}

/** ستون‌های لازم از Stakeholder برای تقسیم — نه کل مدل. */
export interface StakeholderShareInput {
  id: string
  /** برای ترتیب قطعی (createdAt سپس id) — همان الگوی activePartners در credit-moves.ts. */
  createdAt: Date
  kind: StakeholderKind
  /** فقط برای PARTNER معنا دارد؛ برای INVESTOR باید ۰ باشد — این تابع آن را فرض نمی‌کند،
   *  می‌سنجد (پایین‌تر). */
  managementSharePercent: number
}

export interface SplitPeriodProfitInput {
  /** سود خالص دوره — می‌تواند منفی باشد. */
  netProfit: number
  capitalSharePercent: number
  lossBearing: LossBearing
  /** ق۱۲: خاموش ⟹ نبودِ ذی‌نفع فعال ساکت است و `[]` برمی‌گردد؛ روشن ⟹ خطا. */
  featureCapital: boolean
  /** همهٔ ذی‌نفعان **فعال** سازمان — هم PARTNER هم INVESTOR. */
  stakeholders: StakeholderShareInput[]
  /** خروجی computeWeightedCapital — وزن سرمایهٔ هر ذی‌نفع در همین دوره. */
  weightedCapital: Map<string, number>
  /** مانده‌ی سرمایهٔ هر ذی‌نفع در `endDate` دوره (نه امروز) — برای جبران زیان انباشته (ق۹). */
  capitalBalanceAtEndDate: Map<string, number>
}

export interface PeriodSplit {
  stakeholderId: string
  /** مبنای محاسبه، برای ذخیره مستقیم در ProfitDistribution.weightedCapital. */
  weightedCapital: number
  managementAmount: number
  capitalAmount: number
  /** سهم **ناخالص** — جبران زیان از همین کسر می‌شود، در دیتابیس ذخیره می‌شود (ق۹). */
  total: number
  /** چه مقدار از `total` صرف پر کردن مانده‌ی منفی شد. پرداختی = total − lossRecoveryAmount
   *  (مشتق، هرگز این‌جا یا در دیتابیس ذخیره نمی‌شود — صدازننده حساب می‌کند). */
  lossRecoveryAmount: number
}

function byCreatedAtThenId(a: StakeholderShareInput, b: StakeholderShareInput): number {
  const byDate = a.createdAt.getTime() - b.createdAt.getTime()
  if (byDate !== 0) return byDate
  return a.id < b.id ? -1 : a.id > b.id ? 1 : 0
}

/**
 * تقسیم سود/زیان یک دوره بین ذی‌نفعان فعال — هر دو شاخهٔ §۴-۵.
 *
 * سود (`netProfit >= 0`) **و** زیان با `lossBearing = SAME_AS_PROFIT` از یک مسیر رد
 * می‌شوند: یک `splitProportional` واحد روی `netProfit` با وزن‌های
 * `[managementSharePercent هر PARTNER به‌ترتیب, capitalSharePercent]` — عنصر آخر همان
 * استخر سرمایه است و چون همه از یک فراخوانی برمی‌گردند، `Σ (سهم‌های مدیریت) + استخر
 * سرمایه === netProfit` همیشه برقرار است، نه فقط «تقریباً».
 *
 * زیان با `lossBearing = CAPITAL_ONLY`: سهم مدیریت صفر برای همه (حتی اگر خودِ netProfit
 * را هم با وزن‌های مدیریت تقسیم می‌کردیم، این‌جا صریحاً صفر می‌شود)، و کل `netProfit`
 * (منفی) مستقیماً استخر سرمایه است.
 *
 * در هر دو حالت، استخر سرمایه با یک `splitProportional` دوم بین **همهٔ** ذی‌نفعان
 * (PARTNER و INVESTOR) به نسبت `weightedCapital` تقسیم می‌شود.
 *
 * 🛡️ وزن منفی: یک ذی‌نفع که در این دوره مانده‌اش منفی مانده (زیان انباشتهٔ دورهٔ قبل)
 * می‌تواند `weightedCapital` منفی داشته باشد. `splitProportional` روی وزن منفی خطا
 * می‌دهد (و درست هم همین است — «سهمِ منفی از یک استخر» بی‌معناست)، پس این‌جا پیش از
 * تقسیم، وزن منفی به ۰ محدود می‌شود: او از استخر سرمایهٔ این دوره سهمی نمی‌گیرد، ولی
 * جبران زیانش (پایین‌تر) دست‌نخورده می‌ماند. سند و کارت صریحاً این حالت را نگفته‌اند؛
 * بدون این محدودسازی، دقیقاً سناریوی ق۹ (کسی که مانده‌اش منفی است) کل بستنِ دوره را با
 * یک exception از `allocate.ts` متوقف می‌کرد.
 */
export function splitPeriodProfit(input: SplitPeriodProfitInput): PeriodSplit[] {
  const { netProfit, capitalSharePercent, lossBearing, featureCapital, weightedCapital, capitalBalanceAtEndDate } =
    input

  if (input.stakeholders.length === 0) {
    if (featureCapital) throw new NoActiveStakeholdersError()
    return []
  }

  for (const s of input.stakeholders) {
    if (s.kind === 'INVESTOR' && s.managementSharePercent !== 0) {
      // داده‌ی فاسد — ستون باید همیشه ۰ باشد برای INVESTOR؛ اعتماد نمی‌کنیم، می‌سنجیم.
      throw new Error('INVESTOR_WITH_MANAGEMENT_SHARE')
    }
  }

  const ordered = [...input.stakeholders].sort(byCreatedAtThenId)
  const partners = ordered.filter((s) => s.kind === 'PARTNER')

  const useProfitShape = netProfit >= 0 || lossBearing === 'SAME_AS_PROFIT'

  const managementAmountById = new Map<string, number>()
  let capitalPool: number

  if (useProfitShape) {
    const weights = [...partners.map((p) => p.managementSharePercent), capitalSharePercent]
    const shares = splitProportional(netProfit, weights)
    partners.forEach((p, i) => managementAmountById.set(p.id, shares[i]!))
    capitalPool = shares[shares.length - 1]!
  } else {
    // زیان با lossBearing = CAPITAL_ONLY: سهم مدیریت صفر برای همه؛ کل زیان استخر سرمایه است.
    capitalPool = netProfit
  }

  const capitalWeights = ordered.map((s) => Math.max(0, weightedCapital.get(s.id) ?? 0))
  const capitalShares = splitProportional(capitalPool, capitalWeights)

  return ordered.map((s, i) => {
    const managementAmount = managementAmountById.get(s.id) ?? 0
    const capitalAmount = capitalShares[i]!
    const total = managementAmount + capitalAmount
    const balance = capitalBalanceAtEndDate.get(s.id) ?? 0
    const lossRecoveryAmount = balance < 0 ? Math.min(total, -balance) : 0

    return {
      stakeholderId: s.id,
      weightedCapital: weightedCapital.get(s.id) ?? 0,
      managementAmount,
      capitalAmount,
      total,
      lossRecoveryAmount,
    }
  })
}
