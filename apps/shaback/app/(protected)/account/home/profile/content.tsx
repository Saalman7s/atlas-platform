'use client';

import { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import DateObject from 'react-date-object';
import persian from 'react-date-object/calendars/persian';
import { useAuthStore } from '@/store/authStore';
import { useWorkspaceStore } from '@/store/workspaceStore';
import type { Channel, ChannelPlatform, PostDetailResponse, Team } from '@/types';
import { api } from '@/lib/axios';
import {
  About,
  Channels,
  ConnectedPlatforms,
  Contributions,
  Contributors,
  MediaUploads,
  RecentUploads,
  Tags,
  Teams,
} from './components';
import { getShamsiMonths } from './components/constants';

// ── Helpers ───────────────────────────────────────────────────────────────────

function getLastJalaliMonths(n: number, shamsiMonths: string[]): Array<{ year: number; month: number; label: string }> {
  const now = new DateObject({ calendar: persian });
  const currentMonth = now.month.number;
  const currentYear = now.year;
  const result = [];
  for (let i = n - 1; i >= 0; i--) {
    let month = currentMonth - i;
    let year = currentYear;
    while (month <= 0) { month += 12; year--; }
    result.push({ year, month, label: shamsiMonths[month - 1] });
  }
  return result;
}

function postsPerJalaliMonth(posts: PostDetailResponse[], shamsiMonths: string[]): { labels: string[]; counts: number[] } {
  const months = getLastJalaliMonths(12, shamsiMonths);
  const countMap = new Map<string, number>();
  for (const m of months) countMap.set(`${m.year}-${m.month}`, 0);
  for (const post of posts) {
    if (!post.published_at) continue;
    const d = new DateObject({ date: new Date(post.published_at), calendar: persian });
    const key = `${d.year}-${d.month.number}`;
    if (countMap.has(key)) countMap.set(key, (countMap.get(key) ?? 0) + 1);
  }
  return {
    labels: months.map((m) => m.label),
    counts: months.map((m) => countMap.get(`${m.year}-${m.month}`) ?? 0),
  };
}

function postsPerPlatform(
  posts: PostDetailResponse[],
  channels: Channel[],
): Array<{ platform: ChannelPlatform; count: number }> {
  const channelPlatformMap = new Map<string, ChannelPlatform>();
  for (const ch of channels) channelPlatformMap.set(ch.id, ch.platform);

  const map = new Map<ChannelPlatform, number>();
  for (const post of posts) {
    // Use post.status for the overall published check (pc.platform may be null from backend)
    // Platform comes from channelPlatformMap since PostChannel has no platform column
    if (post.status !== 'PUBLISHED') continue;
    for (const pc of post.post_channels ?? []) {
      const platform = (pc.platform as ChannelPlatform) || channelPlatformMap.get(pc.channel_id);
      if (platform) map.set(platform, (map.get(platform) ?? 0) + 1);
    }
  }
  return Array.from(map.entries()).map(([platform, count]) => ({ platform, count }));
}

// ── Main Content ──────────────────────────────────────────────────────────────

export function ProfileDefaultContent() {
  const { t } = useTranslation();
  const { user } = useAuthStore();
  const { activeWorkspaceId, fetchWorkspaces } = useWorkspaceStore();

  const [channels, setChannels] = useState<Channel[]>([]);
  const [teams, setTeams] = useState<Team[]>([]);
  const [posts, setPosts] = useState<PostDetailResponse[]>([]);

  useEffect(() => { fetchWorkspaces(); }, [fetchWorkspaces]);

  useEffect(() => {
    if (!activeWorkspaceId) return;
    Promise.all([
      api.get<Channel[]>(`/api/v1/workspaces/${activeWorkspaceId}/channels`),
      api.get<Team[]>(`/api/v1/workspaces/${activeWorkspaceId}/teams`),
      api.get<PostDetailResponse[]>(
        `/api/v1/workspaces/${activeWorkspaceId}/posts?limit=100`,
      ),
    ])
      .then(([ch, tm, po]) => {
        setChannels(ch.data ?? []);
        setTeams(tm.data ?? []);
        setPosts(Array.isArray(po.data) ? po.data : []);
      })
      .catch(() => {});
  }, [activeWorkspaceId]);

  const shamsiMonths = useMemo(() => getShamsiMonths(t), [t]);
  const { labels: monthLabels, counts: monthCounts } = postsPerJalaliMonth(posts, shamsiMonths);
  const platformCounts = postsPerPlatform(posts, channels);

  return (
    <div className="grid grid-cols-1 xl:grid-cols-3 gap-5 lg:gap-7.5">

      {/* ── Left Column ── */}
      <div className="col-span-1">
        <div className="grid gap-5 lg:gap-7.5">
          <ConnectedPlatforms channels={channels} />
          <About user={user} />
          <Channels channels={channels} />
          <Tags />
          <RecentUploads />
        </div>
      </div>

      {/* ── Right Column ── */}
      <div className="col-span-2">
        <div className="flex flex-col gap-5 lg:gap-7.5">
          <MediaUploads monthLabels={monthLabels} monthCounts={monthCounts} />
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 lg:gap-7.5">
            <Contributors />
            <Contributions platformCounts={platformCounts} />
          </div>
          <Teams teams={teams} workspaceId={activeWorkspaceId} />
        </div>
      </div>

    </div>
  );
}
