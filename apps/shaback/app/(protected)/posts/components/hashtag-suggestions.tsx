'use client';

import { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Flame, History, LoaderCircleIcon, Sparkles, Users } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Switch } from '@/components/ui/switch';
import { api } from '@/lib/axios';
import type { Channel } from '@/types';
import { deriveHashtagFromName, type CategoryOption } from './post-form-shared';

const TRENDING_TOGGLE_STORAGE_KEY = 'shaback:posts:eitaa-trending-hashtags-enabled';

interface HashtagSuggestionResponse {
  tag: string;
  usage_count: number;
}

interface TrendingHashtag {
  tag: string;
  count: number;
}

interface ChannelGroupSummary {
  id: string;
  base_hashtags: string[];
  channels: { id: string }[];
}

export interface HashtagSuggestionsProps {
  activeWorkspaceId: string;
  channels: Channel[];
  selectedChannelIds: string[];
  categories: CategoryOption[];
  selectedCategoryId?: string;
  onAdd: (tag: string) => void;
}

function SuggestionRow({
  icon,
  label,
  children,
}: {
  icon: React.ReactNode;
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div className="grid gap-1.5">
      <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
        {icon}
        {label}
      </span>
      <div className="flex flex-wrap gap-1.5">{children}</div>
    </div>
  );
}

export function HashtagSuggestions({
  activeWorkspaceId,
  channels,
  selectedChannelIds,
  categories,
  selectedCategoryId,
  onAdd,
}: HashtagSuggestionsProps) {
  const { t } = useTranslation();
  const [ownSuggestions, setOwnSuggestions] = useState<HashtagSuggestionResponse[]>([]);
  const [channelGroups, setChannelGroups] = useState<ChannelGroupSummary[]>([]);
  const [trendingEnabled, setTrendingEnabled] = useState(false);
  const [trending, setTrending] = useState<TrendingHashtag[]>([]);
  const [trendingLoading, setTrendingLoading] = useState(false);
  const [trendingLoaded, setTrendingLoaded] = useState(false);

  useEffect(() => {
    try {
      setTrendingEnabled(localStorage.getItem(TRENDING_TOGGLE_STORAGE_KEY) === '1');
    } catch {
      // localStorage may be unavailable (private mode) — default off is fine
    }
  }, []);

  useEffect(() => {
    if (!activeWorkspaceId) return;
    api
      .get<HashtagSuggestionResponse[]>(
        `/api/v1/workspaces/${activeWorkspaceId}/posts/hashtags/suggestions`,
      )
      .then((res) => setOwnSuggestions(Array.isArray(res.data) ? res.data : []))
      .catch(() => setOwnSuggestions([]));
    api
      .get<ChannelGroupSummary[]>(`/api/v1/workspaces/${activeWorkspaceId}/channel-groups/`)
      .then((res) => setChannelGroups(Array.isArray(res.data) ? res.data : []))
      .catch(() => setChannelGroups([]));
  }, [activeWorkspaceId]);

  const loadTrending = () => {
    if (trendingLoaded || trendingLoading) return;
    setTrendingLoading(true);
    api
      .get<TrendingHashtag[]>('/api/v1/channels/eitaa/trending-hashtags')
      .then((res) => setTrending(Array.isArray(res.data) ? res.data : []))
      .catch(() => setTrending([]))
      .finally(() => {
        setTrendingLoading(false);
        setTrendingLoaded(true);
      });
  };

  useEffect(() => {
    if (trendingEnabled) loadTrending();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [trendingEnabled]);

  const handleTrendingToggle = (checked: boolean) => {
    setTrendingEnabled(checked);
    try {
      localStorage.setItem(TRENDING_TOGGLE_STORAGE_KEY, checked ? '1' : '0');
    } catch {
      // best-effort persistence only
    }
  };

  const derivedFromSelection = useMemo(() => {
    const names: string[] = [];
    channels
      .filter((ch) => selectedChannelIds.includes(ch.id))
      .forEach((ch) => names.push(ch.channel_name));
    if (selectedCategoryId && selectedCategoryId !== 'none') {
      const category = categories.find((c) => c.id === selectedCategoryId);
      if (category) names.push(category.name);
    }
    const tags = names
      .map((name) => deriveHashtagFromName(name))
      .filter((tag): tag is string => Boolean(tag));
    return Array.from(new Set(tags));
  }, [channels, selectedChannelIds, categories, selectedCategoryId]);

  const groupBaseHashtags = useMemo(() => {
    const tags = channelGroups
      .filter((group) => group.channels.some((ch) => selectedChannelIds.includes(ch.id)))
      .flatMap((group) => group.base_hashtags || []);
    return Array.from(new Set(tags));
  }, [channelGroups, selectedChannelIds]);

  const hasAnyOwnSuggestions =
    ownSuggestions.length > 0 || derivedFromSelection.length > 0 || groupBaseHashtags.length > 0;

  return (
    <div className="grid gap-3">
      {hasAnyOwnSuggestions && (
        <div className="grid gap-2.5 rounded-lg border p-3">
          <span className="flex items-center gap-1.5 text-xs font-medium">
            <Sparkles className="size-3.5 text-primary" />
            {t('posts.hashtagSuggestions.title')}
          </span>

          {ownSuggestions.length > 0 && (
            <SuggestionRow
              icon={<History className="size-3.5" />}
              label={t('posts.hashtagSuggestions.ownLabel')}
            >
              {ownSuggestions.map((s) => (
                <Badge
                  key={s.tag}
                  variant="secondary"
                  appearance="light"
                  className="cursor-pointer"
                  onClick={() => onAdd(s.tag)}
                >
                  #{s.tag}
                </Badge>
              ))}
            </SuggestionRow>
          )}

          {derivedFromSelection.length > 0 && (
            <SuggestionRow
              icon={<Sparkles className="size-3.5" />}
              label={t('posts.hashtagSuggestions.derivedLabel')}
            >
              {derivedFromSelection.map((tag) => (
                <Badge
                  key={tag}
                  variant="info"
                  appearance="light"
                  className="cursor-pointer"
                  onClick={() => onAdd(tag)}
                >
                  #{tag}
                </Badge>
              ))}
            </SuggestionRow>
          )}

          {groupBaseHashtags.length > 0 && (
            <SuggestionRow
              icon={<Users className="size-3.5" />}
              label={t('posts.hashtagSuggestions.groupLabel')}
            >
              {groupBaseHashtags.map((tag) => (
                <Badge
                  key={tag}
                  variant="success"
                  appearance="light"
                  className="cursor-pointer"
                  onClick={() => onAdd(tag)}
                >
                  #{tag}
                </Badge>
              ))}
            </SuggestionRow>
          )}
        </div>
      )}

      {/* بخش جدا برای روند داغ ایتا — عمداً از پیشنهادهای خود کاربر مجزاست
          و هرگز به‌صورت خودکار درج نمی‌شود (تصمیم محصولی در
          docs/integrations/eitaa/API_REFERENCE.md). */}
      <div className="grid gap-2 rounded-lg border border-dashed p-3">
        <div className="flex items-center justify-between gap-2">
          <span className="flex items-center gap-1.5 text-xs font-medium">
            <Flame className="size-3.5 text-orange-500" />
            {t('posts.hashtagSuggestions.trendingTitle')}
          </span>
          <Switch checked={trendingEnabled} onCheckedChange={handleTrendingToggle} />
        </div>
        <p className="text-[11px] text-muted-foreground">
          {t('posts.hashtagSuggestions.trendingHint')}
        </p>
        {trendingEnabled && (
          <>
            {trendingLoading && (
              <LoaderCircleIcon className="size-4 animate-spin text-muted-foreground" />
            )}
            {!trendingLoading && trendingLoaded && trending.length === 0 && (
              <span className="text-xs text-muted-foreground">
                {t('posts.hashtagSuggestions.trendingEmpty')}
              </span>
            )}
            {!trendingLoading && trending.length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {trending.map((item) => {
                  // eitaa_scrape.get_trending_hashtags() returns the raw scraped
                  // text, which already includes the leading '#' — unlike our own
                  // Hashtag.tag column, which is always stored without it.
                  const cleanTag = item.tag.replace(/^#/, '');
                  return (
                    <Badge
                      key={item.tag}
                      variant="warning"
                      appearance="outline"
                      className="cursor-pointer"
                      onClick={() => onAdd(cleanTag)}
                      title={t('posts.hashtagSuggestions.trendingCount', { count: item.count })}
                    >
                      #{cleanTag}
                    </Badge>
                  );
                })}
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
