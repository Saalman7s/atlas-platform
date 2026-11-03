// فاز ۹ (docs/bazaar/features/dashboard-and-reports.md) — داشبورد و گزارش فروش.
// الگوی صفحه از apps/bazaar/app/(protected)/shifts/components/shift-report.tsx و
// apps/bazaar/app/(protected)/settlement/page.tsx گرفته شده. فقط ADMIN/SUPER_ADMIN
// (گارد سمت سرور در app/api/reports/summary/route.ts؛ از منو هم مخفی است).
'use client'

import { useMemo, useState } from 'react'
import { JalaliDatePicker } from '@atlas/persian-date'
import { Card, Container, KeenIcon, Label, Skeleton, Toolbar, ToolbarHeading, ToolbarTitle } from '@atlas/ui'
import { getTehranThisWeekRange, getTehranTodayIso } from '@/lib/reports/date-range'
import { useMoney } from '@/hooks/use-money'
import { useReportSummary } from './hooks/use-report-summary'
import { KpiCards } from './components/kpi-cards'
import { DailyTrendChart } from './components/daily-trend-chart'
import { TopProductsTable } from './components/top-products-table'
import { CategoryBreakdownTable } from './components/category-breakdown-table'
import { SupplierBreakdownTable } from './components/supplier-breakdown-table'
import { PaymentBreakdownTable } from './components/payment-breakdown-table'
import { SponsorStatusTable } from './components/sponsor-status-table'

type Preset = 'today' | 'week' | 'custom'

export default function ReportsPage() {
  const { formatMoney: fmt } = useMoney()
  const today = useMemo(() => getTehranTodayIso(), [])
  const [preset, setPreset] = useState<Preset>('today')
  const [customFrom, setCustomFrom] = useState(today)
  const [customTo, setCustomTo] = useState(today)

  const range = useMemo(() => {
    if (preset === 'today') return { from: today, to: today }
    if (preset === 'week') return getTehranThisWeekRange()
    return { from: customFrom || today, to: customTo || today }
  }, [preset, today, customFrom, customTo])

  const { data, isLoading, isError, error } = useReportSummary(range)
  const summary = data?.data

  return (
    <>
      <Container>
        <Toolbar>
          <ToolbarHeading>
            <ToolbarTitle>گزارش فروش</ToolbarTitle>
            <p className="text-sm text-muted-foreground">فروش، سود ناخالص و تفکیک‌ها برای بازهٔ انتخاب‌شده</p>
          </ToolbarHeading>
        </Toolbar>
      </Container>

      <Container>
        <div className="space-y-5">
          <Card className="p-4 flex flex-wrap items-end gap-3">
            <div className="flex items-center gap-1.5 rounded-md border border-border p-1">
              {(
                [
                  { key: 'today', label: 'امروز' },
                  { key: 'week', label: 'این هفته' },
                  { key: 'custom', label: 'بازهٔ دلخواه' },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.key}
                  type="button"
                  onClick={() => setPreset(opt.key)}
                  className={`rounded px-3 py-1.5 text-sm transition-colors ${
                    preset === opt.key ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:bg-accent'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            {preset === 'custom' && (
              <div className="flex flex-wrap items-end gap-3">
                <div className="space-y-1.5">
                  <Label className="text-xs text-muted-foreground">از تاریخ</Label>
                  <JalaliDatePicker value={customFrom} onChange={setCustomFrom} maxDate={customTo || today} />
                </div>
                <div className="space-y-1.5">
                  <Label className="text-xs text-muted-foreground">تا تاریخ</Label>
                  <JalaliDatePicker value={customTo} onChange={setCustomTo} minDate={customFrom} maxDate={today} />
                </div>
              </div>
            )}
          </Card>

          {isError ? (
            <Card className="p-6 text-sm text-destructive">{error instanceof Error ? error.message : 'خطا در بارگذاری گزارش'}</Card>
          ) : isLoading && !summary ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
              {Array.from({ length: 5 }).map((_, i) => (
                <Skeleton key={i} className="h-28 w-full rounded-md" />
              ))}
            </div>
          ) : summary ? (
            <div className="space-y-5">
              <KpiCards kpi={summary.kpi} />

              <DailyTrendChart data={summary.dailyTrend} />

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                <TopProductsTable rows={summary.topProducts} />
                <CategoryBreakdownTable rows={summary.categoryBreakdown} />
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                <SupplierBreakdownTable rows={summary.supplierBreakdown} />
                <PaymentBreakdownTable rows={summary.paymentBreakdown} />
              </div>

              <SponsorStatusTable rows={summary.sponsorStatus} />

              <Card className="p-4 flex items-center justify-between">
                <div className="flex items-center gap-2 text-sm font-medium">
                  <KeenIcon icon="arrow-circle-left" className="size-4 text-muted-foreground" />
                  مرجوعی‌های بازه
                </div>
                <div className="flex items-center gap-6 text-sm">
                  <span className="text-muted-foreground">
                    تعداد: <span className="font-mono text-foreground">{summary.returns.count.toLocaleString('en-US')}</span>
                  </span>
                  <span className="text-muted-foreground">
                    جمع مبلغ: <span className="font-mono text-foreground">{fmt(summary.returns.totalAmount)}</span>
                  </span>
                </div>
              </Card>
            </div>
          ) : null}
        </div>
      </Container>
    </>
  )
}
