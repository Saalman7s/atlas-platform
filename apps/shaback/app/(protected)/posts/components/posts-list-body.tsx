'use client';

import { useTranslation } from 'react-i18next';
import { CardPost, CardPostRow } from './index';
import {
  buildFullContent,
  resolvePostImage,
  type PostChannelItem,
  type PostListItem,
} from './posts-list-shared';

export interface PostsListBodyProps {
  activeWorkspaceId: string | null | undefined;
  isLoading: boolean;
  error: string | null;
  sortedPosts: PostListItem[];
  viewMode: 'cards' | 'list';
  authorAvatar: string;
  channelNameById: Map<string, string>;
  channelPlatformById: Map<string, string>;
  channelLogoById: Map<string, string | null>;
  onHashtagClick: (tag: string) => void;
}

export function PostsListBody({
  activeWorkspaceId,
  isLoading,
  error,
  sortedPosts,
  viewMode,
  authorAvatar,
  channelNameById,
  channelPlatformById,
  channelLogoById,
  onHashtagClick,
}: PostsListBodyProps) {
  const { t } = useTranslation();
  if (!activeWorkspaceId)
    return (
      <div className="py-8 text-center text-sm text-muted-foreground">
        لطفاً یک محیط کاری فعال انتخاب کنید.
      </div>
    );

  if (isLoading)
    return (
      <div className="py-8 text-center text-sm text-muted-foreground">
        در حال بارگذاری پست‌ها...
      </div>
    );

  if (error)
    return (
      <div className="py-8 text-center text-sm text-destructive">{error}</div>
    );

  if (sortedPosts.length === 0)
    return (
      <div className="py-8 text-center text-sm text-muted-foreground">
        پستی برای نمایش وجود ندارد.
      </div>
    );

  const resolveChannelLabel = (item: PostChannelItem) =>
    item.channel_name ||
    (item.channel_id ? channelNameById.get(item.channel_id) : undefined) ||
    item.platform ||
    item.channel_id;

  // کانال‌های حذف‌شده (پیام از شبکه حذف شده) از لیست آواتارهای «کانال‌های منتشرشده»
  // روی کارت کنار می‌روند — ولی محاسبه‌ی درصد (calcSendStatus) از لیست کامل انجام می‌شود.
  const mapChannels = (channelsList: PostChannelItem[]) =>
    channelsList
      .filter((ch) => ch.status !== 'DELETED')
      .map((ch) => ({
        id: ch.id,
        name: resolveChannelLabel(ch),
        platform: ch.platform || channelPlatformById.get(ch.channel_id),
        logoUrl: channelLogoById.get(ch.channel_id) || null,
        status: ch.status,
      }));

  const calcSendStatus = (channelsList: PostChannelItem[]) => {
    const total = channelsList.length;
    if (!total) return { sentPercent: 0, deletedPercent: 0 };
    const sent = channelsList.filter(
      (c) => c.status === 'PUBLISHED' || c.status === 'PUBLISHING',
    ).length;
    const deleted = channelsList.filter((c) => c.status === 'DELETED').length;
    return {
      sentPercent: Math.round((sent / total) * 100),
      deletedPercent: Math.round((deleted / total) * 100),
    };
  };

  if (viewMode === 'cards') {
    return (
      <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-5 lg:gap-7.5">
        {sortedPosts.map((post) => {
          const channelsList = post.post_channels || [];
          const { sentPercent, deletedPercent } = calcSendStatus(channelsList);
          return (
            <CardPost
              key={post.id}
              id={post.id}
              content={buildFullContent(post)}
              imageUrl={resolvePostImage(post)}
              creatorName={
                post.creator_name || post.creator_phone || t('posts.defaultAuthorName')
              }
              creatorAvatar={authorAvatar}
              likesCount={post.likes_count ?? 0}
              commentsCount={post.comments_count ?? 0}
              viewsCount={post.views_count ?? 0}
              channels={mapChannels(channelsList)}
              sentPercent={sentPercent}
              deletedPercent={deletedPercent}
              hashtags={post.hashtags || []}
              onHashtagClick={onHashtagClick}
            />
          );
        })}
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-5 lg:gap-7.5">
      {sortedPosts.map((post) => {
        const channelsList = post.post_channels || [];
        const { sentPercent, deletedPercent } = calcSendStatus(channelsList);
        return (
          <CardPostRow
            key={post.id}
            id={post.id}
            content={buildFullContent(post)}
            imageUrl={resolvePostImage(post)}
            creatorName={
              post.creator_name || post.creator_phone || t('posts.defaultAuthorName')
            }
            creatorAvatar={authorAvatar}
            likesCount={post.likes_count ?? 0}
            commentsCount={post.comments_count ?? 0}
            viewsCount={post.views_count ?? 0}
            channels={mapChannels(channelsList)}
            sentPercent={sentPercent}
            deletedPercent={deletedPercent}
            hashtags={post.hashtags || []}
            onHashtagClick={onHashtagClick}
          />
        );
      })}
    </div>
  );
}
