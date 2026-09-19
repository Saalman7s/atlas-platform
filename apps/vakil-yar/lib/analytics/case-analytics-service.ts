// آنالیز پرونده (S1-K) — این فایل هیچ کوئری خامی روی db.case نمی‌زند. دامنه‌ی داده دقیقاً
// همان چیزی است که lib/case/case-service.ts (listCasesForUser) برای همین کاربر برمی‌گرداند؛
// دیدپذیری (case.view.office / case.manage.own / case.view.assigned) آنجا با can() تعیین
// می‌شود، اینجا فقط روی خروجی‌اش تجمیع می‌کنیم. اگر این‌جا کوئری مستقل بزنیم، کارآموز
// اعداد کل دفتر را می‌بیند — نشتی داده‌ی واقعی، نه باگ نمایشی (رجوع به بند ۹ اسپرینت‌داک).
import type { CaseStatus, CaseType } from '@/lib/db'
import type { CurrentUser } from '@/lib/current-user'
import { listCasesForUser } from '@/lib/case/case-service'
import { caseStatusLabels, caseTypeLabels } from '@/lib/case/labels'

export type Breakdown = { name: string; value: number }
export type YearTrendPoint = { name: string; ورودی: number; مختومه: number }

export type CaseAnalytics = {
  /** تعداد کل پرونده‌های قابل‌مشاهده‌ی همین کاربر — مجموع هر نمودار زیر باید دقیقاً همین باشد */
  totalVisible: number
  activeCount: number
  wonCount: number
  wonRatePercent: number | null // درصد از میان پرونده‌های مختومه؛ اگر مختومه‌ای نبود null
  avgDurationYears: number | null // میانگین (سال مختومه − سال ورود) فقط روی پرونده‌های هر دو فیلد را دارند
  byType: Breakdown[]
  byStatus: Breakdown[]
  byComplex: Breakdown[]
  byCity: Breakdown[]
  byResult: Breakdown[]
  yearTrend: YearTrendPoint[]
}

const UNSPECIFIED_COMPLEX = 'نامشخص'
const UNSPECIFIED_CITY = 'نامشخص'
const NO_RESULT_YET = 'ثبت نشده'

const CLOSED_STATUSES: CaseStatus[] = ['CLOSED_WON', 'CLOSED_LOST', 'CLOSED_SETTLED'] as CaseStatus[]

function countBy(values: string[]): Breakdown[] {
  const map = new Map<string, number>()
  for (const v of values) map.set(v, (map.get(v) ?? 0) + 1)
  return Array.from(map.entries())
    .map(([name, value]) => ({ name, value }))
    .sort((a, b) => b.value - a.value)
}

export async function getCaseAnalytics(user: CurrentUser, tenantId: string): Promise<CaseAnalytics> {
  // بدون فیلتر — همان چیزی که خود کاربر در لیست پرونده‌ها می‌بیند، نه بیشتر.
  const cases = await listCasesForUser(user, tenantId, {})

  const totalVisible = cases.length
  const activeCount = cases.filter((c) => !CLOSED_STATUSES.includes(c.status) && c.status !== 'ARCHIVED').length
  const closedCases = cases.filter((c) => CLOSED_STATUSES.includes(c.status))
  const wonCount = cases.filter((c) => c.status === 'CLOSED_WON').length
  const wonRatePercent = closedCases.length > 0 ? Math.round((wonCount / closedCases.length) * 100) : null

  // entryYear/closureYear اعداد سال جلالی‌اند (نه DateTime) — طبق spec تبدیل نمی‌شوند،
  // فقط تفاضل دو عدد صحیح برای میانگین طول پرونده به «سال» (نه ماه، چون داده فقط granularity
  // سالانه دارد؛ رجوع به گزارش نهایی برای این انحراف از سند sample-data قدیمی).
  const withDuration = cases.filter(
    (c): c is typeof c & { entryYear: number; closureYear: number } => c.entryYear != null && c.closureYear != null,
  )
  const avgDurationYears =
    withDuration.length > 0
      ? Math.round(
          (withDuration.reduce((sum, c) => sum + (c.closureYear - c.entryYear), 0) / withDuration.length) * 10,
        ) / 10
      : null

  const byType = countBy(cases.map((c) => caseTypeLabels[c.caseType as CaseType] ?? c.caseType))
  const byStatus = countBy(cases.map((c) => caseStatusLabels[c.status as CaseStatus] ?? c.status))
  const byComplex = countBy(cases.map((c) => c.judicialComplex?.trim() || UNSPECIFIED_COMPLEX))
  const byCity = countBy(cases.map((c) => c.city?.trim() || UNSPECIFIED_CITY))
  const byResult = countBy(cases.map((c) => c.result?.trim() || NO_RESULT_YET))

  const years = new Set<number>()
  for (const c of cases) {
    if (c.entryYear != null) years.add(c.entryYear)
    if (c.closureYear != null) years.add(c.closureYear)
  }
  const yearTrend: YearTrendPoint[] = Array.from(years)
    .sort((a, b) => a - b)
    .map((year) => ({
      name: String(year),
      ورودی: cases.filter((c) => c.entryYear === year).length,
      مختومه: cases.filter((c) => c.closureYear === year).length,
    }))

  return {
    totalVisible,
    activeCount,
    wonCount,
    wonRatePercent,
    avgDurationYears,
    byType,
    byStatus,
    byComplex,
    byCity,
    byResult,
    yearTrend,
  }
}
