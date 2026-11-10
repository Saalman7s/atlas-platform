'use client'

// ETB-M20 card 4 — بازطراحی کارت رشد ترازنامه: ۴ شاخص کلیدی + نمودار ستونی/خطی + بخش اندازه‌ی ترازنامه.
// هیچ import سروری اینجا نیست. بدون وابستگی تازه. الگوی نمودار از `earnings-chart.tsx`.
import dynamic from 'next/dynamic'
import type { ApexOptions } from 'apexcharts'
import { Card, CardContent, CardHeader, CardTitle } from '@atlas/ui'
import { TrendingUp, TrendingDown, Minus, FileWarning } from 'lucide-react'
import {
  type BalanceSheetGrowthDataset,
  yoyGrowthPercent,
  equitySharePercent,
  debtToEquityRatio,
} from '@/lib/finance/balance-sheet-growth-shared'

const ApexChart = dynamic(() => import('react-apexcharts'), { ssr: false })

// ─── Formatters ──────────────────────────────────────────────────────────────

const fa1d = new Intl.NumberFormat('fa-IR', { maximumFractionDigits: 1, minimumFractionDigits: 1 })

function toPersian(v: number | string): string {
  return String(v).replace(/\d/g, (d) => '۰۱۲۳۴۵۶۷۸۹'[Number(d)])
}

function fmtBillions(v: number): string {
  return fa1d.format(v / 1_000_000_000)
}

// ─── KPI card ────────────────────────────────────────────────────────────────

interface KpiCardProps {
  label: string
  formula: string
  mainText: string
  subText: string
  isGood: boolean | null
  betterWhenDown?: boolean
}

function KpiCard({ label, formula, mainText, subText, isGood }: KpiCardProps) {
  const colorClass =
    isGood === null
      ? 'text-muted-foreground'
      : isGood
        ? 'text-success'
        : 'text-destructive'
  const Icon = isGood === null ? Minus : isGood ? TrendingUp : TrendingDown

  return (
    <div className="rounded-xl border border-border bg-card p-3.5 flex flex-col gap-1.5 min-w-0">
      <p className="text-xs text-muted-foreground font-medium leading-tight">{label}</p>
      <div className={`flex items-center gap-1 ${colorClass}`}>
        <Icon className="size-4 shrink-0" />
        <span className="text-base font-bold leading-tight break-all">{mainText}</span>
      </div>
      <p className="text-xs text-muted-foreground leading-snug">{subText}</p>
      <p className="text-[10px] text-muted-foreground/60 mt-0.5 leading-tight">{formula}</p>
    </div>
  )
}

// ─── Main component ───────────────────────────────────────────────────────────

interface IBalanceSheetGrowthCardProps {
  data: BalanceSheetGrowthDataset | null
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

  // Sort ascending so oldest year is first (در RTL: ۱۴۰۲ سمت راست، ۱۴۰۴ سمت چپ)
  const years = [...data.years].sort((a, b) => a.year - b.year)
  const hasMultiYears = years.length >= 2
  const first = years[0]
  const last = years[years.length - 1]

  // ─── Computed metrics ─────────────────────────────────────────────────────

  // 1. Equity growth (up = better)
  const equityChange = hasMultiYears ? yoyGrowthPercent(first.totalEquity, last.totalEquity) : null
  const equityKpi: KpiCardProps = (() => {
    if (equityChange === null) {
      return {
        label: 'حقوق مالکانه',
        formula: 'تغییر کل دوره',
        mainText: '—',
        subText: `${fmtBillions(last.totalEquity)} میلیارد ریال`,
        isGood: null,
      }
    }
    const isGood = equityChange >= 0
    const sign = equityChange > 0 ? '+' : equityChange < 0 ? '−' : ''
    return {
      label: 'حقوق مالکانه',
      formula: 'تغییر کل دوره',
      mainText: `${sign}${fa1d.format(Math.abs(equityChange))}٪`,
      subText: `از ${fmtBillions(first.totalEquity)} به ${fmtBillions(last.totalEquity)} میلیارد`,
      isGood,
    }
  })()

  // 2. Total liabilities (down = better)
  const liabChange = hasMultiYears ? yoyGrowthPercent(first.totalLiabilities, last.totalLiabilities) : null
  const liabKpi: KpiCardProps = (() => {
    if (liabChange === null) {
      return {
        label: 'جمع بدهی',
        formula: 'تغییر کل دوره',
        mainText: '—',
        subText: `${fmtBillions(last.totalLiabilities)} میلیارد ریال`,
        isGood: null,
        betterWhenDown: true,
      }
    }
    const isGood = liabChange <= 0 // down = better
    const absVal = fa1d.format(Math.abs(liabChange))
    const dirText = liabChange < 0 ? `کاهش ${absVal}٪` : `افزایش ${absVal}٪`
    return {
      label: 'جمع بدهی',
      formula: 'تغییر کل دوره',
      mainText: dirText,
      subText: `از ${fmtBillions(first.totalLiabilities)} به ${fmtBillions(last.totalLiabilities)} میلیارد`,
      isGood,
      betterWhenDown: true,
    }
  })()

  // 3. Equity share % (up = better)
  const shareFirst = equitySharePercent(first.totalEquity, first.totalAssets)
  const shareLast = equitySharePercent(last.totalEquity, last.totalAssets)
  const shareIsGood: boolean | null =
    hasMultiYears && shareFirst !== null && shareLast !== null
      ? shareLast >= shareFirst
      : null
  const shareKpi: KpiCardProps = {
    label: 'سهم حقوق مالکانه',
    formula: 'حقوق مالکانه ÷ جمع دارایی',
    mainText:
      shareLast !== null
        ? `${fa1d.format(shareLast)}٪`
        : '—',
    subText:
      shareFirst !== null && hasMultiYears
        ? `از ${fa1d.format(shareFirst)}٪ در سال ${toPersian(first.year)}`
        : `سال ${toPersian(last.year)}`,
    isGood: shareIsGood,
  }

  // 4. Debt-to-equity ratio (down = better)
  const d2eFirst = debtToEquityRatio(first.totalLiabilities, first.totalEquity)
  const d2eLast = debtToEquityRatio(last.totalLiabilities, last.totalEquity)
  const d2eIsGood: boolean | null =
    hasMultiYears && d2eFirst !== null && d2eLast !== null
      ? d2eLast <= d2eFirst
      : null
  const d2eKpi: KpiCardProps = {
    label: 'نسبت بدهی به حقوق مالکانه',
    formula: 'جمع بدهی ÷ حقوق مالکانه',
    mainText: d2eLast !== null ? fa1d.format(d2eLast) : '—',
    subText:
      d2eFirst !== null && hasMultiYears
        ? `از ${fa1d.format(d2eFirst)} در سال ${toPersian(first.year)}`
        : `سال ${toPersian(last.year)}`,
    isGood: d2eIsGood,
    betterWhenDown: true,
  }

  const kpis: KpiCardProps[] = [equityKpi, liabKpi, shareKpi, d2eKpi]

  // ─── Main chart ───────────────────────────────────────────────────────────

  // apexcharts محور x را همیشه چپ‌به‌راست می‌کشد؛ برای خوانش RTL (۱۴۰۲ راست ⇒ ۱۴۰۴ چپ،
  // هم‌جهت با جدول زیر) فقط ترتیب نمایش برعکس می‌شود — داده همان است.
  const chartYears = [...years].reverse()
  const categories = chartYears.map((y) => toPersian(y.year))
  const equityData = chartYears.map((y) => Math.round((y.totalEquity / 1e9) * 10) / 10)
  const liabData = chartYears.map((y) => Math.round((y.totalLiabilities / 1e9) * 10) / 10)
  const shareLineData = chartYears.map((y) => {
    const s = equitySharePercent(y.totalEquity, y.totalAssets)
    return s !== null ? Math.round(s * 10) / 10 : 0
  })

  const chartSeries: ApexAxisChartSeries = [
    { name: 'حقوق مالکانه', type: 'bar', data: equityData },
    { name: 'جمع بدهی', type: 'bar', data: liabData },
    { name: 'سهم حقوق مالکانه ٪', type: 'line', data: shareLineData },
  ]

  const chartOptions: ApexOptions = {
    chart: {
      type: 'line',
      toolbar: { show: false },
      height: 260,
    },
    plotOptions: {
      bar: { columnWidth: '55%', borderRadius: 3 },
    },
    dataLabels: { enabled: false },
    stroke: {
      width: [0, 0, 3],
      curve: 'smooth',
    },
    colors: [
      'var(--color-success-accent, var(--color-green-500, #22c55e))',
      'var(--color-amber-500, #f59e0b)',
      'var(--color-primary)',
    ],
    xaxis: {
      categories,
      axisBorder: { show: false },
      axisTicks: { show: false },
      labels: {
        style: { colors: 'var(--color-secondary-foreground)', fontSize: '12px' },
      },
    },
    yaxis: [
      {
        opposite: true,
        min: 0,
        title: {
          text: 'میلیارد ریال',
          style: { color: 'var(--color-secondary-foreground)', fontSize: '11px' },
        },
        labels: {
          style: { colors: 'var(--color-secondary-foreground)', fontSize: '11px' },
          formatter: (v: number) => fa1d.format(v),
        },
      },
      {
        seriesName: 'حقوق مالکانه',
        show: false,
        min: 0,
      },
      {
        min: 0,
        max: 100,
        title: {
          text: '٪',
          style: { color: 'var(--color-secondary-foreground)', fontSize: '11px' },
        },
        labels: {
          style: { colors: 'var(--color-secondary-foreground)', fontSize: '11px' },
          formatter: (v: number) => `${fa1d.format(v)}٪`,
        },
      },
    ],
    legend: {
      position: 'top',
      labels: { colors: 'var(--color-foreground)' },
    },
    grid: {
      borderColor: 'var(--color-border)',
      strokeDashArray: 5,
      xaxis: { lines: { show: false } },
      yaxis: { lines: { show: true } },
    },
    markers: {
      size: [0, 0, 5],
      strokeColors: 'var(--color-primary)',
      strokeWidth: 2,
      colors: ['var(--color-card)'],
      hover: { size: 7 },
    },
    tooltip: {
      shared: true,
      intersect: false,
      y: [
        { formatter: (v: number) => `${fa1d.format(v)} میلیارد ریال` },
        { formatter: (v: number) => `${fa1d.format(v)} میلیارد ریال` },
        { formatter: (v: number) => `${fa1d.format(v)}٪` },
      ],
    },
  }

  // ─── Balance sheet size ───────────────────────────────────────────────────

  const assetChange = hasMultiYears ? yoyGrowthPercent(first.totalAssets, last.totalAssets) : null
  const cashChange = hasMultiYears ? yoyGrowthPercent(first.cash, last.cash) : null

  function neutralChange(change: number | null): string {
    if (change === null) return '—'
    const sign = change > 0 ? '+' : change < 0 ? '−' : ''
    return `(${sign}${fa1d.format(Math.abs(change))}٪)`
  }

  return (
    <Card className="h-full">
      <CardHeader>
        <CardTitle>
          رشد ترازنامه — {toPersian(first.year)} تا {toPersian(last.year)}
        </CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col gap-5">

        {/* ۴ کارت شاخص کلیدی */}
        <div className="grid grid-cols-2 gap-3">
          {kpis.map((kpi) => (
            <KpiCard key={kpi.label} {...kpi} />
          ))}
        </div>

        {/* نمودار اصلی: ستونی حقوق مالکانه/بدهی + خط سهم ٪ */}
        <div>
          <p className="text-xs text-muted-foreground mb-1 px-1">
            حقوق مالکانه و بدهی (میلیارد ریال) + سهم حقوق مالکانه (٪ — محور چپ)
          </p>
          <ApexChart
            options={chartOptions}
            series={chartSeries}
            type="line"
            height={260}
          />
        </div>

        {/* اندازه‌ی ترازنامه — رنگ خنثی، بدون هشدار قرمز */}
        <div className="rounded-xl border border-border bg-muted/30 p-4 flex flex-col gap-3">
          <p className="text-sm font-medium text-muted-foreground">اندازه‌ی ترازنامه (میلیارد ریال)</p>
          <div className="overflow-x-auto">
            <table className="w-full text-sm border-collapse">
              <thead>
                <tr>
                  <th className="text-right text-xs text-muted-foreground font-normal pb-2 pe-3">ردیف</th>
                  {years.map((y) => (
                    <th
                      key={y.year}
                      className="text-left text-xs text-muted-foreground font-normal pb-2 ps-3 whitespace-nowrap"
                    >
                      {toPersian(y.year)}
                    </th>
                  ))}
                  <th className="text-left text-xs text-muted-foreground font-normal pb-2 ps-3">
                    تغییر
                  </th>
                </tr>
              </thead>
              <tbody>
                <tr className="border-t border-border/50">
                  <td className="text-muted-foreground py-1.5 pe-3 whitespace-nowrap text-xs">جمع دارایی</td>
                  {years.map((y) => (
                    <td
                      key={y.year}
                      className="font-medium text-foreground py-1.5 ps-3 whitespace-nowrap text-xs"
                    >
                      {fmtBillions(y.totalAssets)}
                    </td>
                  ))}
                  <td className="py-1.5 ps-3 text-muted-foreground whitespace-nowrap text-xs">
                    {neutralChange(assetChange)}
                  </td>
                </tr>
                <tr className="border-t border-border/50">
                  <td className="text-muted-foreground py-1.5 pe-3 whitespace-nowrap text-xs">موجودی نقد</td>
                  {years.map((y) => (
                    <td
                      key={y.year}
                      className="font-medium text-foreground py-1.5 ps-3 whitespace-nowrap text-xs"
                    >
                      {fmtBillions(y.cash)}
                    </td>
                  ))}
                  <td className="py-1.5 ps-3 text-muted-foreground whitespace-nowrap text-xs">
                    {neutralChange(cashChange)}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}

export { BalanceSheetGrowthCard, type IBalanceSheetGrowthCardProps }
