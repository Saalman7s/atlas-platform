'use client';

import { Fragment, useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useTranslation } from 'react-i18next';
import type { TFunction } from 'i18next';
import {
  Toolbar,
  ToolbarActions,
  ToolbarDescription,
  ToolbarHeading,
  ToolbarPageTitle,
} from '@/app/components/partials/common/toolbar';
import { useWorkspaceStore } from '@/store/workspaceStore';
import type { Channel, PostDetailResponse } from '@/types';
import {
  BadgeCheck,
  CalendarDays,
  Eye,
  Pencil,
  RefreshCw,
  Send,
  Wifi,
  WifiOff,
  XCircle,
} from 'lucide-react';
import { api } from '@/lib/axios';
import { toAbsoluteUrl } from '@/lib/helpers';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { appToast } from '@/components/common/app-toast';
import { Container } from '@/components/common/container';
import {
  getPlatformLabels,
  platformHeaderClass,
  platformLogos,
} from '@/app/(protected)/channels/content';
import { ChannelPostCard } from './components/channel-post-card';

interface EitaaChannelStats {
  title: string;
  description: string;
  followers: number;
  photos_count: number;
  videos_count: number;
  files_count: number;
  photo_url?: string;
  photo_available?: boolean;
}

const formatDate = (value?: string | null) => {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleDateString('fa-IR');
};

const statusBadge = (channel: Channel, t: TFunction) => {
  if (!channel.is_active)
    return { variant: 'secondary' as const, label: t('channels.detailPage.status.inactive') };
  if (channel.status === 'ERROR')
    return { variant: 'destructive' as const, label: t('channels.detailPage.status.error') };
  if (channel.status === 'DISCONNECTED')
    return { variant: 'secondary' as const, label: t('channels.detailPage.status.disconnected') };
  return { variant: 'success' as const, label: t('channels.detailPage.status.connected') };
};

const channelIsConnected = (channel: Channel) =>
  channel.is_active && channel.status === 'ACTIVE';

const formatCount = (n: number): string => {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`;
  if (n >= 1_000) return `${(n / 1_000).toFixed(1)}K`;
  return n.toLocaleString('fa-IR');
};

const PAGE_SIZE = 10;

export default function ChannelDetailsPage() {
  const { t } = useTranslation();
  const params = useParams();
  const channelId = params?.channelId as string;
  const activeWorkspaceId = useWorkspaceStore(
    (state) => state.activeWorkspaceId,
  );
  const fetchWorkspaces = useWorkspaceStore((state) => state.fetchWorkspaces);

  const [channel, setChannel] = useState<Channel | null>(null);
  const [stats, setStats] = useState<EitaaChannelStats | null>(null);
  const [posts, setPosts] = useState<PostDetailResponse[]>([]);
  const [postPage, setPostPage] = useState(1);
  const [hasMorePosts, setHasMorePosts] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [isLoadingPosts, setIsLoadingPosts] = useState(false);
  const [isTesting, setIsTesting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchWorkspaces();
  }, [fetchWorkspaces]);

  const loadPosts = useCallback(
    async (page = 1) => {
      if (!activeWorkspaceId || !channelId) return;
      setIsLoadingPosts(true);
      try {
        const { data } = await api.get<PostDetailResponse[]>(
          `/api/v1/workspaces/${activeWorkspaceId}/posts/`,
          {
            params: {
              channel_id: channelId,
              skip: (page - 1) * PAGE_SIZE,
              limit: PAGE_SIZE + 1,
            },
          },
        );
        const items = data ?? [];
        const hasMore = items.length > PAGE_SIZE;
        const pageItems = hasMore ? items.slice(0, PAGE_SIZE) : items;
        setPosts((prev) => (page === 1 ? pageItems : [...prev, ...pageItems]));
        setHasMorePosts(hasMore);
        setPostPage(page);
      } catch {
        // silently ignore
      } finally {
        setIsLoadingPosts(false);
      }
    },
    [activeWorkspaceId, channelId],
  );

  const loadChannel = useCallback(async () => {
    if (!activeWorkspaceId || !channelId) return;
    setIsLoading(true);
    setError(null);
    try {
      // 1. Fetch channel info — release loading spinner immediately after
      const { data } = await api.get<Channel>(
        `/api/v1/workspaces/${activeWorkspaceId}/channels/${channelId}`,
      );
      setChannel(data);
    } catch (err: any) {
      setError(err?.response?.data?.detail || t('channels.detailPage.fetchError'));
      return;
    } finally {
      setIsLoading(false); // Page renders immediately with channel info
    }

    // 2. Load posts with current DB analytics (fast, shows something right away)
    await loadPosts(1);

    // 3. Scrape Eitaa for fresh stats + update PostAnalytics in DB (may be slow)
    try {
      const { data: statsData } = await api.get<EitaaChannelStats>(
        `/api/v1/workspaces/${activeWorkspaceId}/channels/${channelId}/stats`,
      );
      setStats(statsData);
      // 4. Reload posts with fresh view counts from updated analytics
      await loadPosts(1);
    } catch {
      // Eitaa scraping failed — page already showing with posts, just no stats
    }
  }, [activeWorkspaceId, channelId, loadPosts, t]);

  useEffect(() => {
    loadChannel();
  }, [loadChannel]);

  const handleTest = async () => {
    if (!activeWorkspaceId || !channelId) return;
    setIsTesting(true);
    try {
      const { data } = await api.post(
        `/api/v1/workspaces/${activeWorkspaceId}/channels/${channelId}/test`,
      );
      appToast.success(data?.message ?? t('channels.detailPage.testSuccess'));
      await loadChannel();
    } catch (err: any) {
      appToast.error(err?.response?.data?.detail || t('channels.detailPage.testError'));
    } finally {
      setIsTesting(false);
    }
  };

  const handleSyncViews = async (postId: string) => {
    if (!activeWorkspaceId) return;
    try {
      const { data } = await api.post(
        `/api/v1/workspaces/${activeWorkspaceId}/posts/${postId}/sync-views`,
      );
      appToast.success(data?.message ?? t('channels.detailPage.syncViewsSuccess'));
      await loadPosts(1);
    } catch (err: any) {
      appToast.error(
        err?.response?.data?.detail || t('channels.detailPage.syncViewsError'),
      );
    }
  };

  if (isLoading) {
    return (
      <Container>
        <div className="py-16 text-center text-sm text-muted-foreground">
          {t('channels.detailPage.loading')}
        </div>
      </Container>
    );
  }

  if (error || !channel) {
    return (
      <Container>
        <div className="py-16 text-center text-sm text-destructive">
          {error ?? t('channels.detailPage.notFound')}
        </div>
      </Container>
    );
  }

  const logo = platformLogos[channel.platform] ?? 'telegram.svg';
  const platformLabel = getPlatformLabels(t)[channel.platform] ?? channel.platform;
  const headerGradient =
    platformHeaderClass[channel.platform] ?? 'from-slate-500/90 to-zinc-700/90';
  const badge = statusBadge(channel, t);
  const connected = channelIsConnected(channel);
  const displayName =
    stats?.title && stats.title !== channel.channel_name
      ? stats.title
      : channel.channel_name;
  const username = channel.channel_username || channel.channel_id;

  // Always use the logo stored in DB (set during connect/test).
  // Stats scraping only updates follower/post counts — not the logo.
  const avatarSrc = channel.logo_url;

  return (
    <Fragment>
      <Container>
        <Toolbar>
          <ToolbarHeading>
            <ToolbarPageTitle text={displayName} />
            <ToolbarDescription>
              {platformLabel} — {username}
            </ToolbarDescription>
          </ToolbarHeading>
          <ToolbarActions>
            <Button asChild variant="outline">
              <Link href="/channels/all">{t('channels.detailPage.back')}</Link>
            </Button>
            <Button asChild variant="outline">
              <Link href={`/posts/create?channel=${channelId}`}>
                <Send className="size-4" />
                {t('channels.detailPage.sendPost')}
              </Link>
            </Button>
            <Button asChild variant="primary">
              <Link href={`/channels/${channelId}/edit`}>
                <Pencil className="size-4" />
                {t('channels.detailPage.edit')}
              </Link>
            </Button>
          </ToolbarActions>
        </Toolbar>
      </Container>

      <Container>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 lg:gap-7.5">
          {/* ستون چپ — اطلاعات کانال سبک ایتا */}
          <div className="lg:col-span-1">
            <Card className="overflow-hidden border-0 shadow-sm shadow-black/8">
              {/* هدر گرادیان پلتفرم */}
              <div
                className={`relative h-24 bg-gradient-to-l ${headerGradient}`}
              >
                <img
                  src={toAbsoluteUrl(`/media/brand-logos/${logo}`)}
                  alt={platformLabel}
                  className="absolute end-4 top-4 size-8 rounded-lg bg-white/90 p-1 object-contain"
                />
              </div>

              {/* آواتار + نام + شناسه */}
              <div className="-mt-10 px-5 pb-5">
                <Avatar className="mb-3 size-20 border-4 border-background shadow-sm rounded-full overflow-hidden">
                  {avatarSrc && (
                    <AvatarImage
                      src={avatarSrc}
                      alt={displayName}
                      className="object-cover w-full h-full"
                    />
                  )}
                  <AvatarFallback className="rounded-full p-2 bg-white dark:bg-card">
                    <img
                      src={toAbsoluteUrl(`/media/brand-logos/${logo}`)}
                      alt={platformLabel}
                      className="w-full h-full object-contain"
                    />
                  </AvatarFallback>
                </Avatar>

                <div className="mb-1 flex items-center gap-1.5 min-w-0">
                  <h2 className="text-base font-semibold text-mono truncate min-w-0">
                    {displayName}
                  </h2>
                  {connected && (
                    <BadgeCheck className="size-4 shrink-0 text-primary" />
                  )}
                </div>
                <div className="mb-4 text-sm text-muted-foreground" dir="ltr">
                  {username}
                </div>

                {/* آمار کانال */}
                <div className="mb-4 grid grid-cols-3 gap-2">
                  {[
                    {
                      label: t('channels.detailPage.stats.followers'),
                      value: stats ? formatCount(stats.followers) : '—',
                    },
                    {
                      label: t('channels.detailPage.stats.photos'),
                      value: stats ? formatCount(stats.photos_count) : '—',
                    },
                    {
                      label: t('channels.detailPage.stats.videos'),
                      value: stats ? formatCount(stats.videos_count) : '—',
                    },
                  ].map(({ label, value }) => (
                    <div
                      key={label}
                      className="rounded-lg border border-border/60 px-1 py-2.5 text-center"
                    >
                      <div className="text-sm font-bold text-foreground">
                        {value}
                      </div>
                      <div className="mt-0.5 text-[10px] text-muted-foreground">
                        {label}
                      </div>
                    </div>
                  ))}
                </div>

                {/* توضیحات */}
                {stats?.description && (
                  <p className="mb-4 whitespace-pre-line border-t border-border/50 pt-4 text-sm leading-relaxed text-muted-foreground">
                    {stats.description}
                  </p>
                )}

                {/* دکمه‌های عملیات */}
                <div className="flex flex-col gap-2">
                  <Button asChild variant="primary" className="w-full">
                    <Link href={`/channels/${channelId}/edit`}>
                      <Pencil className="size-4" />
                      {t('channels.detailPage.editChannel')}
                    </Link>
                  </Button>
                  <Button
                    variant="outline"
                    className="w-full"
                    onClick={handleTest}
                    disabled={isTesting}
                  >
                    <RefreshCw
                      className={`size-4 ${isTesting ? 'animate-spin' : ''}`}
                    />
                    {isTesting ? t('channels.detailPage.testing') : t('channels.detailPage.testConnection')}
                  </Button>
                </div>
              </div>

              {/* وضعیت اتصال */}
              <div className="space-y-2.5 border-t border-border px-5 py-4">
                <div className="flex items-center justify-between text-sm">
                  <span className="flex items-center gap-1.5 text-muted-foreground">
                    {connected ? (
                      <Wifi className="size-3.5 text-green-600" />
                    ) : channel.status === 'ERROR' ? (
                      <XCircle className="size-3.5 text-destructive" />
                    ) : (
                      <WifiOff className="size-3.5 text-muted-foreground" />
                    )}
                    {t('channels.detailPage.connectionStatus')}
                  </span>
                  <Badge
                    variant={badge.variant}
                    appearance="light"
                    className="text-[10px]"
                  >
                    {badge.label}
                  </Badge>
                </div>
                <div className="flex items-center justify-between text-sm">
                  <span className="flex items-center gap-1.5 text-muted-foreground">
                    <CalendarDays className="size-3.5" />
                    {t('channels.detailPage.connectedDate')}
                  </span>
                  <span className="text-foreground">
                    {formatDate(channel.connected_at?.toString())}
                  </span>
                </div>
                <div className="flex items-center justify-between text-sm">
                  <span className="flex items-center gap-1.5 text-muted-foreground">
                    <Eye className="size-3.5" />
                    {t('channels.detailPage.lastSync')}
                  </span>
                  <span className="text-foreground">
                    {formatDate(channel.last_sync_at?.toString())}
                  </span>
                </div>
              </div>
            </Card>
          </div>

          {/* ستون راست — فید پست‌ها */}
          <div className="lg:col-span-2 space-y-5">
            <h3 className="text-base font-medium text-mono">
              {t('channels.detailPage.recentPostsTitle')}
            </h3>

            {posts.length === 0 && !isLoadingPosts ? (
              <Card>
                <CardContent className="py-10 text-center text-sm text-muted-foreground">
                  {t('channels.detailPage.noPosts')}
                </CardContent>
              </Card>
            ) : (
              <div className="space-y-5">
                {posts.map((post) => (
                  <ChannelPostCard
                    key={post.id}
                    post={post}
                    onSyncViews={handleSyncViews}
                  />
                ))}

                {isLoadingPosts && (
                  <div className="py-4 text-center text-sm text-muted-foreground">
                    {t('channels.detailPage.loadingMore')}
                  </div>
                )}

                {hasMorePosts && !isLoadingPosts && (
                  <div className="flex justify-center">
                    <Button
                      mode="link"
                      underlined="dashed"
                      variant="mono"
                      onClick={() => loadPosts(postPage + 1)}
                    >
                      {t('channels.detailPage.showMore')}
                    </Button>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </Container>
    </Fragment>
  );
}
