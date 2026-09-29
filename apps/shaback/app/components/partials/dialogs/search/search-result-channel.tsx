'use client';

import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { Badge } from '@/components/ui/badge';
import { toAbsoluteUrl } from '@/lib/helpers';
import {
  getPlatformLabel,
  getStatusLabel,
  PLATFORM_LOGO,
} from '@/app/(protected)/account/home/profile/components/constants';
import type { ChannelPlatform } from '@/types';
import type { SearchChannelResult } from '@/hooks/use-global-search';

const statusVariants: Record<string, 'success' | 'destructive' | 'secondary'> = {
  active: 'success',
  disconnected: 'secondary',
  error: 'destructive',
};

export function SearchResultChannel({
  item,
  onSelect,
}: {
  item: SearchChannelResult;
  onSelect: (id: string) => void;
}) {
  const { t } = useTranslation();
  const platformLabel = useMemo(() => getPlatformLabel(t), [t]);
  const statusLabel = useMemo(() => getStatusLabel(t), [t]);
  const platform = item.platform as ChannelPlatform;

  return (
    <button
      type="button"
      onClick={() => onSelect(item.id)}
      className="flex items-center gap-2.5 w-full text-start rounded-lg px-3 py-2.5 hover:bg-accent transition-colors"
    >
      <img
        src={toAbsoluteUrl(PLATFORM_LOGO[platform] ?? '/media/brand-logos/telegram.svg')}
        alt={platformLabel[platform] ?? item.platform}
        className="size-8 rounded-full shrink-0 object-contain"
      />
      <div className="flex flex-col min-w-0 grow">
        <span className="text-sm font-semibold text-mono truncate">{item.name}</span>
        <span className="text-xs text-muted-foreground truncate">{item.channel_id}</span>
      </div>
      <Badge
        size="sm"
        variant={statusVariants[item.status] ?? 'secondary'}
        appearance="light"
      >
        {statusLabel[item.status] ?? item.status}
      </Badge>
    </button>
  );
}
