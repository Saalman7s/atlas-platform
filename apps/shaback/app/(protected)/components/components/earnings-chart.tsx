'use client';

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { ApexOptions } from 'apexcharts';
import dynamic from 'next/dynamic';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';

const ApexChart = dynamic(() => import('react-apexcharts'), { ssr: false });

interface IEarningsChartProps {
  monthData?: { labels: string[]; counts: number[] };
  scheduledMonthData?: { labels: string[]; counts: number[] };
}

const EarningsChart = ({ monthData, scheduledMonthData }: IEarningsChartProps) => {
  const { t } = useTranslation();
  const [period, setPeriod] = useState('12');
  const [scheduledOnly, setScheduledOnly] = useState(false);

  const activeData = scheduledOnly ? scheduledMonthData : monthData;

  // Slice to requested period from the end of the 12-month array
  const n = parseInt(period, 10);
  const labels = activeData ? activeData.labels.slice(-n) : Array(n).fill('');
  const counts = activeData ? activeData.counts.slice(-n) : Array(n).fill(0);

  const options: ApexOptions = {
    series: [{ name: t('dashboard.chart.posts'), data: counts }],
    chart: {
      height: 250,
      type: 'area',
      toolbar: { show: false },
      fontFamily: 'inherit',
    },
    dataLabels: { enabled: false },
    legend: { show: false },
    stroke: { curve: 'smooth', show: true, width: 3, colors: ['var(--color-primary)'] },
    xaxis: {
      categories: labels,
      axisBorder: { show: false },
      axisTicks: { show: false },
      labels: {
        style: { colors: 'var(--color-secondary-foreground)', fontSize: '12px' },
      },
      crosshairs: {
        position: 'front',
        stroke: { color: 'var(--color-primary)', width: 1, dashArray: 3 },
      },
      tooltip: { enabled: false },
    },
    yaxis: {
      min: 0,
      tickAmount: 5,
      axisTicks: { show: false },
      labels: {
        style: { colors: 'var(--color-secondary-foreground)', fontSize: '12px' },
        formatter: (val: number) => Math.round(val).toString(),
      },
    },
    tooltip: {
      enabled: true,
      custom({ series, seriesIndex, dataPointIndex, w }: any) {
        const count = parseInt(series[seriesIndex][dataPointIndex]);
        const label = w.globals.categoryLabels[dataPointIndex];
        return `
          <div class="flex flex-col gap-2 p-3.5">
            <div class="font-medium text-sm text-secondary-foreground">${label}</div>
            <div class="flex items-center gap-1.5">
              <div class="font-semibold text-base text-mono">${count} ${t('dashboard.chart.posts')}</div>
            </div>
          </div>`;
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
      showNullDataPoints: true,
      hover: { size: 8, sizeOffset: 0 },
    },
    fill: { gradient: { opacityFrom: 0.25, opacityTo: 0 } },
    grid: {
      borderColor: 'var(--color-border)',
      strokeDashArray: 5,
      yaxis: { lines: { show: true } },
      xaxis: { lines: { show: false } },
    },
  };

  return (
    <Card className="h-full">
      <CardHeader>
        <CardTitle>{t('dashboard.chart.title')}</CardTitle>
        <div className="flex gap-5">
          <div className="flex items-center gap-2">
            <Label htmlFor="scheduled-only" className="text-sm">
              {t('dashboard.chart.scheduled_only')}
            </Label>
            <Switch
              id="scheduled-only"
              size="sm"
              checked={scheduledOnly}
              onCheckedChange={setScheduledOnly}
            />
          </div>
          <Select value={period} onValueChange={setPeriod}>
            <SelectTrigger className="w-28">
              <SelectValue />
            </SelectTrigger>
            <SelectContent className="w-28">
              <SelectItem value="1">{t('dashboard.chart.period.1_month')}</SelectItem>
              <SelectItem value="3">{t('dashboard.chart.period.3_months')}</SelectItem>
              <SelectItem value="6">{t('dashboard.chart.period.6_months')}</SelectItem>
              <SelectItem value="12">{t('dashboard.chart.period.12_months')}</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </CardHeader>
      <CardContent className="flex flex-col justify-end items-stretch grow px-3 py-1">
        <ApexChart
          id="posts_chart"
          options={options}
          series={options.series}
          type="area"
          height="250"
        />
      </CardContent>
    </Card>
  );
};

export { EarningsChart };
