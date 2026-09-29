'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useAuthStore } from '@/store/authStore';
import { useWorkspaceStore } from '@/store/workspaceStore';
import type { Channel } from '@/types';
import { api } from '@/lib/axios';
import { toAbsoluteUrl } from '@/lib/helpers';
import { appToast } from '@/components/common/app-toast';
import {
  makeDefaultFilters,
  resolveDateFilter,
  type PostListItem,
} from './posts-list-shared';
import type { CategoryOption } from './post-form-shared';

export function usePostsList(fixedStatus?: 'SCHEDULED' | 'DRAFT') {
  const { t } = useTranslation();
  const activeWorkspaceId = useWorkspaceStore(
    (state) => state.activeWorkspaceId,
  );
  const fetchWorkspaces = useWorkspaceStore((state) => state.fetchWorkspaces);
  const currentUser = useAuthStore((state) => state.user);

  const [channels, setChannels] = useState<Channel[]>([]);
  const [categories, setCategories] = useState<CategoryOption[]>([]);
  const [posts, setPosts] = useState<PostListItem[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pageIndex, setPageIndex] = useState(0);
  const [pageSize, setPageSize] = useState(12);
  const [hasNextPage, setHasNextPage] = useState(false);
  const [viewMode, setViewMode] = useState<'cards' | 'list'>('cards');

  const [filters, setFilters] = useState(() => makeDefaultFilters(fixedStatus));
  const [appliedFilters, setAppliedFilters] = useState(() =>
    makeDefaultFilters(fixedStatus),
  );

  const channelNameById = useMemo(() => {
    const map = new Map<string, string>();
    channels.forEach((ch) => map.set(ch.id, ch.channel_name || ch.channel_id));
    return map;
  }, [channels]);

  const channelPlatformById = useMemo(() => {
    const map = new Map<string, string>();
    channels.forEach((ch) => map.set(ch.id, ch.platform));
    return map;
  }, [channels]);

  const channelLogoById = useMemo(() => {
    const map = new Map<string, string | null>();
    channels.forEach((ch) => map.set(ch.id, ch.logo_url || null));
    return map;
  }, [channels]);

  const authorAvatar =
    currentUser?.avatar_url || toAbsoluteUrl('/media/avatars/300-6.png');

  useEffect(() => {
    fetchWorkspaces();
  }, [fetchWorkspaces]);

  const loadMeta = useCallback(async () => {
    if (!activeWorkspaceId) return;
    try {
      const [channelsRes, categoriesRes] = await Promise.all([
        api.get<Channel[]>(`/api/v1/workspaces/${activeWorkspaceId}/channels`),
        api.get<CategoryOption[]>(
          `/api/v1/workspaces/${activeWorkspaceId}/posts/categories/list`,
        ),
      ]);
      setChannels(channelsRes.data ?? []);
      setCategories(categoriesRes.data ?? []);
    } catch (err: any) {
      appToast.error(
        err?.response?.data?.detail || t('posts.errors.channelsFetch'),
      );
    }
  }, [activeWorkspaceId, t]);

  useEffect(() => {
    loadMeta();
  }, [loadMeta]);

  const loadPosts = useCallback(async () => {
    if (!activeWorkspaceId) {
      setPosts([]);
      setHasNextPage(false);
      return;
    }

    setIsLoading(true);
    setError(null);

    const params = new URLSearchParams();

    // Fixed-status pages always lock the status param
    if (fixedStatus) {
      params.set('status', fixedStatus);
    } else if (appliedFilters.status !== 'all') {
      params.set('status', appliedFilters.status);
    }

    if (appliedFilters.channelId !== 'all')
      params.set('channel_id', appliedFilters.channelId);
    if (appliedFilters.categoryId !== 'all')
      params.set('category_id', appliedFilters.categoryId);
    if (appliedFilters.hashtag) params.set('hashtag', appliedFilters.hashtag);
    if (appliedFilters.search.trim())
      params.set('search', appliedFilters.search.trim());

    const dateFrom = resolveDateFilter(appliedFilters.dateFrom);
    const dateTo = resolveDateFilter(appliedFilters.dateTo, true);
    if (dateFrom) params.set('date_from', dateFrom);
    if (dateTo) params.set('date_to', dateTo);

    params.set('skip', String(pageIndex * pageSize));
    params.set('limit', String(pageSize));

    try {
      const { data } = await api.get<PostListItem[]>(
        `/api/v1/workspaces/${activeWorkspaceId}/posts/?${params.toString()}`,
      );
      setPosts(data ?? []);
      setHasNextPage((data ?? []).length === pageSize);
    } catch (err: any) {
      setError(err?.response?.data?.detail || t('posts.errors.postsFetch'));
    } finally {
      setIsLoading(false);
    }
  }, [activeWorkspaceId, fixedStatus, appliedFilters, pageIndex, pageSize, t]);

  useEffect(() => {
    loadPosts();
  }, [loadPosts]);

  const sortedPosts = useMemo(() => {
    const copy = [...posts];
    const sort = appliedFilters.sort;

    if (sort === 'created_asc')
      return copy.sort(
        (a, b) =>
          new Date(a.created_at).getTime() - new Date(b.created_at).getTime(),
      );

    if (sort === 'scheduled_asc')
      return copy.sort((a, b) => {
        const aTime = a.scheduled_at
          ? new Date(a.scheduled_at).getTime()
          : Number.MAX_SAFE_INTEGER;
        const bTime = b.scheduled_at
          ? new Date(b.scheduled_at).getTime()
          : Number.MAX_SAFE_INTEGER;
        return aTime - bTime;
      });

    if (sort === 'published_desc')
      return copy.sort((a, b) => {
        const aTime = a.published_at ? new Date(a.published_at).getTime() : 0;
        const bTime = b.published_at ? new Date(b.published_at).getTime() : 0;
        return bTime - aTime;
      });

    return copy.sort(
      (a, b) =>
        new Date(b.created_at).getTime() - new Date(a.created_at).getTime(),
    );
  }, [posts, appliedFilters.sort]);

  const handleApplyFilters = () => {
    setAppliedFilters({ ...filters, search: filters.searchInput });
    setPageIndex(0);
  };

  const handleClearFilters = () => {
    const def = makeDefaultFilters(fixedStatus);
    setFilters(def);
    setAppliedFilters(def);
    setPageIndex(0);
  };

  const handleSortChange = (value: string) => {
    setFilters((prev) => ({ ...prev, sort: value }));
    setAppliedFilters((prev) => ({ ...prev, sort: value }));
  };

  // کلیک روی یک هشتگ روی کارت پست — بلافاصله فیلتر می‌کند، بدون نیاز به «اعمال فیلتر»
  const handleHashtagClick = (tag: string) => {
    setFilters((prev) => ({ ...prev, hashtag: tag }));
    setAppliedFilters((prev) => ({ ...prev, hashtag: tag }));
    setPageIndex(0);
  };

  const handleClearHashtag = () => {
    setFilters((prev) => ({ ...prev, hashtag: '' }));
    setAppliedFilters((prev) => ({ ...prev, hashtag: '' }));
    setPageIndex(0);
  };

  return {
    activeWorkspaceId,
    channels,
    categories,
    channelNameById,
    channelPlatformById,
    channelLogoById,
    authorAvatar,
    posts,
    sortedPosts,
    isLoading,
    error,
    pageIndex,
    setPageIndex,
    pageSize,
    setPageSize,
    hasNextPage,
    viewMode,
    setViewMode,
    filters,
    setFilters,
    appliedFilters,
    handleApplyFilters,
    handleClearFilters,
    handleSortChange,
    handleHashtagClick,
    handleClearHashtag,
  };
}
