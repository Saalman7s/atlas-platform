'use client';

import { useState } from 'react';
import { Eye, Heart, MessageSquare, RefreshCw } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { sanitizeHtml } from '@/components/common/sanitize-html';
import type { PostDetailResponse } from '@/types';

interface ChannelPostCardProps {
  post: PostDetailResponse;
  onSyncViews?: (postId: string) => Promise<void>;
}

const formatDateTime = (value?: string | null) => {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleString('fa-IR');
};

const isImageUrl = (url: string) => /\.(png|jpe?g|webp|gif)(\?.*)?$/i.test(url);

const statusVariants: Record<string, 'success' | 'destructive' | 'secondary' | 'warning'> = {
  PUBLISHED: 'success',
  FAILED: 'destructive',
  SCHEDULED: 'warning',
  PUBLISHING: 'warning',
  DRAFT: 'secondary',
  CANCELLED: 'secondary',
  PAUSED: 'secondary',
};

const buildFullContent = (post: PostDetailResponse): string => {
  if (post.title) {
    return `<b>${post.title}</b><br>${post.content || ''}`;
  }
  return post.content || '';
};

export function ChannelPostCard({ post, onSyncViews }: ChannelPostCardProps) {
  const { t } = useTranslation();
  const statusLabels: Record<string, string> = {
    DRAFT: t('channels.postCard.status.draft'),
    SCHEDULED: t('channels.postCard.status.scheduled'),
    PUBLISHING: t('channels.postCard.status.publishing'),
    PUBLISHED: t('channels.postCard.status.published'),
    FAILED: t('channels.postCard.status.failed'),
    CANCELLED: t('channels.postCard.status.cancelled'),
    PAUSED: t('channels.postCard.status.paused'),
  };
  const [activeTab, setActiveTab] = useState<'comments' | 'likes' | 'views'>('comments');
  const [isSyncing, setIsSyncing] = useState(false);

  const images = (post.media_urls ?? []).filter(isImageUrl);
  const sanitizedContent = sanitizeHtml(buildFullContent(post));

  const handleSyncViews = async () => {
    if (!onSyncViews) return;
    setIsSyncing(true);
    try {
      await onSyncViews(post.id);
    } finally {
      setIsSyncing(false);
    }
  };

  const tabClass = (tab: 'comments' | 'likes' | 'views') =>
    `text-sm ${
      activeTab === tab
        ? 'bg-primary/10 border border-primary/30 text-primary hover:text-primary'
        : 'text-mono hover:text-primary-active'
    }`;

  return (
    <Card className="overflow-hidden border-0 shadow-sm shadow-black/8">
      {/* سربرگ پست: تاریخ + وضعیت */}
      <div className="flex items-center justify-between border-b border-dashed border-border px-7 py-4">
        <span className="text-sm text-muted-foreground">{formatDateTime(post.created_at)}</span>
        <Badge
          variant={statusVariants[post.status] ?? 'secondary'}
          appearance="light"
          className="text-[10px]"
        >
          {statusLabels[post.status] ?? post.status}
        </Badge>
      </div>

      {/* محتوای پست */}
      <div className="space-y-4 px-7 py-5">
        {images.length > 0 && (
          <div
            className={`grid gap-2 ${images.length === 1 ? 'grid-cols-1' : images.length === 2 ? 'grid-cols-2' : 'grid-cols-3'}`}
          >
            {images.slice(0, 3).map((url, i) => (
              <img
                key={i}
                src={url}
                alt="post media"
                className="w-full rounded-xl object-cover"
                style={{ maxHeight: images.length === 1 ? '320px' : '180px' }}
              />
            ))}
          </div>
        )}
        <div
          className="text-sm text-foreground leading-relaxed [&_ul]:list-disc [&_ol]:list-decimal [&_li]:ms-6 [&_a]:text-primary"
          dangerouslySetInnerHTML={{ __html: sanitizedContent }}
        />
      </div>

      {/* تب‌های آمار */}
      <div className="mx-7 mb-4 flex flex-wrap gap-2 border-b border-t border-dashed border-border py-3">
        <Button
          variant="ghost"
          size="sm"
          className={tabClass('comments')}
          onClick={() => setActiveTab('comments')}
        >
          <MessageSquare className="size-4" />
          {t('channels.postCard.commentsCount', { count: post.comments_count ?? 0 })}
        </Button>
        <Button
          variant="ghost"
          size="sm"
          className={tabClass('likes')}
          onClick={() => setActiveTab('likes')}
        >
          <Heart className="size-4" />
          {t('channels.postCard.likesCount', { count: post.likes_count ?? 0 })}
        </Button>
        <Button
          variant="ghost"
          size="sm"
          className={tabClass('views')}
          onClick={() => setActiveTab('views')}
        >
          <Eye className="size-4" />
          {t('channels.postCard.viewsCount', { count: post.views_count ?? 0 })}
        </Button>
      </div>

      {/* محتوای تب‌ها */}
      <div className="px-7 pb-5">
        {activeTab === 'comments' && (
          <div className="rounded-lg border border-dashed border-border p-4 text-center text-sm text-muted-foreground">
            {t('channels.postCard.commentsComingSoon')}
          </div>
        )}
        {activeTab === 'likes' && (
          <div className="rounded-lg border border-dashed border-border p-4 text-center text-sm text-muted-foreground">
            {t('channels.postCard.likesComingSoon')}
          </div>
        )}
        {activeTab === 'views' && (
          <div className="flex items-center justify-between rounded-lg border border-border bg-muted/30 p-4">
            <div className="flex items-center gap-3">
              <Eye className="size-8 text-primary opacity-60" />
              <div>
                <div className="text-2xl font-bold text-foreground">
                  {(post.views_count ?? 0).toLocaleString('fa-IR')}
                </div>
                <div className="text-xs text-muted-foreground">{t('channels.postCard.totalViews')}</div>
              </div>
            </div>
            {onSyncViews && (
              <Button
                variant="outline"
                size="sm"
                onClick={handleSyncViews}
                disabled={isSyncing}
              >
                <RefreshCw className={`size-3.5 ${isSyncing ? 'animate-spin' : ''}`} />
                {isSyncing ? t('channels.postCard.syncing') : t('channels.postCard.refresh')}
              </Button>
            )}
          </div>
        )}
      </div>
    </Card>
  );
}
