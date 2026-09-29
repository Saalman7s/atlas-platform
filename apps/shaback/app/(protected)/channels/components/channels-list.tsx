import { useTranslation } from 'react-i18next';
import { Card, CardContent } from '@/components/ui/card';
import type { Channel, PostDetailResponse } from '@/types';
import { ChannelsEmptyState } from './empty-state';
import { ChannelCard } from './channel-card';
import { ChannelRow } from './channel-row';
import type { ChannelsViewMode } from './channels-toolbar';

interface ChannelsListProps {
  activeWorkspaceId: string | null;
  isLoading: boolean;
  error: string | null;
  channels: Channel[];
  visibleChannels: Channel[];
  paginatedChannels: Channel[];
  viewMode: ChannelsViewMode;
  connectPath: string;
  recentPostsByChannel: Record<string, PostDetailResponse[]>;
  actionLoadingId: string | null;
  onTest: (channelId: string) => void;
}

export function ChannelsList({
  activeWorkspaceId,
  isLoading,
  error,
  channels,
  visibleChannels,
  paginatedChannels,
  viewMode,
  connectPath,
  recentPostsByChannel,
  actionLoadingId,
  onTest,
}: ChannelsListProps) {
  const { t } = useTranslation();
  if (!activeWorkspaceId) {
    return (
      <Card>
        <CardContent className="py-8 text-center text-sm text-secondary-foreground">
          {t('channels.list.noActiveWorkspace')}
        </CardContent>
      </Card>
    );
  }

  if (isLoading) {
    return (
      <Card>
        <CardContent className="py-8 text-center text-sm text-secondary-foreground">
          {t('channels.list.loading')}
        </CardContent>
      </Card>
    );
  }

  if (error && channels.length === 0) {
    return (
      <Card>
        <CardContent className="py-8 text-center text-sm text-destructive">
          {error}
        </CardContent>
      </Card>
    );
  }

  // Empty state when no channels exist at all
  if (channels.length === 0 && !isLoading && !error) {
    return <ChannelsEmptyState connectPath={connectPath} />;
  }

  // No results after filtering
  if (visibleChannels.length === 0) {
    return (
      <Card>
        <CardContent className="lg:py-9">
          <div className="text-center">
            <div className="text-lg font-medium text-mono mb-2">{t('channels.list.noResults')}</div>
            <div className="text-sm text-secondary-foreground">
              {t('channels.list.noResultsHint')}
            </div>
          </div>
        </CardContent>
      </Card>
    );
  }

  if (viewMode === 'list') {
    return (
      <div className="grid grid-cols-1 gap-5">
        {paginatedChannels.map((channel) => (
          <ChannelRow
            key={channel.id}
            channel={channel}
            recentPosts={recentPostsByChannel[channel.id] ?? []}
            actionLoadingId={actionLoadingId}
            onTest={onTest}
          />
        ))}
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-2 lg:gap-7.5">
      {paginatedChannels.map((channel) => (
        <ChannelCard
          key={channel.id}
          channel={channel}
          recentPosts={recentPostsByChannel[channel.id] ?? []}
          actionLoadingId={actionLoadingId}
          onTest={onTest}
        />
      ))}
    </div>
  );
}
