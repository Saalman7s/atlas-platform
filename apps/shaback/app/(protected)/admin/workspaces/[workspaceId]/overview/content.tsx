'use client';

import { useEffect, useState } from 'react';
import { api } from '@/lib/axios';
import { Skeleton } from '@/components/ui/skeleton';
import {
  WorkspaceInfo,
  OwnerInfo,
  SubscriptionInfo,
  StatsCards,
  MembersList,
  ChannelsList,
  PostsList,
  Teams,
} from '../components';

interface WorkspaceDetail {
  id: string;
  name: string;
  slug: string;
  type: 'personal' | 'team' | 'organization';
  description: string | null;
  logo_url: string | null;
  owner_id: string;
  owner: {
    id: string;
    phone: string;
    full_name: string | null;
    email: string | null;
    avatar_url: string | null;
  };
  subscription_plan_id: string | null;
  subscription: {
    id: string;
    plan: {
      id: string;
      name: string;
      slug: string;
    };
    status: string;
    started_at: string;
    expires_at: string | null;
    next_billing_date: string | null;
  } | null;
  created_at: string;
  updated_at: string;
}

interface WorkspaceMember {
  id: string;
  workspace_id: string;
  user_id: string;
  role: string;
  joined_at: string;
  user_phone: string | null;
  user_name: string | null;
  user_avatar_url: string | null;
}

interface Channel {
  id: string;
  name: string;
  platform: string;
  is_active: boolean;
  created_at: string;
}

interface Post {
  id: string;
  title: string;
  status: string;
  scheduled_at: string | null;
  published_at: string | null;
  created_at: string;
}

interface Team {
  id: string;
  name: string;
  created_at: string;
}

interface WorkspaceStats {
  members_count: number;
  channels_count: number;
  posts_count: number;
  teams_count: number;
}

export function OverviewContent({ workspaceId }: { workspaceId: string }) {
  const [workspace, setWorkspace] = useState<WorkspaceDetail | null>(null);
  const [stats, setStats] = useState<WorkspaceStats | null>(null);
  const [members, setMembers] = useState<WorkspaceMember[]>([]);
  const [channels, setChannels] = useState<Channel[]>([]);
  const [posts, setPosts] = useState<Post[]>([]);
  const [teams, setTeams] = useState<Team[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      setIsLoading(true);
      try {
        const workspaceRes = await api.get<WorkspaceDetail>(
          `/api/v1/admin/workspaces/${workspaceId}`
        );
        setWorkspace(workspaceRes.data);

        const [membersRes, channelsRes, postsRes, teamsRes] = await Promise.all([
          api.get<WorkspaceMember[]>(`/api/v1/admin/workspaces/${workspaceId}/members`).catch(() => ({ data: [] })),
          api.get<Channel[]>(`/api/v1/admin/workspaces/${workspaceId}/channels`).catch(() => ({ data: [] })),
          api.get<Post[]>(`/api/v1/admin/workspaces/${workspaceId}/posts?limit=10`).catch(() => ({ data: [] })),
          api.get<Team[]>(`/api/v1/admin/workspaces/${workspaceId}/teams`).catch(() => ({ data: [] })),
        ]);

        const membersData = Array.isArray(membersRes.data) ? membersRes.data : [];
        const channelsData = Array.isArray(channelsRes.data) ? channelsRes.data : [];
        const postsData = Array.isArray(postsRes.data) ? postsRes.data : [];
        const teamsData = Array.isArray(teamsRes.data) ? teamsRes.data : [];

        setMembers(membersData);
        setChannels(channelsData);
        setPosts(postsData);
        setTeams(teamsData);

        setStats({
          members_count: membersData.length,
          channels_count: channelsData.length,
          posts_count: postsData.length,
          teams_count: teamsData.length,
        });
      } catch (err) {
        console.error('Error fetching workspace data:', err);
      } finally {
        setIsLoading(false);
      }
    };

    fetchData();
  }, [workspaceId]);

  if (isLoading) {
    return (
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-5 lg:gap-7.5">
        <Skeleton className="h-64 w-full" />
        <Skeleton className="h-64 w-full col-span-2" />
      </div>
    );
  }

  if (!workspace) return null;

  return (
    <div className="grid gap-5 lg:gap-7.5">
      {/* Stats Cards */}
      <StatsCards stats={stats} />

      {/* Two Column Layout */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-5 lg:gap-7.5">
        {/* Left Column - Info Cards */}
        <div className="col-span-1">
          <div className="grid gap-5 lg:gap-7.5">
            <WorkspaceInfo
              type={workspace.type}
              description={workspace.description}
              createdAt={workspace.created_at}
              updatedAt={workspace.updated_at}
            />
            <OwnerInfo owner={workspace.owner} />
            <SubscriptionInfo subscription={workspace.subscription} workspaceId={workspaceId} workspaceType={workspace.type} />
          </div>
        </div>

        {/* Right Column - Data Cards */}
        <div className="col-span-2">
          <div className="grid gap-5 lg:gap-7.5">
            <MembersList members={members} />
            <ChannelsList channels={channels} />
            <PostsList posts={posts} />
            <Teams teams={teams} />
          </div>
        </div>
      </div>
    </div>
  );
}
