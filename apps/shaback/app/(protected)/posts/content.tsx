'use client';

import { Card, CardContent, CardFooter } from '@/components/ui/card';
import { PostsFilterBar } from './components/posts-filter-bar';
import { PostsListBody } from './components/posts-list-body';
import { PostsPaginationFooter } from './components/posts-pagination-footer';
import { usePostsList } from './components/use-posts-list';

export interface PostsContentProps {
  /** When set, locks the status filter and enables date/channel/category filters */
  fixedStatus?: 'SCHEDULED' | 'DRAFT';
}

export function PostsContent({ fixedStatus }: PostsContentProps = {}) {
  const {
    activeWorkspaceId,
    categories,
    channelNameById,
    channelPlatformById,
    channelLogoById,
    authorAvatar,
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
    handleApplyFilters,
    handleSortChange,
    handleHashtagClick,
    handleClearHashtag,
  } = usePostsList(fixedStatus);

  return (
    <div className="grid gap-6 lg:gap-7.5">
      <PostsFilterBar
        resultCount={sortedPosts.length}
        fixedStatus={fixedStatus}
        sort={filters.sort}
        onSortChange={handleSortChange}
        searchInput={filters.searchInput}
        onSearchInputChange={(value) =>
          setFilters((prev) => ({ ...prev, searchInput: value }))
        }
        onApplyFilters={handleApplyFilters}
        status={filters.status}
        onStatusChange={(value) =>
          setFilters((prev) => ({ ...prev, status: value }))
        }
        categories={categories}
        categoryId={filters.categoryId}
        onCategoryChange={(value) =>
          setFilters((prev) => ({ ...prev, categoryId: value }))
        }
        hashtag={filters.hashtag}
        onClearHashtag={handleClearHashtag}
        viewMode={viewMode}
        onViewModeChange={setViewMode}
      />

      {/* محتوای پست‌ها */}
      <Card>
        <CardContent className="pt-6">
          <PostsListBody
            activeWorkspaceId={activeWorkspaceId}
            isLoading={isLoading}
            error={error}
            sortedPosts={sortedPosts}
            viewMode={viewMode}
            authorAvatar={authorAvatar}
            channelNameById={channelNameById}
            channelPlatformById={channelPlatformById}
            channelLogoById={channelLogoById}
            onHashtagClick={handleHashtagClick}
          />
        </CardContent>

        <CardFooter className="flex flex-wrap items-center justify-between gap-3">
          <PostsPaginationFooter
            pageIndex={pageIndex}
            pageSize={pageSize}
            onPageSizeChange={(size) => {
              setPageSize(size);
              setPageIndex(0);
            }}
            hasNextPage={hasNextPage}
            isLoading={isLoading}
            onPrevPage={() => setPageIndex((prev) => Math.max(0, prev - 1))}
            onNextPage={() => setPageIndex((prev) => prev + 1)}
          />
        </CardFooter>
      </Card>
    </div>
  );
}
