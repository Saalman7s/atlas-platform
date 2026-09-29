'use client';

import { api } from '@/lib/axios';
import { useWorkspaceStore } from '@/store/workspaceStore';
import type { Channel, PostDetailResponse, WorkspaceStatsSummary } from '@/types';
import DateObject from 'react-date-object';
import persian from 'react-date-object/calendars/persian';
import { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  ChannelStats,
  ChannelViewsSummary,
  EarningsChart,
  EntryCallout,
  Highlights,
  TeamMeeting,
  Teams,
} from './components';
import { getShamsiMonths } from '@/app/(protected)/account/home/profile/components/constants';

function getLastJalaliMonths(n: number, shamsiMonths: string[]) {
  const now = new DateObject({ calendar: persian });
  const currentMonth = now.month.number;
  const currentYear = now.year;
  const result: Array<{ year: number; month: number; label: string }> = [];
  for (let i = n - 1; i >= 0; i--) {
    let month = currentMonth - i;
    let year = currentYear;
    while (month <= 0) {
      month += 12;
      year--;
    }
    result.push({ year, month, label: shamsiMonths[month - 1] });
  }
  return result;
}

export function MainLightSidebarContent() {
  const { t } = useTranslation();
  const { activeWorkspaceId, fetchWorkspaces, isLoaded } = useWorkspaceStore();
  const [channels, setChannels] = useState<Channel[]>([]);
  const [posts, setPosts] = useState<PostDetailResponse[]>([]);
  const [statsSummary, setStatsSummary] = useState<WorkspaceStatsSummary | null>(null);

  useEffect(() => {
    if (!isLoaded) fetchWorkspaces();
  }, [isLoaded, fetchWorkspaces]);

  useEffect(() => {
    if (!activeWorkspaceId) return;
    const fetchData = async () => {
      try {
        const [channelsRes, postsRes, statsRes] = await Promise.all([
          api.get<Channel[]>(`/api/v1/workspaces/${activeWorkspaceId}/channels`),
          api.get<PostDetailResponse[]>(
            `/api/v1/workspaces/${activeWorkspaceId}/posts?limit=100`
          ),
          api.get<WorkspaceStatsSummary>(
            `/api/v1/workspaces/${activeWorkspaceId}/stats/summary`
          ),
        ]);
        setChannels(channelsRes.data ?? []);
        setPosts(Array.isArray(postsRes.data) ? postsRes.data : []);
        setStatsSummary(statsRes.data ?? null);
      } catch {
        // silently ignore fetch errors
      }
    };
    fetchData();
  }, [activeWorkspaceId]);

  const channelCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const ch of channels) {
      counts[ch.platform] = (counts[ch.platform] ?? 0) + 1;
    }
    return counts;
  }, [channels]);

  const shamsiMonths = useMemo(() => getShamsiMonths(t), [t]);

  const monthData = useMemo(() => {
    const months = getLastJalaliMonths(12, shamsiMonths);
    const counts = Array(12).fill(0) as number[];
    for (const post of posts) {
      if (post.status === 'PUBLISHED' && post.published_at) {
        const d = new DateObject({ date: new Date(post.published_at), calendar: persian });
        const idx = months.findIndex(
          (m) => m.year === d.year && m.month === d.month.number
        );
        if (idx !== -1) counts[idx]++;
      }
    }
    return { labels: months.map((m) => m.label), counts };
  }, [posts, shamsiMonths]);

  const scheduledMonthData = useMemo(() => {
    const months = getLastJalaliMonths(12, shamsiMonths);
    const counts = Array(12).fill(0) as number[];
    for (const post of posts) {
      if (post.status === 'SCHEDULED' && post.scheduled_at) {
        const d = new DateObject({ date: new Date(post.scheduled_at), calendar: persian });
        const idx = months.findIndex(
          (m) => m.year === d.year && m.month === d.month.number
        );
        if (idx !== -1) counts[idx]++;
      }
    }
    return { labels: months.map((m) => m.label), counts };
  }, [posts, shamsiMonths]);

  const postStats = useMemo(() => {
    const todayStr = new Date().toISOString().slice(0, 10);
    let published = 0, scheduled = 0, draft = 0, sentToday = 0;
    for (const post of posts) {
      if (post.status === 'PUBLISHED') {
        published++;
        if (post.published_at?.startsWith(todayStr)) sentToday++;
      } else if (post.status === 'SCHEDULED') {
        scheduled++;
      } else if (post.status === 'DRAFT') {
        draft++;
      }
    }
    return { published, scheduled, draft, sentToday, total: posts.length };
  }, [posts]);

  return (
    <div className="grid gap-5 lg:gap-7.5">
      <div className="grid lg:grid-cols-3 gap-y-5 lg:gap-7.5 items-stretch">
        <div className="lg:col-span-1">
          <div className="grid grid-cols-2 gap-5 lg:gap-7.5 h-full items-stretch">
            <ChannelStats channelCounts={channelCounts} />
          </div>
        </div>
        <div className="lg:col-span-2">
          <EntryCallout className="h-full" />
        </div>
      </div>
      <div className="grid lg:grid-cols-3 gap-5 lg:gap-7.5 items-stretch">
        <div className="lg:col-span-1">
          <Highlights limit={3} postStats={postStats} channelCounts={channelCounts} />
        </div>
        <div className="lg:col-span-2">
          <EarningsChart monthData={monthData} scheduledMonthData={scheduledMonthData} />
        </div>
      </div>
      <div className="grid lg:grid-cols-3 gap-5 lg:gap-7.5 items-stretch">
        <div className="lg:col-span-3">
          <ChannelViewsSummary stats={statsSummary} />
        </div>
      </div>
      <div className="grid lg:grid-cols-3 gap-5 lg:gap-7.5 items-stretch">
        <div className="lg:col-span-1">
          <TeamMeeting />
        </div>
        <div className="lg:col-span-2">
          <Teams />
        </div>
      </div>
    </div>
  );
}
