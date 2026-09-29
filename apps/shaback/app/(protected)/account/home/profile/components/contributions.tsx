'use client';

import Link from 'next/link';
import { ApexOptions } from 'apexcharts';
import dynamic from 'next/dynamic';
import { useTranslation } from 'react-i18next';
import { EllipsisVertical, LayoutList } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import type { ChannelPlatform } from '@/types';
import { PLATFORM_COLOR, getPlatformLabel } from './constants';

const ApexChart = dynamic(() => import('react-apexcharts'), { ssr: false });

interface IContributionsProps {
  platformCounts: Array<{ platform: ChannelPlatform; count: number }>;
}

const Contributions = ({ platformCounts }: IContributionsProps) => {
  const { t } = useTranslation();
  const platformLabel = getPlatformLabel(t);
  const hasData = platformCounts.length > 0;
  const colors = hasData
    ? platformCounts.map((p) => PLATFORM_COLOR[p.platform])
    : ['var(--color-muted-foreground)'];

  const options: ApexOptions = {
    series: hasData ? platformCounts.map((p) => p.count) : [1],
    labels: hasData
      ? platformCounts.map((p) => platformLabel[p.platform])
      : [t('account.profile.contributions.noData')],
    colors,
    fill: { colors },
    chart: { type: 'donut', fontFamily: 'inherit' },
    stroke: { show: true, width: 2 },
    dataLabels: { enabled: false },
    plotOptions: { pie: { expandOnClick: false } },
    legend: {
      offsetY: -10,
      offsetX: -10,
      fontSize: '12px',
      fontWeight: '500',
      itemMargin: { vertical: 1 },
      labels: {
        colors: 'var(--color-secondary-foreground)',
        useSeriesColors: false,
      },
    },
    responsive: [
      {
        breakpoint: 480,
        options: { chart: { width: 200 }, legend: { position: 'bottom' } },
      },
    ],
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>{t('account.profile.contributions.title')}</CardTitle>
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
                <span>{t('account.profile.contributions.allPosts')}</span>
              </Link>
            </DropdownMenuItem>
            <DropdownMenuItem asChild>
              <Link href="/channels">
                <LayoutList className="size-4" />
                <span>{t('account.profile.contributions.manageChannels')}</span>
              </Link>
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </CardHeader>
      <CardContent className="flex justify-center items-center px-3 py-1">
        <ApexChart
          id="profile_platform_chart"
          options={options}
          series={options.series}
          type="donut"
          width="100%"
          height="178.7"
        />
      </CardContent>
    </Card>
  );
};

export { Contributions };
