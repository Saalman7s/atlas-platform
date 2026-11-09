'use client';

// Source: apps/etebar/app/dashboard/overview/_components/earnings-chart.tsx
// (itself: vendor/metronic/metronic-tailwind-react-demos/.../demo1/light-sidebar/components/earnings-chart.tsx)
//
// تفاوت‌ها با مرجع، همه عمدی:
//  ۱. **۶ months, not ۱۲, and the labels come from the stored `monthKey`s themselves** — not from
//     counting Jalali months backwards from `new Date()` a second time on the client. The
//     reference derives its categories client-side with `getJalaliMonth`/`getJalaliYear` while the
//     server derives the values separately; if the page is rendered within milliseconds of
//     midnight on ۱ فروردین the two disagree and every value sits under the wrong month. Here the
//     server sends `monthKey` with each point and the label is read off it, so value and label
//     cannot drift.
//  ۲. One series (`جمع ریالی بارنامه‌ها`) instead of income-minus-expenses — this app has one
//     money column, `Waybill.amount` in rials (ت۸).
//  ۳. `formatNumber` from `@/lib/utils/format` does not exist here ⇒ `formatCount`
//     (`./format-count`).
//  ۴. `apexcharts`/`react-apexcharts` are root dependencies (`package.json:104,140`) resolved up
//     the tree, exactly as `etebar` does it — nothing added to `apps/barname/package.json`.
import dynamic from 'next/dynamic';
import { ApexOptions } from 'apexcharts';
import { Card, CardContent, CardHeader, CardTitle } from '@atlas/ui';
import { formatCount } from './format-count';
import { monthKeyShortLabel, toPersianDigits } from '../_lib/jalali-window';

// apexcharts reads `window` at module-evaluation time, which crashes Next.js SSR for this client
// component — must load client-only.
const ApexChart = dynamic(() => import('react-apexcharts'), { ssr: false });

export interface EarningsChartPoint {
  /** Jalali `YYYY-MM`, straight off `Waybill.monthKey`. */
  monthKey: string
  amountRials: number
  count: number
}

interface IEarningsChartProps {
  title?: string
  months: EarningsChartPoint[]
}

const MILLION = 1_000_000;

const EarningsChart = ({ title = 'جمع ریالی بارنامه‌ها — ۶ ماه گذشته', months }: IEarningsChartProps) => {
  // Millions of rials on the axis; the tooltip prints the exact rial figure back, so no precision
  // is actually lost to the reader.
  const chartData = months.map((m) => Math.round(m.amountRials / MILLION));
  const categories = months.map((m) => monthKeyShortLabel(m.monthKey));

  const options: ApexOptions = {
    series: [
      {
        name: 'جمع ریالی',
        data: chartData,
      },
    ],
    chart: {
      height: 250,
      type: 'area',
      toolbar: {
        show: false,
      },
    },
    dataLabels: {
      enabled: false,
    },
    legend: {
      show: false,
    },
    stroke: {
      curve: 'smooth',
      show: true,
      width: 3,
      colors: ['var(--color-primary)'],
    },
    xaxis: {
      categories: categories,
      axisBorder: {
        show: false,
      },
      axisTicks: {
        show: false,
      },
      labels: {
        style: {
          colors: 'var(--color-secondary-foreground)',
          fontSize: '12px',
        },
      },
      crosshairs: {
        position: 'front',
        stroke: {
          color: 'var(--color-primary)',
          width: 1,
          dashArray: 3,
        },
      },
      tooltip: {
        enabled: false,
      },
    },
    yaxis: {
      min: 0,
      max: Math.max(...chartData, 10),
      tickAmount: 5,
      axisTicks: {
        show: false,
      },
      labels: {
        style: {
          colors: 'var(--color-secondary-foreground)',
          fontSize: '12px',
        },
        formatter: (defaultValue) => `${toPersianDigits(Math.round(Number(defaultValue)))}م`,
      },
    },
    tooltip: {
      enabled: true,
      custom({ dataPointIndex }) {
        const point = months[dataPointIndex];
        if (!point) return '';
        const [year] = point.monthKey.split('-');
        return `
          <div class="flex flex-col gap-2 p-3.5">
            <div class="font-medium text-sm text-secondary-foreground">${monthKeyShortLabel(point.monthKey)} ${toPersianDigits(year)}</div>
            <div class="font-semibold text-base text-mono">${formatCount(point.amountRials)} ریال</div>
            <div class="text-xs text-secondary-foreground">${formatCount(point.count)} بارنامه</div>
          </div>
          `;
      },
    },
    markers: {
      size: 0,
      colors: 'var(--color-white)',
      strokeColors: 'var(--color-primary)',
      strokeWidth: 4,
      strokeOpacity: 1,
      fillOpacity: 1,
      shape: 'circle',
      hover: {
        size: 8,
        sizeOffset: 0,
      },
    },
    fill: {
      gradient: {
        opacityFrom: 0.25,
        opacityTo: 0,
      },
    },
    grid: {
      borderColor: 'var(--color-border)',
      strokeDashArray: 5,
      yaxis: {
        lines: {
          show: true,
        },
      },
      xaxis: {
        lines: {
          show: false,
        },
      },
    },
  };

  return (
    <Card className="h-full">
      <CardHeader>
        <CardTitle>{title}</CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col justify-end items-stretch grow px-3 py-1">
        <ApexChart
          id="waybill_amount_chart"
          options={options}
          series={options.series}
          type="area"
          height="250"
        />
      </CardContent>
    </Card>
  )
}

export { EarningsChart, type IEarningsChartProps }
