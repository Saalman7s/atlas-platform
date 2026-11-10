'use client'

// ETB-M20 card 1 — نمودار ستونی گروهی رشد ترازنامه (۳ سال) + کارت‌های رشد سال‌به‌سال.
// الگوی نمودار از `earnings-chart.tsx` (apexcharts با dynamic import، چون window را در
// module scope می‌خواند و SSR را می‌شکند) و الگوی کارت رشد از `dashboard-kpi-cards.tsx`.
import dynamic from 'next/dynamic'
import type { ApexOptions } from 'apexcharts'
import { Card, CardContent, CardHeader, CardTitle } from '@atlas/ui'
import { TrendingUp, TrendingDown, FileWarning } from 'lucide-react'
import {
  type BalanceSheetGrowthDataset,
  pickDisplayUnit,
  yoyGrowthPercent,
} from '@/lib/finance/balance-sheet-growth-shared'

const ApexChart = dynamic(() => import('react-apexcharts'), { ssr: false })

const faNumber = new Intl.NumberFormat('fa-IR')
const faPercent = new Intl.NumberFormat('fa-IR', { maximumFractionDigits: 1 })

function toPersianDigits(value: number | string): string {
  return String(value).replace(/\d/g, (d) => '۰۱۲۳۴۵۶۷۸۹'[Number(d)])
}

interface IBalanceSheetGrowthCardProps {
  data: BalanceSheetGrowthDataset | null
}

function GrowthStat({ label, fromYear, toYear, percent }: { label: string; fromYear: number; toYear: number; percent: number | null }) {
  const isUp = (percent ?? 0) >= 0
  return (
    <div className="flex items-center justify-between gap-3 rounded-lg border border-border p-3.5">
      <div>
        <p className="text-xs text-muted-foreground">{label}</p>
        <p className="text-xs text-muted-foreground mt-0.5">
          {toPersianDigits(fromYear)} ← {toPersianDigits(toYear)}
        </p>
      </div>
      {percent === null ? (
        <span className="text-sm text-muted-foreground">—</span>
      ) : (
        <span className={`flex items-center gap-1 text-sm font-semibold ${isUp ? 'text-success' : 'text-destructive'}`}>
          {isUp ? <TrendingUp className="size-4" /> : <TrendingDown className="size-4" />}
          {faPercent.format(Math.abs(percent))}٪
        </span>
      )}
    </div>
  )
}

function BalanceSheetGrowthCard({ data }: IBalanceSheetGrowthCardProps) {
  if (!data || data.years.length === 0) {
    return (
      <Card className="h-full">
        <CardHeader>
          <CardTitle>رشد ترازنامه</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-col items-center justify-center gap-3 py-10 text-center">
          <FileWarning className="size-8 text-muted-foreground" />
          <p className="text-sm text-muted-foreground">داده‌ی ترازنامه بارگذاری نشده</p>
        </CardContent>
      </Card>
    )
  }

  const years = data.years
  const unitValues = years.flatMap((y) => [y.totalAssets, y.totalLiabilities, y.totalEquity, y.cash])
  const { divisor, label: unitLabel } = pickDisplayUnit(unitValues)
  const scale = (v: number) => Math.round((v / divisor) * 100) / 100

  const categories = years.map((y) => toPersianDigits(y.year))

  const options: ApexOptions = {
    chart: { type: 'bar', toolbar: { show: false }, height: 320 },
    plotOptions: { bar: { columnWidth: '60%', borderRadius: 4 } },
    dataLabels: { enabled: false },
    xaxis: {
      categories,
      axisBorder: { show: false },
      axisTicks: { show: false },
      labels: { style: { colors: 'var(--color-secondary-foreground)', fontSize: '12px' } },
    },
    yaxis: {
      labels: {
        style: { colors: 'var(--color-secondary-foreground)', fontSize: '12px' },
        formatter: (v: number) => faNumber.format(Math.round(v)),
      },
      title: { text: unitLabel, style: { color: 'var(--color-secondary-foreground)' } },
    },
    legend: { position: 'top', labels: { colors: 'var(--color-foreground)' } },
    grid: {
      borderColor: 'var(--color-border)',
      strokeDashArray: 5,
      xaxis: { lines: { show: false } },
      yaxis: { lines: { show: true } },
    },
    // success/info به‌صورت مستقیم در @theme این اپ تعریف نشده‌اند (فقط در Badge با fallback
    // استفاده می‌شوند) — همان الگوی fallback را اینجا هم به‌کار می‌بریم، نه رنگ هاردکد خالص.
    colors: [
      'var(--color-primary)',
      'var(--color-destructive)',
      'var(--color-success-accent, var(--color-green-500))',
      'var(--color-info-accent, var(--color-blue-500))',
    ],
    tooltip: {
      y: {
        formatter: (v: number) => `${faNumber.format(Math.round(v * divisor))} ریال`,
      },
    },
    series: [
      { name: 'جمع دارایی', data: years.map((y) => scale(y.totalAssets)) },
      { name: 'جمع بدهی', data: years.map((y) => scale(y.totalLiabilities)) },
      { name: 'حقوق مالکانه', data: years.map((y) => scale(y.totalEquity)) },
      { name: 'موجودی نقد', data: years.map((y) => scale(y.cash)) },
    ],
  }

  const first = years[0]
  const last = years[years.length - 1]
  const mid = years.length > 2 ? years[1] : undefined

  return (
    <Card className="h-full">
      <CardHeader>
        <CardTitle>رشد ترازنامه — {toPersianDigits(first.year)} تا {toPersianDigits(last.year)}</CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col gap-5">
        <ApexChart options={options} series={options.series} type="bar" height={320} />
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {mid && (
            <GrowthStat
              label="رشد جمع دارایی"
              fromYear={first.year}
              toYear={mid.year}
              percent={yoyGrowthPercent(first.totalAssets, mid.totalAssets)}
            />
          )}
          {mid && (
            <GrowthStat
              label="رشد جمع دارایی"
              fromYear={mid.year}
              toYear={last.year}
              percent={yoyGrowthPercent(mid.totalAssets, last.totalAssets)}
            />
          )}
          <GrowthStat
            label="رشد کل دوره"
            fromYear={first.year}
            toYear={last.year}
            percent={yoyGrowthPercent(first.totalAssets, last.totalAssets)}
          />
        </div>
      </CardContent>
    </Card>
  )
}

export { BalanceSheetGrowthCard, type IBalanceSheetGrowthCardProps }
