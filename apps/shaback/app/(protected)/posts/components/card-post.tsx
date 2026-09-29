'use client';

import Link from 'next/link';
import { Pencil } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { toAbsoluteUrl } from '@/lib/helpers';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { sanitizeHtml } from '@/components/common/sanitize-html';
import { UserAvatar } from '@/components/common/user-avatar';
import { PostStats } from './post-stats';

// لوگوهای پلتفرم‌ها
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

interface ChannelItem {
  id: string;
  name: string;
  platform?: string | null;
  logoUrl?: string | null;
  status:
    | 'DRAFT'
    | 'SCHEDULED'
    | 'PUBLISHING'
    | 'PUBLISHED'
    | 'FAILED'
    | 'CANCELLED'
    | 'PAUSED'
    | 'DELETED';
}

export interface ICardPostProps {
  id: string;
  content: string;
  imageUrl?: string;
  creatorName: string;
  creatorAvatar: string;
  likesCount: number;
  commentsCount: number;
  viewsCount: number;
  channels: ChannelItem[];
  sentPercent: number; // 0-100
  deletedPercent: number; // 0-100 — از همان مخرج total محاسبه می‌شود، نه از باقیمانده‌ی sentPercent
  hashtags?: { id: string; tag: string }[];
  onHashtagClick?: (tag: string) => void;
}

const stripHtmlToText = (html: string) =>
  html
    .replace(/<[^>]*>/g, '')
    .replace(/\s+/g, ' ')
    .trim();

// گروه‌بندی کانال‌ها بر اساس پلتفرم
const groupChannelsByPlatform = (channels: ChannelItem[]) => {
  const groups: Record<string, ChannelItem[]> = {};
  channels.forEach((ch) => {
    const platform = ch.platform || 'unknown';
    if (!groups[platform]) groups[platform] = [];
    groups[platform].push(ch);
  });
  return Object.entries(groups).filter(([, list]) => list.length > 0);
};

const CardPost = ({
  id,
  content,
  imageUrl,
  creatorName,
  creatorAvatar,
  likesCount,
  commentsCount,
  viewsCount,
  channels,
  sentPercent,
  deletedPercent,
  hashtags = [],
  onHashtagClick,
}: ICardPostProps) => {
  const { t } = useTranslation();
  const plainText = stripHtmlToText(content);
  const sanitizedContent = sanitizeHtml(content);
  const platformGroups = groupChannelsByPlatform(channels);

  return (
    <Card className="border-0 shadow-sm shadow-black/8 overflow-hidden">
      {/* ناحیه تصویر/بالون: بک‌گراند سبز اجتماعی */}
      <div className="relative aspect-[6/4] overflow-hidden bg-[#6ba587] dark:bg-black">
        {/* پترن بک‌گراند - اول در DOM تا پشت محتوا باشه، opacity 20% */}
        <div
          className="absolute inset-0 opacity-20 dark:opacity-10 dark:invert"
          style={{
            backgroundImage: `url('/media/ui/social-background.png')`,
            backgroundRepeat: 'repeat',
          }}
        />

        {imageUrl ? (
          // پست تصویری: حباب سفید مثل پیام ایتا (تصویر + اولین خط متن)
          <div className="absolute inset-0 flex items-center justify-center p-3">
            <div className="relative bg-white dark:bg-[#181818] rounded-xl rounded-br-md shadow-lg overflow-hidden w-full max-w-[90%]">
              {/* تصویر پست */}
              <img
                src={imageUrl}
                alt="post"
                className="w-full h-36 object-cover"
              />
              {/* محتوا با محدودیت */}
              {sanitizedContent && (
                <div className="px-3 py-2 border-t border-slate-50 dark:border-slate-700">
                  <div 
                    className="text-xs text-gray-900 dark:text-white line-clamp-2 leading-relaxed [&_b]:font-bold [&_br]:block"
                    dangerouslySetInnerHTML={{ __html: sanitizedContent }}
                  />
                </div>
              )}
              {/* دُم بالون */}
              <div className="absolute -bottom-1 -right-2 w-4 h-4 bg-white dark:bg-[#181818] rounded-full border-r border-b border-slate-100 dark:border-slate-700" />
            </div>
          </div>
        ) : (
          // پست متنی: بالون سفید روی بک‌گراند سبز
          <div className="absolute inset-0 flex items-center justify-center p-4 overflow-hidden">
            <div className="relative bg-white dark:bg-[#181818] rounded-xl rounded-br-md shadow-lg border border-slate-100 dark:border-slate-700 px-4 py-3 max-w-[85%] w-full">
              <div
                className="text-sm text-gray-900 dark:text-white line-clamp-4 break-words [&_ul]:list-disc [&_ol]:list-decimal [&_li]:ms-6 [&_a]:text-primary"
                dangerouslySetInnerHTML={{ __html: sanitizedContent }}
              />
            </div>
          </div>
        )}
      </div>

      {/* محتوای کارت */}
      <div className="flex flex-col gap-4 px-5 py-5">
        {/* سطر اول: کانال‌ها + دکمه ویرایش */}
        <div className="flex items-center justify-between gap-3">
          {/* کانال‌های ارسال شده - گروه‌بندی بر اساس پلتفرم */}
          {platformGroups.length > 0 ? (
            <div className="flex items-center gap-2 flex-wrap">
              {platformGroups.map(([platform, chList]) => (
                <div key={platform} className="flex -space-x-2">
                  {/* لوگوی پلتفرم */}
                  <div className="relative size-[30px] rounded-full bg-white overflow-hidden shrink-0 border-1 border-background hover:z-10">
                    <img
                      src={toAbsoluteUrl(
                        `/media/brand-logos/${platformLogos[platform] || 'telegram.svg'}`,
                      )}
                      alt={platform}
                      className="size-full object-contain p-0.5"
                    />
                  </div>
                  {/* لوگوی هر کانال در آن پلتفرم */}
                  {chList.slice(0, 2).map((ch) => (
                    <div
                      key={ch.id}
                      className="relative size-[30px] rounded-full bg-muted overflow-hidden shrink-0 border-1 border-background hover:z-10"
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
                    <div className="size-[30px] rounded-full bg-muted flex items-center justify-center shrink-0 border-1 border-background hover:z-10">
                      <span className="text-[9px] font-semibold text-muted-foreground">
                        +{chList.length - 2}
                      </span>
                    </div>
                  )}
                </div>
              ))}
            </div>
          ) : (
            <span className="text-xs text-muted-foreground">{t('posts.noChannel')}</span>
          )}

          {/* دکمه ویرایش آیکون */}
          <Button
            asChild
            size="sm"
            mode="icon"
            variant="outline"
            className="shrink-0"
          >
            <Link href={`/posts/${id}/edit`}>
              <Pencil />
            </Link>
          </Button>
        </div>

        {/* Progress bar وضعیت ارسال — وقتی حذفی در کار نیست دقیقاً همان نوار قبلی */}
        {(channels.length > 0 || deletedPercent > 0) && (
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs">
              <span className="text-muted-foreground">{t('posts.sendStatus')}</span>
              <span className="text-foreground font-medium">
                {deletedPercent > 0
                  ? t('posts.sentAndDeletedStatus', { sent: sentPercent, deleted: deletedPercent })
                  : `${sentPercent}%`}
              </span>
            </div>
            {deletedPercent > 0 ? (
              <div className="relative h-1.5 w-full overflow-hidden rounded-full bg-secondary flex">
                <div className="h-full bg-green-500" style={{ width: `${sentPercent}%` }} />
                <div className="h-full bg-destructive" style={{ width: `${deletedPercent}%` }} />
              </div>
            ) : (
              <Progress
                value={sentPercent}
                className="h-1.5"
                indicatorClassName={sentPercent === 100 ? 'bg-green-500' : 'bg-primary'}
              />
            )}
          </div>
        )}

        {/* هشتگ‌ها — کلیک هر کدام لیست را روی آن هشتگ فیلتر می‌کند */}
        {hashtags.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            {hashtags.map((h) => (
              <Badge
                key={h.id}
                variant="secondary"
                appearance="light"
                size="sm"
                className="cursor-pointer"
                onClick={() => onHashtagClick?.(h.tag)}
              >
                #{h.tag}
              </Badge>
            ))}
          </div>
        )}

        {/* نام و آواتار ایجادکننده + آمار */}
        <div className="flex items-center justify-between pt-3">
          <div className="flex items-center grow overflow-hidden">
            <UserAvatar
              src={creatorAvatar}
              name={creatorName}
              size="xs"
              className="me-2"
            />
            <span className="text-sm text-foreground hover:text-primary truncate">
              {creatorName}
            </span>
          </div>
          <PostStats
            likes={likesCount}
            comments={commentsCount}
            views={viewsCount}
          />
        </div>
      </div>
    </Card>
  );
};

export { CardPost };
