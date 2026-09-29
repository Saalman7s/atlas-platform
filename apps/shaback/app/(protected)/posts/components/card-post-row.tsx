'use client';

import Link from 'next/link';
import { Pencil } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { toAbsoluteUrl } from '@/lib/helpers';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { UserAvatar } from '@/components/common/user-avatar';
import { sanitizeHtml } from '@/components/common/sanitize-html';
import { PostStats } from './post-stats';

// لوگوهای پلتفرم‌ها — همان الگوی CardPost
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

export interface ICardPostRowProps {
  id: string;
  content: string;
  imageUrl?: string;
  creatorName: string;
  creatorAvatar: string;
  likesCount: number;
  commentsCount: number;
  viewsCount: number;
  channels: Array<{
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
  }>;
  sentPercent: number; // 0-100
  deletedPercent: number; // 0-100 — از همان مخرج total محاسبه می‌شود
  hashtags?: { id: string; tag: string }[];
  onHashtagClick?: (tag: string) => void;
}

// تبدیل تگ‌های بلاک به خط جدید قبل از حذف HTML — تا اینتر در پیش‌نمایش اعمال شود
const stripHtmlToText = (html: string) =>
  html
    .replace(/<\/p>/gi, '\n')
    .replace(/<\/div>/gi, '\n')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<[^>]*>/g, '')
    .replace(/[ \t]+/g, ' ')
    .replace(/\n{3,}/g, '\n\n')
    .trim();

// گروه‌بندی کانال‌ها بر اساس پلتفرم — همان الگوی CardPost
const groupChannelsByPlatform = (channels: ICardPostRowProps['channels']) => {
  const groups: Record<string, typeof channels> = {};
  channels.forEach((ch) => {
    const platform = ch.platform || 'unknown';
    if (!groups[platform]) groups[platform] = [];
    groups[platform].push(ch);
  });
  return Object.entries(groups).filter(([, list]) => list.length > 0);
};

const CardPostRow = ({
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
}: ICardPostRowProps) => {
  const { t } = useTranslation();
  const plainText = stripHtmlToText(content);
  const sanitizedContent = sanitizeHtml(content);
  const platformGroups = groupChannelsByPlatform(channels);

  return (
    <Card className="border-0 shadow-sm shadow-black/8 overflow-hidden">
      <div className="flex min-h-[120px]">
        {/* تامبنیل — همان استایل بالون سبز CardPost */}
        <div className="relative w-28 sm:w-36 shrink-0 bg-[#6ba587] overflow-hidden">
          <div
            className="absolute inset-0"
            style={{
              backgroundImage: `url('/media/ui/social-background.png')`,
              backgroundRepeat: 'repeat',
              opacity: 0.2,
            }}
          />
          {imageUrl ? (
            // پست تصویری: بالون سفید با تصویر — همان الگوی CardPost
            <div className="absolute inset-0 flex items-center justify-center p-2.5">
              <div className="relative bg-white rounded-xl rounded-tl-sm shadow-lg overflow-hidden w-full">
                <img
                  src={imageUrl}
                  alt="post"
                  className="w-full h-20 object-cover"
                />
                {sanitizedContent && (
                  <div className="px-2 py-1.5 border-t border-slate-50">
                    <div 
                      className="text-[9px] text-foreground/80 line-clamp-2 leading-relaxed [&_b]:font-bold [&_br]:block"
                      dangerouslySetInnerHTML={{ __html: sanitizedContent }}
                    />
                  </div>
                )}
                <div className="absolute -bottom-1 -right-1.5 w-3 h-3 bg-white rounded-full border-r border-b border-slate-100" />
              </div>
            </div>
          ) : (
            // پست متنی: بالون سفید با متن
            <div className="absolute inset-0 flex items-center justify-center p-3">
              <div className="relative bg-white rounded-xl rounded-tl-sm shadow px-2.5 py-2 w-full">
                <div 
                  className="text-[10px] text-foreground/80 line-clamp-5 break-words leading-relaxed [&_b]:font-bold [&_br]:block"
                  dangerouslySetInnerHTML={{ __html: sanitizedContent }}
                />
                <div className="absolute -bottom-1 -right-1.5 w-3 h-3 bg-white rounded-full border-r border-b border-slate-100" />
              </div>
            </div>
          )}
        </div>

        {/* محتوا: کانال‌ها + progress */}
        <div className="flex-1 min-w-0 flex flex-col justify-between gap-3 px-4 py-4">
          {/* کانال‌ها — همان الگوی گروه‌بندی CardPost */}
          {platformGroups.length > 0 && (
            <div className="flex items-center gap-2 flex-wrap">
              {platformGroups.map(([platform, chList]) => (
                <div key={platform} className="flex -space-x-2">
                  {/* لوگوی پلتفرم */}
                  <div className="relative size-[26px] rounded-full bg-white overflow-hidden shrink-0 border border-background hover:z-10">
                    <img
                      src={toAbsoluteUrl(
                        `/media/brand-logos/${platformLogos[platform] || 'telegram.svg'}`,
                      )}
                      alt={platform}
                      className="size-full object-contain p-0.5"
                    />
                  </div>
                  {/* لوگوی کانال‌های همان پلتفرم */}
                  {chList.slice(0, 2).map((ch) => (
                    <div
                      key={ch.id}
                      className="relative size-[26px] rounded-full bg-muted overflow-hidden shrink-0 border border-background hover:z-10"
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
                    <div className="size-[26px] rounded-full bg-muted flex items-center justify-center shrink-0 border border-background hover:z-10">
                      <span className="text-[9px] font-semibold text-muted-foreground">
                        +{chList.length - 2}
                      </span>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}

          {/* نوار وضعیت ارسال — وقتی حذفی در کار نیست دقیقاً همان نوار قبلی */}
          {(channels.length > 0 || deletedPercent > 0) && (
            <div className="space-y-1">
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
        </div>

        {/* ستون نام سازنده + آمار + دکمه ویرایش */}
        <div className="flex flex-col justify-between items-end gap-3 px-4 py-4 shrink-0">
          {/* آواتار + نام */}
          <div className="flex items-center gap-2">
            <span className="text-sm font-medium text-foreground truncate max-w-[100px]">
              {creatorName}
            </span>
            <UserAvatar src={creatorAvatar} name={creatorName} size="sm" />
          </div>

          {/* آمار */}
          <PostStats
            likes={likesCount}
            comments={commentsCount}
            views={viewsCount}
            iconSize={14}
          />

          {/* دکمه ویرایش */}
          <Button asChild size="sm" mode="icon" variant="outline">
            <Link href={`/posts/${id}/edit`}>
              <Pencil />
            </Link>
          </Button>
        </div>
      </div>
    </Card>
  );
};

export { CardPostRow };
