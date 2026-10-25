'use client'

// فاز ۲۴ (docs/bazaar/features/accounting-suite.md بخش ۵) — داشبورد مالی، صفحه‌ای که
// مشتری اول می‌بیند. KPI و نمودار روند از همان API واقعی گزارش فروش
// (app/(protected)/reports/hooks/use-report-summary.ts) — بازهٔ ثابت ۳۰ روز اخیر.
// کارت‌های بدون بک‌اند (نسبت مالی، جریان نقدی، بدهکاران، چک‌های سررسید) نمونه‌اند.
import { useMemo } from 'react'
import { Card, Skeleton } from '@atlas/ui'
import { tehranDayKey, getTehranTodayIso } from '@/lib/reports/date-range'
import { useReportSummary } from '../../reports/hooks/use-report-summary'
import { KpiCards } from '../../reports/components/kpi-cards'
import { DailyTrendChart } from '../../reports/components/daily-trend-chart'
import { RevenueExpenseChart } from './revenue-expense-chart'
import { FinancialRatioCards } from './financial-ratio-cards'
import { CashFlowCard } from './cash-flow-card'
import { TopDebtorsCard } from './top-debtors-card'
import { UpcomingChequesCard } from './upcoming-cheques-card'
import { OpenDiscrepanciesCard } from './open-discrepancies-card'

export function DashboardContent() {
  const range = useMemo(() => {
    const now = new Date()
    const to = getTehranTodayIso(now)
    const from = tehranDayKey(new Date(now.getTime() - 29 * 24 * 60 * 60 * 1000))
    return { from, to }
  }, [])

  const { data, isLoading, isError, error } = useReportSummary(range)
  const summary = data?.data

  return (
    <div className="space-y-5">
      {isError ? (
        <Card className="p-6 text-sm text-destructive">{error instanceof Error ? error.message : 'خطا در بارگذاری داشبورد'}</Card>
      ) : isLoading && !summary ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-28 w-full rounded-md" />
          ))}
        </div>
      ) : summary ? (
        <>
          <div className="flex items-center justify-between flex-wrap gap-2">
            <p className="text-sm text-muted-foreground">۳۰ روز اخیر — دادهٔ فروش، خرید و انبار واقعی است</p>
          </div>

          <KpiCards kpi={summary.kpi} />

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
            <div className="lg:col-span-2">
              <DailyTrendChart data={summary.dailyTrend} />
            </div>
            <RevenueExpenseChart kpi={summary.kpi} />
          </div>

          <FinancialRatioCards />

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
            <TopDebtorsCard />
            <UpcomingChequesCard />
            <OpenDiscrepanciesCard />
          </div>

          <CashFlowCard />
        </>
      ) : null}
    </div>
  )
}
