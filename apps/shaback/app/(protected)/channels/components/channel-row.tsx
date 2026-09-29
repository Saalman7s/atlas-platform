import Link from 'next/link';
import { BadgeCheck } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import { ScrollArea, ScrollBar } from '@/components/ui/scroll-area';
import { toAbsoluteUrl } from '@/lib/helpers';
import type { Channel, PostDetailResponse } from '@/types';
import {
  channelIsConnected,
  getPlatformLabels,
  getStatusLabel,
  platformHeaderClass,
  platformLogos,
} from './channels-content-shared';
import { ChannelActions } from './channel-actions';
import { PostPreviewCard } from './post-preview-card';

interface ChannelRowProps {
  channel: Channel;
  recentPosts: PostDetailResponse[];
  actionLoadingId: string | null;
  onTest: (channelId: string) => void;
}

export function ChannelRow({
  channel,
  recentPosts,
  actionLoadingId,
  onTest,
}: ChannelRowProps) {
  const { t } = useTranslation();
  const platformValue = channel.platform;
  const platformLabel = getPlatformLabels(t)[platformValue] ?? platformValue;
  const logo = platformLogos[platformValue] ?? 'telegram.svg';
  const username = channel.channel_username || channel.channel_id;
  const badge = getStatusLabel(channel, t);
  const connected = channelIsConnected(channel);
  const detailsPath = `/channels/${channel.id}`;

  return (
    <Card key={channel.id} className="border-0 shadow-sm shadow-black/8 overflow-hidden">
      <CardContent className="flex min-h-[100px] gap-0 p-0">
        {/* ستون رنگی پلتفرم */}
        <div
          className={`flex w-2 shrink-0 bg-gradient-to-b ${platformHeaderClass[platformValue] ?? 'from-slate-500/90 to-zinc-700/90'}`}
        />

        {/* آواتار + نام — کلیک‌پذیر */}
        <Link href={detailsPath} className="flex items-center gap-3 px-4 py-4 shrink-0 group">
          <div className="relative">
            <Avatar className="size-12 border border-border">
              {channel.logo_url && (
                <AvatarImage src={channel.logo_url} alt={channel.channel_name} />
              )}
              <AvatarFallback className="rounded-full p-1 bg-white dark:bg-card">
                <img
                  src={toAbsoluteUrl(`/media/brand-logos/${logo}`)}
                  alt={platformLabel}
                  className="w-full h-full object-contain"
                />
              </AvatarFallback>
            </Avatar>
            <img
              src={toAbsoluteUrl(`/media/brand-logos/${logo}`)}
              alt={platformLabel}
              className="absolute -bottom-1 -end-1 size-5 rounded-full border border-background bg-white p-0.5 object-contain"
            />
          </div>
          <div className="space-y-1 min-w-[130px] max-w-[200px]">
            <div className="flex items-center gap-1.5 min-w-0">
              <span className="text-sm font-semibold text-mono group-hover:text-primary transition-colors truncate min-w-0">
                {channel.channel_name}
              </span>
              {connected && <BadgeCheck className="size-3.5 text-primary shrink-0" />}
            </div>
            <div className="text-xs text-muted-foreground">{username}</div>
            <Badge variant={badge.variant} appearance="light" className="text-[10px]">
              {badge.label}
            </Badge>
          </div>
        </Link>

        {/* آخرین پست‌ها */}
        <div className="flex-1 min-w-0 border-s border-border/50 px-4 py-4">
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
            <div className="flex h-full items-center">
              <div className="rounded-md border border-dashed border-border p-3 text-xs text-muted-foreground">
                {t('channels.channelCard.noRecentPosts')}
              </div>
            </div>
          )}
        </div>

        {/* دکمه‌های عملیات */}
        <div className="flex items-center px-4 py-4 shrink-0">
          <ChannelActions
            channel={channel}
            detailsPath={detailsPath}
            actionLoadingId={actionLoadingId}
            onTest={onTest}
          />
        </div>
      </CardContent>
    </Card>
  );
}
