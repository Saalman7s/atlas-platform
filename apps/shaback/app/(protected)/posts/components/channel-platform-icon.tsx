'use client';

import { cn } from '@/lib/utils';

interface IChannelPlatformIconProps {
  logo?: string;
  name: string;
  size?: string;
  className?: string;
}

const getPlatformName = (name: string): string => {
  const lower = name.toLowerCase();
  if (lower.includes('eitaa')) return 'eitaa';
  if (lower.includes('telegram')) return 'telegram';
  if (lower.includes('bale')) return 'bale';
  if (lower.includes('rubika')) return 'rubika';
  if (lower.includes('gap')) return 'gap';
  if (lower.includes('igap') || lower.includes('i-gap')) return 'igap';
  if (lower.includes('soroush')) return 'soroush';
  return 'default';
};

const getPlatformEmoji = (platform: string): string => {
  const map: Record<string, string> = {
    eitaa: '📱',
    telegram: '✈️',
    bale: '🔔',
    rubika: '📲',
    gap: '💬',
    igap: '💭',
    soroush: '📧',
    default: '📱',
  };
  return map[platform] || map.default;
};

const ChannelPlatformIcon = ({
  logo,
  name,
  size = 'size-5',
  className,
}: IChannelPlatformIconProps) => {
  const platform = getPlatformName(name);
  const emoji = getPlatformEmoji(platform);

  // اگر logo وجود دارد، آن را استفاده کنید
  if (logo) {
    return (
      <img
        src={logo}
        alt={name}
        className={cn(size, 'rounded object-cover', className)}
      />
    );
  }

  // در غیر اینصورت، emoji استفاده کنید
  return (
    <div
      className={cn(
        size,
        'flex items-center justify-center text-xs font-bold rounded',
        className,
      )}
      title={name}
    >
      {emoji}
    </div>
  );
};

export { ChannelPlatformIcon };
