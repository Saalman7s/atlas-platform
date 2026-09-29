'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useTranslation } from 'react-i18next';
import { api } from '@/lib/axios';
import { useWorkspaceStore } from '@/store/workspaceStore';
import { Container } from '@/components/common/container';
import {
  Toolbar,
  ToolbarDescription,
  ToolbarHeading,
  ToolbarPageTitle,
} from '@/app/components/partials/common/toolbar';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { WorkspacePageNavbar } from '@/app/(protected)/workspace/page-navbar';

type ChannelItem = {
  id: string;
  platform: string;
  channel_name: string;
  status: string;
};

export default function WorkspaceChannelsPage() {
  const { t } = useTranslation();
  const workspaces = useWorkspaceStore((s) => s.workspaces);
  const activeWorkspaceId = useWorkspaceStore((s) => s.activeWorkspaceId);
  const fetchWorkspaces = useWorkspaceStore((s) => s.fetchWorkspaces);
  const setActiveWorkspace = useWorkspaceStore((s) => s.setActiveWorkspace);

  const [items, setItems] = useState<ChannelItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const activeWorkspace = useMemo(
    () => workspaces.find((w) => w.id === activeWorkspaceId) || null,
    [workspaces, activeWorkspaceId],
  );

  useEffect(() => {
    fetchWorkspaces();
  }, [fetchWorkspaces]);

  const loadChannels = async (workspaceId: string) => {
    setLoading(true);
    setError(null);
    try {
      const { data } = await api.get<ChannelItem[]>(`/api/v1/workspaces/${workspaceId}/channels`);
      setItems(data);
    } catch (err: any) {
      setError(err?.response?.data?.detail || t('workspace.channelsPage.fetchError'));
      setItems([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (activeWorkspaceId) {
      loadChannels(activeWorkspaceId);
    }
  }, [activeWorkspaceId]);

  return (
    <>
      <WorkspacePageNavbar />
      <Container>
      <Toolbar>
        <ToolbarHeading>
          <ToolbarPageTitle text={t('workspace.channelsPage.title')} />
          <ToolbarDescription>{t('workspace.channelsPage.description')}</ToolbarDescription>
        </ToolbarHeading>
      </Toolbar>

      <Card>
        <CardHeader>
          <CardTitle>{t('workspace.channelsPage.cardTitle')}</CardTitle>
          <CardDescription>{activeWorkspace?.name || t('workspace.channelsPage.noWorkspaceSelected')}</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <select
            className="h-10 w-full rounded-md border bg-background px-3 text-sm"
            value={activeWorkspaceId || ''}
            onChange={(e) => setActiveWorkspace(e.target.value)}
          >
            {workspaces.map((workspace) => (
              <option key={workspace.id} value={workspace.id}>
                {workspace.name}
              </option>
            ))}
          </select>

          <div className="flex items-center gap-2">
            <Button asChild>
              <Link href="/channels/connect">{t('workspace.channelsPage.connectNewChannel')}</Link>
            </Button>
            <Button variant="outline" asChild>
              <Link href="/channels/all">{t('workspace.channelsPage.viewAllChannels')}</Link>
            </Button>
          </div>

          {loading && <p className="text-sm text-muted-foreground">{t('workspace.channelsPage.loading')}</p>}
          {error && <p className="text-sm text-destructive">{error}</p>}

          {!loading && !items.length && !error && (
            <p className="text-sm text-muted-foreground">{t('workspace.channelsPage.empty')}</p>
          )}

          {!!items.length && (
            <div className="space-y-2">
              {items.map((item) => (
                <div key={item.id} className="rounded border p-3 text-sm">
                  <p>{t('workspace.channelsPage.channelNameLabel', { value: item.channel_name })}</p>
                  <p>{t('workspace.channelsPage.platformLabel', { value: item.platform })}</p>
                  <p>{t('workspace.channelsPage.statusLabel', { value: item.status })}</p>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </Container>
    </>
  );
}
