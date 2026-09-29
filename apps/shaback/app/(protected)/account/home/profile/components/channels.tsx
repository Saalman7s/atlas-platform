'use client';

import Link from 'next/link';
import { useTranslation } from 'react-i18next';
import { EllipsisVertical, LayoutList, PlusCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import type { Channel } from '@/types';
import { PLATFORM_LOGO, getPlatformLabel, getStatusLabel } from './constants';

interface IChannelsProps {
  channels?: Channel[];
}

function ChannelAvatar({ channel, platformLabel }: { channel: Channel; platformLabel: Record<string, string> }) {
  const logoSrc = channel.logo_url || PLATFORM_LOGO[channel.platform];
  return (
    <div className="relative size-9 shrink-0">
      <img
        src={logoSrc}
        className="size-9 rounded-full object-cover border border-border"
        alt={channel.channel_name}
        onError={(e) => {
          const img = e.currentTarget as HTMLImageElement;
          // fallback to platform logo if channel logo fails
          if (channel.logo_url && img.src !== PLATFORM_LOGO[channel.platform]) {
            img.src = PLATFORM_LOGO[channel.platform];
          } else {
            img.style.display = 'none';
          }
        }}
      />
      {/* platform badge in corner */}
      {channel.logo_url && (
        <img
          src={PLATFORM_LOGO[channel.platform]}
          className="absolute -bottom-0.5 -end-0.5 size-4 rounded-full object-contain border border-background bg-background"
          alt={platformLabel[channel.platform]}
          onError={(e) => { (e.currentTarget as HTMLImageElement).style.display = 'none'; }}
        />
      )}
    </div>
  );
}

const Channels = ({ channels = [] }: IChannelsProps) => {
  const { t } = useTranslation();
  const platformLabel = getPlatformLabel(t);
  const statusLabel = getStatusLabel(t);

  return (
    <Card>
      <CardHeader>
        <CardTitle>{t('account.profile.channels.title')}</CardTitle>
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
                <span>{t('account.profile.channels.manage')}</span>
              </Link>
            </DropdownMenuItem>
            <DropdownMenuItem asChild>
              <Link href="/channels?connect=true">
                <PlusCircle className="size-4" />
                <span>{t('account.profile.channels.add')}</span>
              </Link>
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </CardHeader>
      <CardContent>
        {channels.length === 0 ? (
          <div className="text-sm text-secondary-foreground">
            {t('account.profile.channels.empty')}
          </div>
        ) : (
          <div className="grid gap-y-5">
            {channels.map((ch) => (
              <div key={ch.id} className="flex align-start gap-3.5">
                <ChannelAvatar channel={ch} platformLabel={platformLabel} />
                <div className="flex flex-col gap-1">
                  <span className="text-sm font-medium text-primary leading-none">{ch.channel_name}</span>
                  <span className="text-sm font-medium text-mono">{platformLabel[ch.platform]}</span>
                  <span className="text-xs text-secondary-foreground leading-none">
                    {statusLabel[ch.status] ?? ch.status}
                    {ch.channel_username ? ` · @${ch.channel_username}` : ''}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </CardContent>
      <CardFooter className="justify-center">
        <Button mode="link" underlined="dashed" asChild>
          <Link href="/channels">{t('account.profile.channels.viewAll')}</Link>
        </Button>
      </CardFooter>
    </Card>
  );
};

export { Channels };
