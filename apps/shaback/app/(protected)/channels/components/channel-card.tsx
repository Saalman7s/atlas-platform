import Link from 'next/link';
import { BadgeCheck, CalendarClock, Wifi, WifiOff, XCircle } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { ScrollArea, ScrollBar } from '@/components/ui/scroll-area';
import { toAbsoluteUrl } from '@/lib/helpers';
import type { Channel, PostDetailResponse } from '@/types';
import {
  channelIsConnected,
  formatDate,
  getPlatformLabels,
  getStatusLabel,
  platformHeaderClass,
  platformLogos,
} from './channels-content-shared';
import { ChannelActions } from './channel-actions';
import { PostPreviewCard } from './post-preview-card';

interface ChannelCardProps {
  channel: Channel;
  recentPosts: PostDetailResponse[];
  actionLoadingId: string | null;
  onTest: (channelId: string) => void;
}

export function ChannelCard({
  channel,
  recentPosts,
  actionLoadingId,
  onTest,
}: ChannelCardProps) {
  const { t } = useTranslation();
  const platformValue = channel.platform;
  const platformLabel = getPlatformLabels(t)[platformValue] ?? platformValue;
  const logo = platformLogos[platformValue] ?? 'telegram.svg';
  const username = channel.channel_username || channel.channel_id;
  const badge = getStatusLabel(channel, t);
  const connected = channelIsConnected(channel);
  const detailsPath = `/channels/${channel.id}`;

  return (
    <Card key={channel.id} className="overflow-hidden rounded-xl">
      <CardHeader
        className={`h-24 bg-gradient-to-l p-0 ${platformHeaderClass[platformValue] ?? 'from-slate-500/90 to-zinc-700/90'}`}
      >
        <div className="flex h-full w-full items-center justify-end p-4">
          <img
            src={toAbsoluteUrl(`/media/brand-logos/${logo}`)}
            alt={platformLabel}
            className="size-7 rounded-md bg-white/90 p-1"
          />
        </div>
      </CardHeader>

      <CardContent className="space-y-4 p-5">
        <Link href={detailsPath} className="-mt-11 flex items-end gap-3 group">
          <Avatar className="size-20">
            {channel.logo_url && (
              <AvatarImage src={channel.logo_url} alt={channel.channel_name} />
            )}
            <AvatarFallback className="rounded-full p-2 bg-white dark:bg-card">
              <img
                src={toAbsoluteUrl(`/media/brand-logos/${logo}`)}
                alt={platformLabel}
                className="w-full h-full object-contain"
              />
            </AvatarFallback>
          </Avatar>

          <div className="flex grow flex-col gap-1 pb-1 min-w-0">
            <div className="flex items-center gap-1.5 min-w-0">
              <h3 className="text-base font-semibold text-mono group-hover:text-primary transition-colors truncate min-w-0">
                {channel.channel_name}
              </h3>
              {connected && <BadgeCheck className="size-4 text-primary shrink-0" />}
            </div>
            <div className="text-xs text-muted-foreground">
              {t('channels.channelCard.platformAndId', { platform: platformLabel, id: username })}
            </div>
          </div>
        </Link>

        <div className="grid grid-cols-3 gap-2 text-center">
          <div className="rounded-md border border-border/60 p-2">
            <div className="text-xs text-muted-foreground">{t('channels.channelCard.status')}</div>
            <div className="mt-1 flex items-center justify-center gap-1 text-xs font-medium">
              {connected ? (
                <Wifi className="size-3.5 text-green-600" />
              ) : channel.status === 'ERROR' ? (
                <XCircle className="size-3.5 text-destructive" />
              ) : (
                <WifiOff className="size-3.5 text-muted-foreground" />
              )}
              <Badge variant={badge.variant} appearance="light" className="text-[10px]">
                {badge.label}
              </Badge>
            </div>
          </div>
          <div className="rounded-md border border-border/60 p-2">
            <div className="text-xs text-muted-foreground">{t('channels.channelCard.connectedAt')}</div>
            <div className="mt-1 text-xs font-medium">
              {formatDate(channel.connected_at)}
            </div>
          </div>
          <div className="rounded-md border border-border/60 p-2">
            <div className="text-xs text-muted-foreground">{t('channels.channelCard.lastSync')}</div>
            <div className="mt-1 text-xs font-medium">
              {formatDate(channel.last_sync_at)}
            </div>
          </div>
        </div>

        <ChannelActions
          channel={channel}
          detailsPath={detailsPath}
          actionLoadingId={actionLoadingId}
          onTest={onTest}
        />

        <div className="space-y-2">
          <div className="flex items-center gap-1.5 text-sm font-medium text-mono">
            <CalendarClock className="size-4 text-muted-foreground" />
            {t('channels.channelCard.recentPostsTitle')}
          </div>
          {recentPosts.length > 0 ? (
            <ScrollArea>
              <div className="flex items-stretch">
                {recentPosts.map((post) => (
                  <PostPreviewCard key={post.id} post={post} />
                ))}
              </div>
              <ScrollBar orientation="horizontal" />
            </ScrollArea>
          ) : (
            <div className="rounded-md border border-dashed border-border p-3 text-xs text-muted-foreground">
              {t('channels.channelCard.noRecentPosts')}
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
