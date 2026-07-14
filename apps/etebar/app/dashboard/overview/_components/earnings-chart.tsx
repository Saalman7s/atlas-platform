'use client';

import dynamic from 'next/dynamic';
import { ApexOptions } from 'apexcharts';
import { Card, CardContent, CardHeader, CardTitle } from '@atlas/ui';

// apexcharts reads `window` at module-evaluation time, which crashes Next.js
// SSR for this client component — must load client-only.
const ApexChart = dynamic(() => import('react-apexcharts'), { ssr: false });
import { formatNumber } from '@/lib/utils/format';
import { getJalaliYear, getJalaliMonth } from '@atlas/persian-date';

interface IEarningsChartProps {
  monthsData: Array<{
    income: number
    expenses: number
  }>
}

const EarningsChart = ({ monthsData }: IEarningsChartProps) => {
  // Calculate net (income - expenses) for each month in millions
  const netData = monthsData.map(m => Math.round((m.income - m.expenses) / 1000000))
  const chartData = netData;

  const allMonths: string[] = [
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
  ];

  // Get current Jalali month and year
  const now = new Date();
  const currentJalaliMonth = getJalaliMonth(now); // 1-12
  const currentJalaliYear = getJalaliYear(now);

  // Generate last 12 months labels and years
  const categories: string[] = [];
  const monthYears: number[] = [];
  
  for (let i = 0; i < 12; i++) {
    // Start from 11 months ago: currentMonth - 11 + i
    // Example: if current is month 3 (خرداد), we want months 4,5,6,...,12,1,2,3
    let monthIndex = currentJalaliMonth - 11 + i;
    let year = currentJalaliYear;
    
    // Adjust for previous year
    if (monthIndex <= 0) {
      monthIndex += 12;
      year -= 1;
    }
    
    categories.push(allMonths[monthIndex - 1]); // monthIndex is 1-based, array is 0-based
    monthYears.push(year);
  }

  const options: ApexOptions = {
    series: [
      {
        name: 'سود/زیان خالص',
        data: chartData ?? [],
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
        formatter: undefined,
        offsetY: 0,
        style: {
          fontSize: '12px',
        },
      },
    },
    yaxis: {
      min: Math.min(...chartData, 0),
      max: Math.max(...chartData, 100),
      tickAmount: 5,
      axisTicks: {
        show: false,
      },
      labels: {
        style: {
          colors: 'var(--color-secondary-foreground)',
          fontSize: '12px',
        },
        formatter: (defaultValue) => {
          return `${defaultValue}م`;
        },
      },
    },
    tooltip: {
      enabled: true,
     custom({ series, seriesIndex, dataPointIndex, w }) {
       const number = parseInt(series[seriesIndex][dataPointIndex]) * 1000000;
        const monthName = categories[dataPointIndex];
        const year = monthYears[dataPointIndex];

        const formattedNumber = formatNumber(number);
        const isPositive = number >= 0;

        // Convert year to Persian digits
        const persianYear = year.toString().replace(/\d/g, d => '۰۱۲۳۴۵۶۷۸۹'[parseInt(d)]);

        return `
          <div class="flex flex-col gap-2 p-3.5">
            <div class="font-medium text-sm text-secondary-foreground">${monthName} ${persianYear}</div>
            <div class="flex items-center gap-1.5">
              <div class="font-semibold text-base text-mono">${formattedNumber} ریال</div>
              <span class="rounded-full border ${isPositive ? 'border-green-200 text-success-700 bg-green-100 dark:border-green-850 dark:bg-green-950/30' : 'border-red-200 text-destructive bg-red-100 dark:border-red-850 dark:bg-red-950/30'} font-medium text-[11px] leading-none px-1.25 py-1">${isPositive ? 'سود' : 'زیان'}</span>
            </div>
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
      strokeDashArray: 0,
      fillOpacity: 1,
      discrete: [],
      shape: 'circle',
      offsetX: 0,
      offsetY: 0,
      onClick: undefined,
      onDblClick: undefined,
      showNullDataPoints: true,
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
        <CardTitle>تراز مالی ماهانه تعاونی</CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col justify-end items-stretch grow px-3 py-1">
        <ApexChart
          id="profit_loss_chart"
          options={options}
          series={options.series}
          type="area"
          max-width="694"
          height="250"
        />
      </CardContent>
    </Card>
  )
}

export { EarningsChart, type IEarningsChartProps }
