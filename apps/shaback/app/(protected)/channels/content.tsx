'use client';

import { useTranslation } from 'react-i18next';
import { CardAddNewRow } from '@/app/components/partials/cards';
import type { ChannelPlatform } from '@/types';
import { useChannelsContent } from './components/use-channels-content';
import {
  getPlatformLabels,
  platformHeaderClass,
  platformLogos,
} from './components/channels-content-shared';
import { ChannelsList } from './components/channels-list';
import { ChannelsToolbar } from './components/channels-toolbar';
import { ChannelsPagination } from './components/channels-pagination';

export { getPlatformLabels, platformLogos, platformHeaderClass };

interface ChannelsContentProps {
  platform?: ChannelPlatform;
  connectPath?: string;
  connectTitle?: string;
  connectSubtitle?: string;
  hideConnectCard?: boolean;
}

export function ChannelsContent({
  platform,
  connectPath = '/channels/connect',
  connectTitle,
  connectSubtitle,
  hideConnectCard = false,
}: ChannelsContentProps) {
  const { t } = useTranslation();
  const resolvedConnectTitle = connectTitle ?? t('channels.content.defaultConnectTitle');
  const resolvedConnectSubtitle = connectSubtitle ?? t('channels.content.defaultConnectSubtitle');
  const {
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
    visibleChannels,
    totalPages,
    paginatedChannels,
  } = useChannelsContent({ platform });

  return (
    <div className="flex flex-col gap-5 lg:gap-7.5">
      {!hideConnectCard && (
        <CardAddNewRow
          path={connectPath}
          size="size-10"
          iconSize="text-xl"
          title={resolvedConnectTitle}
          subTitle={resolvedConnectSubtitle}
        />
      )}

      <ChannelsToolbar
        visibleCount={visibleChannels.length}
        sortBy={sortBy}
        onSortByChange={setSortBy}
        searchInput={searchInput}
        onSearchInputChange={setSearchInput}
        statusFilter={statusFilter}
        onStatusFilterChange={setStatusFilter}
        onApplyFilter={loadChannels}
        viewMode={viewMode}
        onViewModeChange={setViewMode}
      />

      <ChannelsList
        activeWorkspaceId={activeWorkspaceId}
        isLoading={isLoading}
        error={error}
        channels={channels}
        visibleChannels={visibleChannels}
        paginatedChannels={paginatedChannels}
        viewMode={viewMode}
        connectPath={connectPath}
        recentPostsByChannel={recentPostsByChannel}
        actionLoadingId={actionLoadingId}
        onTest={handleTest}
      />

      {/* صفحه‌بندی */}
      {visibleChannels.length > pageSize && (
        <ChannelsPagination
          pageIndex={pageIndex}
          totalPages={totalPages}
          onPageIndexChange={setPageIndex}
        />
      )}
    </div>
  );
}
