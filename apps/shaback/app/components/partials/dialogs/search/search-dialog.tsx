'use client';

import { ReactNode, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Search } from 'lucide-react';
import { AdaptiveSheet } from '@/components/common/adaptive-sheet';
import { Input } from '@/components/ui/input';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Skeleton } from '@/components/ui/skeleton';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useTranslation } from '@/hooks/useTranslation';
import { useWorkspaceStore } from '@/store/workspaceStore';
import { useGlobalSearch } from '@/hooks/use-global-search';
import { SearchEmpty } from './search-empty';
import { SearchNoResults } from './search-no-results';
import { SearchResultPost } from './search-result-post';
import { SearchResultChannel } from './search-result-channel';
import { SearchResultMember } from './search-result-member';

type Tab = 'all' | 'posts' | 'channels' | 'members';

export function SearchDialog({ trigger }: { trigger: ReactNode }) {
  const { t } = useTranslation();
  const router = useRouter();
  const { activeWorkspaceId } = useWorkspaceStore();

  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [tab, setTab] = useState<Tab>('all');

  const { data, isLoading, isError, refetch, debouncedQuery } = useGlobalSearch(
    activeWorkspaceId,
    query,
    open,
  );

  const goTo = (path: string) => {
    setOpen(false);
    router.push(path);
  };

  const hasQuery = debouncedQuery.length >= 2;
  const posts = data?.posts ?? [];
  const channels = data?.channels ?? [];
  const members = data?.members ?? [];
  const hasResults = posts.length > 0 || channels.length > 0 || members.length > 0;

  const renderPostsGroup = (limit?: number) => (
    <div className="flex flex-col gap-0.5">
      {posts.slice(0, limit).map((post) => (
        <SearchResultPost
          key={post.id}
          item={post}
          onSelect={(id) => goTo(`/posts/${id}/edit`)}
        />
      ))}
    </div>
  );

  const renderChannelsGroup = (limit?: number) => (
    <div className="flex flex-col gap-0.5">
      {channels.slice(0, limit).map((channel) => (
        <SearchResultChannel
          key={channel.id}
          item={channel}
          onSelect={(id) => goTo(`/channels/${id}`)}
        />
      ))}
    </div>
  );

  const renderMembersGroup = (limit?: number) => (
    <div className="flex flex-col gap-0.5">
      {members.slice(0, limit).map((member) => (
        <SearchResultMember
          key={member.user_id}
          item={member}
          onSelect={() => goTo('/workspace/members')}
        />
      ))}
    </div>
  );

  const renderGroupSection = (
    key: Tab,
    title: string,
    count: number,
    content: ReactNode,
  ) => {
    if (count === 0) return null;
    return (
      <div className="flex flex-col gap-1 pb-2">
        <div className="flex items-center justify-between px-3">
          <span className="text-xs font-medium text-secondary-foreground">{title}</span>
          {count > 3 && (
            <Button
              variant="ghost"
              size="sm"
              className="h-6 text-xs"
              onClick={() => setTab(key)}
            >
              {t('search.show_more')}
            </Button>
          )}
        </div>
        {content}
        <div className="border-b border-border mt-2" />
      </div>
    );
  };

  const renderBody = () => {
    if (!hasQuery) return <SearchEmpty />;

    if (isLoading) {
      return (
        <div className="flex flex-col gap-2 px-3 py-2">
          {Array.from({ length: 5 }).map((_, i) => (
            <Skeleton key={i} className="h-12 w-full" />
          ))}
        </div>
      );
    }

    if (isError) {
      return (
        <div className="flex flex-col items-center text-center py-9 gap-3">
          <span className="text-sm font-medium text-mono">{t('search.error.title')}</span>
          <Button variant="outline" size="sm" onClick={() => refetch()}>
            {t('search.error.retry')}
          </Button>
        </div>
      );
    }

    if (!hasResults) return <SearchNoResults />;

    if (tab === 'all') {
      return (
        <div className="pt-1">
          {renderGroupSection('posts', t('search.groups.posts'), posts.length, renderPostsGroup(3))}
          {renderGroupSection(
            'channels',
            t('search.groups.channels'),
            channels.length,
            renderChannelsGroup(3),
          )}
          {renderGroupSection(
            'members',
            t('search.groups.members'),
            members.length,
            renderMembersGroup(3),
          )}
        </div>
      );
    }

    if (tab === 'posts') return <div className="pt-1">{renderPostsGroup()}</div>;
    if (tab === 'channels') return <div className="pt-1">{renderChannelsGroup()}</div>;
    return <div className="pt-1">{renderMembersGroup()}</div>;
  };

  return (
    <AdaptiveSheet
      trigger={trigger}
      title={t('search.title')}
      desktopClassName="sm:w-[600px]"
      open={open}
      onOpenChange={setOpen}
    >
      <div className="border-b border-border px-4 py-3">
        <div className="relative">
          <Search className="absolute top-1/2 -translate-y-1/2 size-4 start-3" />
          <Input
            type="text"
            name="query"
            value={query}
            className="ps-9"
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t('search.placeholder')}
            autoFocus
          />
        </div>
      </div>
      <div className="grow overflow-hidden p-0 pb-5">
        <Tabs value={tab} onValueChange={(value) => setTab(value as Tab)}>
          <TabsList className="px-5 mb-2.5" variant="line">
            <TabsTrigger value="all">{t('search.tabs.all')}</TabsTrigger>
            <TabsTrigger value="posts">{t('search.tabs.posts')}</TabsTrigger>
            <TabsTrigger value="channels">{t('search.tabs.channels')}</TabsTrigger>
            <TabsTrigger value="members">{t('search.tabs.members')}</TabsTrigger>
          </TabsList>
          <ScrollArea className="h-[480px]">
            <TabsContent value={tab}>{renderBody()}</TabsContent>
          </ScrollArea>
        </Tabs>
      </div>
    </AdaptiveSheet>
  );
}
