'use client';

import { Badge, BadgeDot } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { DropdownMenu4 } from '@/app/components/partials/dropdown-menu/dropdown-menu-4';
import {
  RemixiconComponentType,
  RiCalendarScheduleLine,
  RiCheckboxCircleLine,
  RiDraftLine,
  RiSendPlaneLine,
} from '@remixicon/react';
import { ArrowDown, ArrowUp, EllipsisVertical, type LucideIcon } from 'lucide-react';
import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import type { ChannelPlatform } from '@/types';
import {
  getPlatformLabel,
  PLATFORM_COLOR,
} from '@/app/(protected)/account/home/profile/components/constants';

interface IHighlightsRow {
  icon: LucideIcon | RemixiconComponentType;
  text: string;
  total: number;
  stats: number;
  increase: boolean;
}

interface IHighlightsProps {
  limit?: number;
  postStats?: {
    published: number;
    scheduled: number;
    draft: number;
    sentToday: number;
    total: number;
  };
  channelCounts?: Record<string, number>;
}

const Highlights = ({ limit, postStats, channelCounts }: IHighlightsProps) => {
  const { t } = useTranslation();
  const platformLabel = useMemo(() => getPlatformLabel(t), [t]);

  const rows: IHighlightsRow[] = [
    {
      icon: RiCheckboxCircleLine,
      text: t('dashboard.highlights.published'),
      total: postStats?.published ?? 0,
      stats: 0,
      increase: true,
    },
    {
      icon: RiCalendarScheduleLine,
      text: t('dashboard.highlights.scheduled'),
      total: postStats?.scheduled ?? 0,
      stats: 0,
      increase: true,
    },
    {
      icon: RiDraftLine,
      text: t('dashboard.highlights.draft'),
      total: postStats?.draft ?? 0,
      stats: 0,
      increase: false,
    },
    {
      icon: RiSendPlaneLine,
      text: t('dashboard.highlights.sent_today'),
      total: postStats?.sentToday ?? 0,
      stats: 0,
      increase: true,
    },
  ];

  const channelTotal = Object.values(channelCounts ?? {}).reduce((a, b) => a + b, 0);
  const platformShares = Object.entries(channelCounts ?? {})
    .filter(([, count]) => count > 0)
    .map(([platform, count]) => ({
      platform: platform as ChannelPlatform,
      count,
      percent: channelTotal > 0 ? (count / channelTotal) * 100 : 0,
    }))
    .sort((a, b) => b.count - a.count);

  const total = postStats?.total ?? 0;

  const renderRow = (row: IHighlightsRow, index: number) => (
    <div key={index} className="flex items-center justify-between flex-wrap gap-2">
      <div className="flex items-center gap-1.5">
        <row.icon className="size-4.5 text-muted-foreground" />
        <span className="text-sm font-normal text-mono">{row.text}</span>
      </div>
      <div className="flex items-center text-sm font-medium text-foreground gap-6">
        <span className="lg:text-right">{row.total}</span>
        {row.stats > 0 && (
          <span className="flex items-center justify-end gap-1">
            {row.increase ? (
              <ArrowUp className="text-green-500 size-4" />
            ) : (
              <ArrowDown className="text-destructive size-4" />
            )}
            {row.stats}%
          </span>
        )}
      </div>
    </div>
  );

  const renderItem = (item: (typeof platformShares)[number]) => (
    <div key={item.platform} className="flex items-center gap-1.5">
      <BadgeDot style={{ backgroundColor: PLATFORM_COLOR[item.platform] }} />
      <span className="text-sm font-normal text-foreground">
        {platformLabel[item.platform] ?? item.platform}
      </span>
    </div>
  );

  return (
    <Card className="h-full">
      <CardHeader>
        <CardTitle>{t('dashboard.highlights.title')}</CardTitle>
        <DropdownMenu4
          trigger={
            <Button variant="ghost" mode="icon">
              <EllipsisVertical />
            </Button>
          }
        />
      </CardHeader>
      <CardContent className="flex flex-col gap-4 p-5 lg:p-7.5 lg:pt-4">
        <div className="flex flex-col gap-1">
          <span className="text-sm font-normal text-secondary-foreground">
            {t('dashboard.highlights.total_posts')}
          </span>
          <div className="flex items-center gap-2.5">
            <span className="text-3xl font-semibold text-mono">{total}</span>
          </div>
        </div>
        {platformShares.length > 0 && (
          <>
            <span className="text-xs text-secondary-foreground -mb-2">
              {t('dashboard.highlights.channel_distribution')}
            </span>
            <div className="flex items-center gap-1 mb-1.5">
              {platformShares.map((item) => (
                <div
                  key={item.platform}
                  className="h-2 rounded-xs"
                  style={{
                    width: `${item.percent}%`,
                    backgroundColor: PLATFORM_COLOR[item.platform],
                  }}
                />
              ))}
            </div>
            <div className="flex items-center flex-wrap gap-4 mb-1">
              {platformShares.map(renderItem)}
            </div>
          </>
        )}
        <div className="border-b border-input"></div>
        <div className="grid gap-3">{rows.slice(0, limit).map(renderRow)}</div>
      </CardContent>
    </Card>
  );
};

export { Highlights };
