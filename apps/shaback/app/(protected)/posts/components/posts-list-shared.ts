import type { TFunction } from 'i18next';

export type PostStatusValue =
  | 'DRAFT'
  | 'SCHEDULED'
  | 'PUBLISHING'
  | 'PUBLISHED'
  | 'FAILED'
  | 'CANCELLED'
  | 'PAUSED'
  | 'DELETED';

export interface PostChannelItem {
  id: string;
  channel_id: string;
  channel_name?: string | null;
  platform?: string | null;
  status: PostStatusValue;
  published_at?: string | null;
  error_message?: string | null;
  pin?: boolean;
  view_to_delete?: number | null;
}

export interface PostListItem {
  id: string;
  title?: string | null;
  content: string;
  status: PostStatusValue;
  scheduled_at?: string | null;
  published_at?: string | null;
  created_at: string;
  media_urls?: string[];
  creator_name?: string | null;
  creator_phone?: string | null;
  post_channels: PostChannelItem[];
  categories: { id: string; name: string; color?: string | null }[];
  hashtags: { id: string; tag: string }[];
  views_count?: number;
  likes_count?: number;
  comments_count?: number;
}

export const getSortOptions = (t: TFunction) => [
  { value: 'created_desc', label: t('posts.sortOptions.createdDesc') },
  { value: 'created_asc', label: t('posts.sortOptions.createdAsc') },
  { value: 'scheduled_asc', label: t('posts.sortOptions.scheduledAsc') },
  { value: 'published_desc', label: t('posts.sortOptions.publishedDesc') },
];

export const pageSizeOptions = [12, 24, 60];

export const makeDefaultFilters = (fixedStatus?: string) => ({
  status: 'all',
  channelId: 'all',
  categoryId: 'all',
  hashtag: '',
  dateFrom: '',
  dateTo: '',
  search: '',
  searchInput: '',
  sort: fixedStatus === 'SCHEDULED' ? 'scheduled_asc' : 'created_desc',
});

export const resolveDateFilter = (value: string, isEnd?: boolean) => {
  if (!value) return undefined;
  return isEnd ? `${value}T23:59:59` : `${value}T00:00:00`;
};

export const isImageUrl = (url: string) => /\.(png|jpe?g|webp)(\?.*)?$/i.test(url);

export const buildFullContent = (post: PostListItem): string => {
  if (post.title) {
    return `<b>${post.title}</b><br>${post.content}`;
  }
  return post.content;
};

export const resolvePostImage = (post: PostListItem) =>
  post.media_urls?.find((url) => isImageUrl(url));
