'use client';

import Link from 'next/link';
import { useTranslation } from 'react-i18next';
import { EllipsisVertical, LayoutList, PlusCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { HexagonBadge } from '@/app/components/partials/common/hexagon-badge';
import type { Channel, ChannelPlatform } from '@/types';
import { PLATFORM_LOGO, getPlatformLabel } from './constants';

interface IConnectedPlatformsProps {
  channels?: Channel[];
}

const PLATFORM_BADGE_STYLE: Record<ChannelPlatform, { stroke: string; fill: string }> = {
  EITAA: { stroke: 'stroke-orange-200 dark:stroke-orange-950', fill: 'fill-orange-50 dark:fill-orange-950/30' },
  BALE: { stroke: 'stroke-blue-200 dark:stroke-blue-950', fill: 'fill-blue-50 dark:fill-blue-950/30' },
  RUBIKA: { stroke: 'stroke-violet-200 dark:stroke-violet-950', fill: 'fill-violet-50 dark:fill-violet-950/30' },
  SOROUSH: { stroke: 'stroke-green-200 dark:stroke-green-950', fill: 'fill-green-50 dark:fill-green-950/30' },
  IGAP: { stroke: 'stroke-cyan-200 dark:stroke-cyan-950', fill: 'fill-cyan-50 dark:fill-cyan-950/30' },
  GAP: { stroke: 'stroke-yellow-200 dark:stroke-yellow-950', fill: 'fill-yellow-50 dark:fill-yellow-950/30' },
  APARAT: { stroke: 'stroke-red-200 dark:stroke-red-950', fill: 'fill-red-50 dark:fill-red-950/30' },
  TELEGRAM: { stroke: 'stroke-sky-200 dark:stroke-sky-950', fill: 'fill-sky-50 dark:fill-sky-950/30' },
  WORDPRESS: { stroke: 'stroke-slate-200 dark:stroke-slate-950', fill: 'fill-slate-50 dark:fill-slate-950/30' },
};

function uniquePlatforms(channels: Channel[]): ChannelPlatform[] {
  const seen = new Set<ChannelPlatform>();
  const result: ChannelPlatform[] = [];
  for (const ch of channels) {
    if (!seen.has(ch.platform)) {
      seen.add(ch.platform);
      result.push(ch.platform);
    }
  }
  return result;
}

const ConnectedPlatforms = ({ channels = [] }: IConnectedPlatformsProps) => {
  const { t } = useTranslation();
  const platforms = uniquePlatforms(channels);
  const platformLabel = getPlatformLabel(t);

  return (
    <Card>
      <CardHeader>
        <CardTitle>{t('account.profile.connectedPlatforms.title')}</CardTitle>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" mode="icon">
              <EllipsisVertical />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent className="w-[175px]" side="bottom" align="end">
            <DropdownMenuItem asChild>
              <Link href="/channels">
                <LayoutList className="size-4" />
                <span>{t('account.profile.connectedPlatforms.manageChannels')}</span>
              </Link>
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem asChild>
              <Link href="/channels?connect=true">
                <PlusCircle className="size-4" />
                <span>{t('account.profile.connectedPlatforms.connectNew')}</span>
              </Link>
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </CardHeader>
      <CardContent className="pb-7.5">
        {platforms.length === 0 ? (
          <div className="text-sm text-secondary-foreground">
            {t('account.profile.connectedPlatforms.empty')}
          </div>
        ) : (
          <div className="flex items-center flex-wrap gap-3 lg:gap-4">
            {platforms.map((platform) => {
              const style = PLATFORM_BADGE_STYLE[platform];
              return (
                <HexagonBadge
                  key={platform}
                  stroke={style.stroke}
                  fill={style.fill}
                  size="size-[50px]"
                  badge={
                    <img
                      src={PLATFORM_LOGO[platform]}
                      className="size-5 object-contain"
                      alt={platformLabel[platform]}
                      onError={(e) => {
                        (e.currentTarget as HTMLImageElement).style.display = 'none';
                      }}
                    />
                  }
                />
              );
            })}
          </div>
        )}
      </CardContent>
    </Card>
  );
};

export { ConnectedPlatforms };
