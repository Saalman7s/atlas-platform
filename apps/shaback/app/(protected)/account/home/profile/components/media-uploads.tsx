'use client';

import Link from 'next/link';
import { ApexOptions } from 'apexcharts';
import dynamic from 'next/dynamic';
import { useTranslation } from 'react-i18next';
import { EllipsisVertical, LayoutList, PlusCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardHeader, CardTitle } from '@/components/ui/card';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';

const ApexChart = dynamic(() => import('react-apexcharts'), { ssr: false });

interface IMediaUploadsProps {
  monthLabels: string[];
  monthCounts: number[];
}

const MediaUploads = ({ monthLabels, monthCounts }: IMediaUploadsProps) => {
  const { t } = useTranslation();

  const options: ApexOptions = {
    series: [
      { name: t('account.profile.mediaUploads.seriesName'), data: monthCounts },
    ],
    chart: {
      height: 250,
      type: 'area',
      toolbar: { show: false },
      fontFamily: 'inherit',
    },
    dataLabels: { enabled: false },
    legend: { show: false },
    stroke: {
      curve: 'smooth',
      show: true,
      width: 3,
      colors: ['var(--color-primary)'],
    },
    xaxis: {
      categories: monthLabels,
      axisBorder: { show: false },
      axisTicks: { show: false },
      labels: {
        style: { colors: 'var(--color-secondary-foreground)', fontSize: '11px' },
      },
      crosshairs: {
        position: 'front',
        stroke: { color: 'var(--color-primary)', width: 1, dashArray: 3 },
      },
      tooltip: { enabled: false },
    },
    yaxis: {
      min: 0,
      tickAmount: 4,
      axisTicks: { show: false },
      labels: {
        style: { colors: 'var(--color-secondary-foreground)', fontSize: '12px' },
        formatter: (val: number) => Math.round(val).toString(),
      },
    },
    tooltip: {
      enabled: true,
      custom: ({ series, seriesIndex, dataPointIndex, w }: any) => {
        const count = series[seriesIndex][dataPointIndex];
        const label = w.globals.categoryLabels[dataPointIndex];
        return `
          <div class="flex flex-col gap-2 p-3.5">
            <div class="font-medium text-sm text-secondary-foreground">${label}</div>
            <div class="font-semibold text-base text-mono">${t(
              'account.profile.mediaUploads.tooltipCount',
              { count },
            )}</div>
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
    <Card>
      <CardHeader>
        <CardTitle>{t('account.profile.mediaUploads.title')}</CardTitle>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" mode="icon">
              <EllipsisVertical />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent className="w-[175px]" side="bottom" align="end">
            <DropdownMenuItem asChild>
              <Link href="/posts">
                <LayoutList className="size-4" />
                <span>{t('account.profile.mediaUploads.allPosts')}</span>
              </Link>
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem asChild>
              <Link href="/posts/create">
                <PlusCircle className="size-4" />
                <span>{t('account.profile.mediaUploads.newPost')}</span>
              </Link>
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </CardHeader>
      <div className="px-3 py-1">
        <ApexChart
          id="profile_posts_chart"
          options={options}
          series={options.series}
          type="area"
          height="250"
        />
      </div>
    </Card>
  );
};

export { MediaUploads };
