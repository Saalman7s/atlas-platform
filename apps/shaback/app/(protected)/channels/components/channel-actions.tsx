import Link from 'next/link';
import { Info, Wifi } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/button';
import type { Channel } from '@/types';

interface ChannelActionsProps {
  channel: Channel;
  detailsPath?: string;
  actionLoadingId: string | null;
  onTest: (channelId: string) => void;
}

export function ChannelActions({
  channel,
  detailsPath,
  actionLoadingId,
  onTest,
}: ChannelActionsProps) {
  const { t } = useTranslation();
  const path = detailsPath ?? `/channels/${channel.id}`;
  return (
    <div className="flex flex-wrap items-center gap-2">
      <Button asChild variant="outline" size="sm">
        <Link href={path}>
          <Info className="size-3.5" />
          {t('channels.channelActions.details')}
        </Link>
      </Button>
      <Button
        variant="outline"
        size="sm"
        onClick={() => onTest(channel.id)}
        disabled={actionLoadingId === channel.id}
      >
        <Wifi className="size-3.5" />
        {t('channels.channelActions.testConnection')}
      </Button>
    </div>
  );
}
