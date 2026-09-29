'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { useTranslation } from 'react-i18next';
import { useWorkspaceStore } from '@/store/workspaceStore';
import type { Channel, ChannelPlatform, PostDetailResponse } from '@/types';
import { api } from '@/lib/axios';
import { appToast } from '@/components/common/app-toast';
import { channelIsConnected } from './channels-content-shared';

export interface UseChannelsContentArgs {
  platform?: ChannelPlatform;
}

export function useChannelsContent({ platform }: UseChannelsContentArgs) {
  const { t } = useTranslation();
  const searchParams = useSearchParams();
  const platformFilter =
    platform ?? (searchParams.get('platform') as ChannelPlatform | null);

  const activeWorkspaceId = useWorkspaceStore(
    (state) => state.activeWorkspaceId,
  );
  const fetchWorkspaces = useWorkspaceStore((state) => state.fetchWorkspaces);

  const [channels, setChannels] = useState<Channel[]>([]);
  const [recentPostsByChannel, setRecentPostsByChannel] = useState<
    Record<string, PostDetailResponse[]>
  >({});
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [actionLoadingId, setActionLoadingId] = useState<string | null>(null);

  const [viewMode, setViewMode] = useState<'cards' | 'list'>('cards');
  const [searchInput, setSearchInput] = useState('');
  const [statusFilter, setStatusFilter] = useState<
    'all' | 'connected' | 'inactive' | 'disconnected' | 'error'
  >('all');
  const [sortBy, setSortBy] = useState<'latest' | 'oldest' | 'name'>('latest');
  const [pageIndex, setPageIndex] = useState(0);
  const pageSize = 12;

  useEffect(() => {
    fetchWorkspaces();
  }, [fetchWorkspaces]);

  // Reset page when filters change
  useEffect(() => {
    setPageIndex(0);
  }, [searchInput, statusFilter, sortBy]);

  const loadRecentPosts = useCallback(
    async (channelList: Channel[]) => {
      if (!activeWorkspaceId || channelList.length === 0) {
        setRecentPostsByChannel({});
        return;
      }

      const grouped: Record<string, PostDetailResponse[]> = {};
      channelList.forEach((item) => {
        grouped[item.id] = [];
      });

      try {
        const { data } = await api.get<PostDetailResponse[]>(
          `/api/v1/workspaces/${activeWorkspaceId}/posts/?skip=0&limit=100`,
        );

        (data ?? []).forEach((post) => {
          (post.post_channels ?? []).forEach((postChannel) => {
            const channelPosts = grouped[postChannel.channel_id];
            if (!channelPosts) return;
            if (channelPosts.some((item) => item.id === post.id)) return;
            if (channelPosts.length < 4) {
              channelPosts.push(post);
            }
          });
        });

        setRecentPostsByChannel(grouped);
      } catch {
        setRecentPostsByChannel(grouped);
      }
    },
    [activeWorkspaceId],
  );

  const loadChannels = useCallback(async () => {
    if (!activeWorkspaceId) {
      setChannels([]);
      setRecentPostsByChannel({});
      return;
    }

    setIsLoading(true);
    setError(null);
    try {
      const { data } = await api.get<Channel[]>(
        `/api/v1/workspaces/${activeWorkspaceId}/channels`,
      );
      setChannels(data ?? []);
      await loadRecentPosts(data ?? []);
    } catch (err: any) {
      const message = err?.response?.data?.detail || t('channels.useChannelsContent.fetchError');
      setError(message);
    } finally {
      setIsLoading(false);
    }
  }, [activeWorkspaceId, loadRecentPosts, t]);

  useEffect(() => {
    loadChannels();
  }, [loadChannels]);

  const handleTest = async (channelId: string) => {
    if (!activeWorkspaceId) return;
    setActionLoadingId(channelId);
    try {
      const { data } = await api.post(
        `/api/v1/workspaces/${activeWorkspaceId}/channels/${channelId}/test`,
      );
      appToast.success(data.message ?? t('channels.useChannelsContent.testSuccess'));
      await loadChannels();
    } catch (err: any) {
      const message = err?.response?.data?.detail || t('channels.useChannelsContent.testError');
      appToast.error(message);
    } finally {
      setActionLoadingId(null);
    }
  };

  const handleDelete = async (channelId: string) => {
    if (!activeWorkspaceId) return;
    if (!window.confirm(t('channels.useChannelsContent.confirmDelete'))) {
      return;
    }

    setActionLoadingId(channelId);
    try {
      const { data } = await api.delete(
        `/api/v1/workspaces/${activeWorkspaceId}/channels/${channelId}`,
      );
      appToast.success(data?.message ?? t('channels.useChannelsContent.deleteSuccess'));
      await loadChannels();
    } catch (err: any) {
      const message = err?.response?.data?.detail || t('channels.useChannelsContent.deleteError');
      appToast.error(message);
    } finally {
      setActionLoadingId(null);
    }
  };

  const visibleChannels = useMemo(() => {
    let list = [...channels];

    if (platformFilter) {
      list = list.filter((item) => item.platform === platformFilter);
    }

    if (searchInput.trim()) {
      const q = searchInput.trim().toLowerCase();
      list = list.filter((item) => {
        const username = item.channel_username
          ? `@${item.channel_username}`
          : '';
        return (
          item.channel_name.toLowerCase().includes(q) ||
          item.channel_id.toLowerCase().includes(q) ||
          username.toLowerCase().includes(q)
        );
      });
    }

    if (statusFilter !== 'all') {
      list = list.filter((item) => {
        if (statusFilter === 'connected') return channelIsConnected(item);
        if (statusFilter === 'inactive') return !item.is_active;
        if (statusFilter === 'disconnected')
          return item.status === 'DISCONNECTED';
        if (statusFilter === 'error') return item.status === 'ERROR';
        return true;
      });
    }

    if (sortBy === 'name') {
      list.sort((a, b) => a.channel_name.localeCompare(b.channel_name, 'fa'));
    } else if (sortBy === 'oldest') {
      list.sort(
        (a, b) =>
          new Date(a.connected_at).getTime() -
          new Date(b.connected_at).getTime(),
      );
    } else {
      list.sort(
        (a, b) =>
          new Date(b.connected_at).getTime() -
          new Date(a.connected_at).getTime(),
      );
    }

    return list;
  }, [channels, platformFilter, searchInput, statusFilter, sortBy]);

  const totalPages = Math.max(1, Math.ceil(visibleChannels.length / pageSize));
  const paginatedChannels = visibleChannels.slice(
    pageIndex * pageSize,
    (pageIndex + 1) * pageSize,
  );

  return {
    channels,
    recentPostsByChannel,
    isLoading,
    error,
    actionLoadingId,
    viewMode,
    setViewMode,
    searchInput,
    setSearchInput,
    statusFilter,
    setStatusFilter,
    sortBy,
    setSortBy,
    pageIndex,
    setPageIndex,
    pageSize,
    activeWorkspaceId,
    loadChannels,
    handleTest,
    handleDelete,
    visibleChannels,
    totalPages,
    paginatedChannels,
  };
}
