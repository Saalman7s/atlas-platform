'use client';

import { useTranslation } from 'react-i18next';
import { toAbsoluteUrl } from '@/lib/helpers';
import { Card } from '@/components/ui/card';
import { UserAvatar } from '@/components/common/user-avatar';
import { MessageBubble } from './message-bubble';

const platformLogos: Record<string, string> = {
  EITAA: 'eitaa.svg',
  BALE: 'bale.svg',
  RUBIKA: 'rubika.svg',
  SOROUSH: 'soroush-plus.svg',
  IGAP: 'igap.svg',
  GAP: 'gap.svg',
  APARAT: 'aparat.svg',
  TELEGRAM: 'telegram.svg',
  WORDPRESS: 'wordpress.svg',
};

interface PreviewChannel {
  id: string;
  name: string;
  platform?: string | null;
  logoUrl?: string | null;
}

export interface PostPreviewCardProps {
  content: string;
  imageUrl?: string;
  creatorName: string;
  creatorAvatar: string;
  channels: PreviewChannel[];
}

const groupChannelsByPlatform = (channels: PreviewChannel[]) => {
  const groups: Record<string, PreviewChannel[]> = {};
  channels.forEach((ch) => {
    const platform = ch.platform || 'unknown';
    if (!groups[platform]) groups[platform] = [];
    groups[platform].push(ch);
  });
  return Object.entries(groups).filter(([, list]) => list.length > 0);
};

export function PostPreviewCard({
  content,
  imageUrl,
  creatorName,
  creatorAvatar,
  channels,
}: PostPreviewCardProps) {
  const { t } = useTranslation();
  const platformGroups = groupChannelsByPlatform(channels);

  if (!content && !imageUrl && channels.length === 0) {
    return (
      <div className="rounded-xl border border-dashed border-border p-6 text-sm text-muted-foreground text-center">
        {t('posts.preview.emptyState')}
      </div>
    );
  }

  return (
    <Card className="border-0 shadow-sm shadow-black/8 overflow-hidden">
      {/* ناحیه تصویر/بالون */}
      <div className="relative aspect-[6/4] overflow-hidden bg-[#6ba587] dark:bg-black">
        <div
          className="absolute inset-0 opacity-20 dark:opacity-10 dark:invert"
          style={{
            backgroundImage: `url('/media/ui/social-background.png')`,
            backgroundRepeat: 'repeat',
          }}
        />
        {imageUrl ? (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 p-3 overflow-hidden">
            <div className="w-full max-w-[90%] rounded-2xl overflow-hidden shadow-lg">
              <img
                src={imageUrl}
                alt="preview"
                className="w-full h-28 object-cover"
              />
            </div>
            {content && (
              <div className="w-full max-w-[90%]">
                <MessageBubble
                  content={content}
                  className="w-full [&>div]:w-full [&>div]:max-w-full [&>div]:text-xs [&>div]:line-clamp-2"
                />
              </div>
            )}
          </div>
        ) : content ? (
          <div className="absolute inset-0 flex items-center justify-center p-4 overflow-hidden">
            <div className="max-w-[85%] w-full">
              <MessageBubble
                content={content}
                className="w-full [&>div]:w-full [&>div]:max-w-full [&>div>div]:line-clamp-4"
              />
            </div>
          </div>
        ) : (
          <div className="absolute inset-0 flex items-center justify-center p-4">
            <div className="relative bg-white/30 rounded-2xl px-4 py-3 max-w-[85%] w-full">
              <p className="text-sm text-white/70 text-center">
                {t('posts.preview.placeholderText')}
              </p>
            </div>
          </div>
        )}
      </div>

      {/* محتوای کارت */}
      <div className="flex flex-col gap-3 px-5 py-4">
        {/* کانال‌ها */}
        {platformGroups.length > 0 && (
          <div className="flex items-center gap-2 flex-wrap">
            {platformGroups.map(([platform, chList]) => (
              <div key={platform} className="flex -space-x-2">
                <div className="relative size-[28px] rounded-full bg-white overflow-hidden shrink-0 border-1 border-background hover:z-10">
                  <img
                    src={toAbsoluteUrl(
                      `/media/brand-logos/${platformLogos[platform] || 'telegram.svg'}`,
                    )}
                    alt={platform}
                    className="size-full object-contain p-0.5"
                  />
                </div>
                {chList.slice(0, 2).map((ch) => (
                  <div
                    key={ch.id}
                    className="relative size-[28px] rounded-full bg-muted overflow-hidden shrink-0 border-1 border-background hover:z-10"
                    title={ch.name}
                  >
                    {ch.logoUrl ? (
                      <img
                        src={ch.logoUrl}
                        alt={ch.name}
                        className="size-full object-cover"
                      />
                    ) : (
                      <span className="flex items-center justify-center size-full text-[9px] font-bold text-muted-foreground">
                        {ch.name?.[0]?.toUpperCase() || '?'}
                      </span>
                    )}
                  </div>
                ))}
                {chList.length > 2 && (
                  <div className="size-[28px] rounded-full bg-muted flex items-center justify-center shrink-0 border-1 border-background hover:z-10">
                    <span className="text-[9px] font-semibold text-muted-foreground">
                      +{chList.length - 2}
                    </span>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}

        {/* نام سازنده */}
        <div className="flex items-center gap-2 pt-2 border-t border-border/50">
          <UserAvatar src={creatorAvatar} name={creatorName} size="xs" />
          <span className="text-xs text-muted-foreground truncate">
            {creatorName}
          </span>
          <span className="ms-auto text-[10px] text-muted-foreground/60">
            {t('posts.preview.title')}
          </span>
        </div>
      </div>
    </Card>
  );
}
