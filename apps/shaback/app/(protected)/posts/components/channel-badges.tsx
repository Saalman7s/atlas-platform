'use client';

import { useTranslation } from 'react-i18next';
import { ChannelPlatformIcon } from './channel-platform-icon';

interface IChannelBadgesProps {
  channels: Array<{
    id: string;
    name: string;
    logo?: string;
    status:
      | 'DRAFT'
      | 'SCHEDULED'
      | 'PUBLISHING'
      | 'PUBLISHED'
      | 'FAILED'
      | 'CANCELLED'
      | 'PAUSED';
  }>;
}

const ChannelBadges = ({ channels }: IChannelBadgesProps) => {
  const { t } = useTranslation();
  if (!channels.length) {
    return (
      <div className="text-xs text-muted-foreground py-2">
        {t('posts.noTargetChannel')}
      </div>
    );
  }

  return (
    <div className="flex items-center gap-2 flex-wrap">
      {channels.map((channel) => (
        <div
          key={channel.id}
          className="flex items-center gap-2 px-2 py-1 rounded-lg bg-muted hover:bg-muted/80 transition-colors"
          title={channel.name}
        >
          <ChannelPlatformIcon
            logo={channel.logo}
            name={channel.name}
            size="size-5"
          />
          <span className="text-xs font-medium text-foreground truncate max-w-[100px]">
            {channel.name}
          </span>
        </div>
      ))}
    </div>
  );
};

export { ChannelBadges };
