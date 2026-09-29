'use client';

import { useEffect, useMemo, useState, useCallback } from 'react';
import Link from 'next/link';
import { useTranslation } from 'react-i18next';
import type { TFunction } from 'i18next';
import { useWorkspaceStore } from '@/store/workspaceStore';
import type { Workspace, Channel } from '@/types';
import { api } from '@/lib/axios';
import { toAbsoluteUrl } from '@/lib/helpers';
import {
  BadgeCheck,
  Building2,
  CheckCircle,
  EllipsisVertical,
  Eye,
  Info,
  LayoutGrid,
  List,
  Pencil,
  Search,
  Settings2,
  Users,
  Wifi,
  WifiOff,
} from 'lucide-react';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { CardAddNewRow } from '@/app/components/partials/cards';
import { appToast } from '@/components/common/app-toast';
import { WorkspaceEmptyState } from './empty-state';

const workspaceTypeLabel = (type: Workspace['type'] | undefined, t: TFunction) => {
  switch (type) {
    case 'team':
      return t('workspace.shared.types.team');
    case 'organization':
      return t('workspace.shared.types.organization');
    case 'personal':
    default:
      return t('workspace.shared.types.personal');
  }
};

const formatDate = (value?: string) => {
  if (!value) return '-';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '-';
  return date.toLocaleDateString('fa-IR');
};

const platformLogos: Record<string, string> = {
  EITAA: 'eitaa.svg',
  BALE: 'bale.svg',
  RUBIKA: 'rubika.svg',
  TELEGRAM: 'telegram.svg',
};

export function WorkspaceContent() {
  const { t } = useTranslation();
  const workspaces = useWorkspaceStore((state) => state.workspaces);
  const isLoading = useWorkspaceStore((state) => state.isLoading);
  const error = useWorkspaceStore((state) => state.error);
  const activeWorkspaceId = useWorkspaceStore((state) => state.activeWorkspaceId);
  const fetchWorkspaces = useWorkspaceStore((state) => state.fetchWorkspaces);
  const setActiveWorkspace = useWorkspaceStore((state) => state.setActiveWorkspace);

  const [channelsByWorkspace, setChannelsByWorkspace] = useState<Record<string, Channel[]>>({});
  const [viewMode, setViewMode] = useState<'cards' | 'list'>('cards');
  const [searchInput, setSearchInput] = useState('');

  useEffect(() => {
    fetchWorkspaces();
  }, [fetchWorkspaces]);

  useEffect(() => {
    const loadChannels = async () => {
      if (workspaces.length === 0) return;
      const grouped: Record<string, Channel[]> = {};
      for (const ws of workspaces) {
        try {
          const { data } = await api.get<Channel[]>(`/api/v1/workspaces/${ws.id}/channels/`);
          grouped[ws.id] = data;
        } catch {
          grouped[ws.id] = [];
        }
      }
      setChannelsByWorkspace(grouped);
    };
    loadChannels();
  }, [workspaces]);

  const handleSelect = (workspaceId: string) => {
    setActiveWorkspace(workspaceId);
    appToast.success(t('workspace.content.activeSwitched'));
  };

  const filteredWorkspaces = useMemo(() => {
    return workspaces.filter((ws) =>
      ws.name.toLowerCase().includes(searchInput.toLowerCase())
    );
  }, [workspaces, searchInput]);

  const renderWorkspaceCard = (workspace: Workspace) => {
    const isActive = workspace.id === activeWorkspaceId;
    const channels = channelsByWorkspace[workspace.id] || [];
    const activeChannels = channels.filter((ch) => ch.is_active && ch.status === 'ACTIVE');

    return (
      <Card key={workspace.id} className="overflow-hidden rounded-xl">
        <div className="h-24 bg-gradient-to-l from-indigo-500/90 to-purple-700/90 p-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            {isActive && <BadgeCheck className="size-5 text-white" />}
          </div>
          <Building2 className="size-7 text-white/80" />
        </div>

        <CardContent className="space-y-4 p-5">
          <Link href={`/workspace/${workspace.id}/edit`} className="-mt-11 flex items-end gap-3 group">
            <Avatar className="size-20 rounded-full border-4 border-background">
              {workspace.logo_url && <AvatarImage src={workspace.logo_url} />}
              <AvatarFallback className="bg-indigo-100 text-indigo-700 text-2xl font-bold">
                {workspace.name[0]?.toUpperCase()}
              </AvatarFallback>
            </Avatar>
            <div className="flex grow flex-col gap-1 pb-1">
              <div className="flex items-center gap-2">
                <h3 className="text-base font-semibold group-hover:text-primary transition-colors">
                  {workspace.name}
                </h3>
                {isActive && <Badge variant="success" appearance="light" className="text-[10px]">{t('workspace.content.active')}</Badge>}
              </div>
              <div className="text-xs text-muted-foreground">{workspaceTypeLabel(workspace.type, t)}</div>
            </div>
          </Link>

          <div className="grid grid-cols-3 gap-2 text-center">
            <div className="rounded-md border border-border/60 p-2">
              <div className="text-xs text-muted-foreground">{t('workspace.content.channelsCountLabel')}</div>
              <div className="mt-1 text-sm font-semibold">{channels.length}</div>
            </div>
            <div className="rounded-md border border-border/60 p-2">
              <div className="text-xs text-muted-foreground">{t('workspace.content.activeCountLabel')}</div>
              <div className="mt-1 text-sm font-semibold text-green-600">{activeChannels.length}</div>
            </div>
            <div className="rounded-md border border-border/60 p-2">
              <div className="text-xs text-muted-foreground">{t('workspace.content.createdLabel')}</div>
              <div className="mt-1 text-xs font-medium">{formatDate(workspace.created_at)}</div>
            </div>
          </div>

          {channels.length > 0 && (
            <div className="space-y-2">
              <div className="text-xs font-medium text-muted-foreground">{t('workspace.content.connectedChannels')}</div>
              <div className="flex flex-wrap gap-1.5">
                {channels.slice(0, 6).map((ch) => (
                  <div key={ch.id} className="flex items-center gap-1 rounded-full bg-muted px-2 py-1">
                    <img
                      src={toAbsoluteUrl(`/media/brand-logos/${platformLogos[ch.platform] || 'telegram.svg'}`)}
                      className="size-3"
                      alt={ch.platform}
                    />
                    <span className="text-[10px] text-muted-foreground">{ch.channel_name}</span>
                  </div>
                ))}
                {channels.length > 6 && (
                  <div className="rounded-full bg-muted px-2 py-1 text-[10px] text-muted-foreground">
                    +{channels.length - 6}
                  </div>
                )}
              </div>
            </div>
          )}

          <div className="flex gap-2 pt-2">
            <Button asChild variant="outline" size="sm" className="flex-1">
              <Link href={`/workspace/${workspace.id}/edit`}>
                <Pencil className="size-3.5" />
                {t('workspace.content.edit')}
              </Link>
            </Button>
            <Button
              variant={isActive ? 'secondary' : 'outline'}
              size="sm"
              className="flex-1"
              onClick={() => handleSelect(workspace.id)}
              disabled={isActive}
            >
              <CheckCircle className="size-3.5" />
              {isActive ? t('workspace.content.active') : t('workspace.content.select')}
            </Button>
          </div>
        </CardContent>
      </Card>
    );
  };

  const content = useMemo(() => {
    if (isLoading) {
      return (
        <Card className="rounded-xl">
          <CardContent className="py-8 text-center text-sm text-secondary-foreground">
            {t('workspace.content.loading')}
          </CardContent>
        </Card>
      );
    }

    if (error) {
      return (
        <Card className="rounded-xl">
          <CardContent className="py-12 text-center space-y-4">
            <div className="flex justify-center">
              <div className="size-16 rounded-full bg-destructive/10 flex items-center justify-center">
                <Info className="size-8 text-destructive" />
              </div>
            </div>
            <div className="space-y-2">
              <h3 className="text-base font-semibold text-mono">{t('workspace.content.fetchErrorTitle')}</h3>
              <p className="text-sm text-muted-foreground max-w-md mx-auto">{error}</p>
            </div>
            <Button onClick={() => fetchWorkspaces({ force: true })} variant="outline" size="sm">
              {t('workspace.content.retry')}
            </Button>
          </CardContent>
        </Card>
      );
    }

    if (filteredWorkspaces.length === 0) {
      if (searchInput) {
        return (
          <div className="py-16 text-center text-sm text-muted-foreground">
            {t('workspace.content.notFound')}
          </div>
        );
      }
      return <WorkspaceEmptyState />;
    }

    return (
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2 lg:gap-7.5">
        {filteredWorkspaces.map(renderWorkspaceCard)}
      </div>
    );
  }, [isLoading, error, filteredWorkspaces, activeWorkspaceId, channelsByWorkspace, fetchWorkspaces, searchInput, t]);

  return (
    <div className="flex flex-col gap-5 lg:gap-7.5">
      <CardAddNewRow
        path="workspace/create"
        size="size-10"
        iconSize="text-xl"
        title={t('workspace.content.createCard.title')}
        subTitle={t('workspace.content.createCard.subtitle')}
      />

      <div className="flex flex-wrap items-center justify-between gap-4">
        <h3 className="text-base font-medium text-mono">
          {t('workspace.content.countLabel', { count: filteredWorkspaces.length })}
        </h3>
        <div className="flex items-center gap-2">
          <div className="relative">
            <Search className="pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              placeholder={t('workspace.content.searchPlaceholder')}
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              className="w-44 ps-9"
            />
          </div>
        </div>
      </div>

      {content}
    </div>
  );
}
