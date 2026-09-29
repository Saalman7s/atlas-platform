'use client';

import { useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { toAbsoluteUrl } from '@/lib/helpers';
import type { WorkspaceStatsSummary } from '@/types';
import { useTranslation } from 'react-i18next';
import {
  getPlatformLabel,
  PLATFORM_LOGO,
} from '@/app/(protected)/account/home/profile/components/constants';

interface IChannelViewsSummaryProps {
  stats?: WorkspaceStatsSummary | null;
}

const ChannelViewsSummary = ({ stats }: IChannelViewsSummaryProps) => {
  const { t } = useTranslation();
  const platformLabel = useMemo(() => getPlatformLabel(t), [t]);
  const channels = stats?.channels ?? [];

  return (
    <Card className="h-full">
      <CardHeader>
        <CardTitle>{t('dashboard.views_summary.title')}</CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col gap-4 p-5 lg:p-7.5 lg:pt-4">
        <div className="flex flex-col gap-1">
          <span className="text-sm font-normal text-secondary-foreground">
            {t('dashboard.views_summary.total_views')}
          </span>
          <span className="text-3xl font-semibold text-mono">
            {(stats?.total_views ?? 0).toLocaleString('fa-IR')}
          </span>
        </div>

        {channels.length === 0 ? (
          <p className="text-sm text-muted-foreground py-4 text-center">
            {t('dashboard.views_summary.empty')}
          </p>
        ) : (
          <div className="flex flex-col gap-3">
            {channels.map((ch) => (
              <div key={ch.channel_id} className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <img
                    src={toAbsoluteUrl(PLATFORM_LOGO[ch.platform] ?? '/media/brand-logos/eitaa.svg')}
                    alt={platformLabel[ch.platform] ?? ch.platform}
                    className="size-6 shrink-0"
                  />
                  <span className="text-sm font-medium text-foreground truncate">
                    {ch.channel_name || platformLabel[ch.platform]}
                  </span>
                </div>
                <div className="flex items-center gap-4 shrink-0 text-sm">
                  <span className="text-muted-foreground">
                    {ch.post_count.toLocaleString('fa-IR')} {t('dashboard.views_summary.posts')}
                  </span>
                  <span className="font-medium text-foreground">
                    {ch.total_views.toLocaleString('fa-IR')} {t('dashboard.views_summary.views')}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
};

export { ChannelViewsSummary };
