'use client';

import { ChangeEvent, useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { api } from '@/lib/axios';
import { useWorkspaceStore } from '@/store/workspaceStore';
import type { Workspace } from '@/types';
import { Container } from '@/components/common/container';
import {
  Toolbar,
  ToolbarDescription,
  ToolbarHeading,
  ToolbarPageTitle,
} from '@/app/components/partials/common/toolbar';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Button } from '@/components/ui/button';
import { WorkspacePageNavbar } from '@/app/(protected)/workspace/page-navbar';

export default function WorkspaceGeneralPage() {
  const { t } = useTranslation();
  const workspaces = useWorkspaceStore((s) => s.workspaces);
  const activeWorkspaceId = useWorkspaceStore((s) => s.activeWorkspaceId);
  const fetchWorkspaces = useWorkspaceStore((s) => s.fetchWorkspaces);
  const setActiveWorkspace = useWorkspaceStore((s) => s.setActiveWorkspace);

  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const activeWorkspace = useMemo(
    () => workspaces.find((w) => w.id === activeWorkspaceId) || null,
    [workspaces, activeWorkspaceId],
  );

  useEffect(() => {
    fetchWorkspaces();
  }, [fetchWorkspaces]);

  useEffect(() => {
    if (activeWorkspace) {
      setName(activeWorkspace.name || '');
      setDescription(activeWorkspace.description || '');
    }
  }, [activeWorkspace]);

  const reload = async () => {
    setLoading(true);
    try {
      await fetchWorkspaces({ force: true });
    } finally {
      setLoading(false);
    }
  };

  const onSave = async () => {
    if (!activeWorkspaceId) return;
    setSaving(true);
    setError(null);
    setMessage(null);
    try {
      await api.put(`/api/v1/workspaces/${activeWorkspaceId}`, {
        name,
        description,
      });
      await reload();
      setMessage(t('workspace.generalPage.saveSuccess'));
    } catch (err: any) {
      setError(err?.response?.data?.detail || t('workspace.generalPage.saveError'));
    } finally {
      setSaving(false);
    }
  };

  const onUploadLogo = async (event: ChangeEvent<HTMLInputElement>) => {
    if (!activeWorkspaceId) return;
    const file = event.target.files?.[0];
    if (!file) return;

    setSaving(true);
    setError(null);
    setMessage(null);
    try {
      const form = new FormData();
      form.append('file', file);
      await api.post(`/api/v1/workspaces/${activeWorkspaceId}/logo`, form);
      await reload();
      setMessage(t('workspace.generalPage.logoUpdateSuccess'));
    } catch (err: any) {
      setError(err?.response?.data?.detail || t('workspace.generalPage.logoUploadError'));
    } finally {
      setSaving(false);
      event.target.value = '';
    }
  };

  return (
    <>
      <WorkspacePageNavbar />
      <Container>
      <Toolbar>
        <ToolbarHeading>
          <ToolbarPageTitle text={t('workspace.generalPage.title')} />
          <ToolbarDescription>{t('workspace.generalPage.description')}</ToolbarDescription>
        </ToolbarHeading>
      </Toolbar>

      <Card>
        <CardHeader>
          <CardTitle>{t('workspace.generalPage.cardTitle')}</CardTitle>
          <CardDescription>{t('workspace.generalPage.cardDescription')}</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label>{t('workspace.generalPage.workspaceLabel')}</Label>
            <select
              className="h-10 w-full rounded-md border bg-background px-3 text-sm"
              value={activeWorkspaceId || ''}
              onChange={(e) => setActiveWorkspace(e.target.value)}
            >
              {workspaces.map((workspace: Workspace) => (
                <option key={workspace.id} value={workspace.id}>
                  {workspace.name}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-2">
            <Label>{t('workspace.generalPage.nameLabel')}</Label>
            <Input value={name} onChange={(e) => setName(e.target.value)} disabled={saving || loading} />
          </div>

          <div className="space-y-2">
            <Label>{t('workspace.generalPage.descriptionLabel')}</Label>
            <Textarea value={description} onChange={(e) => setDescription(e.target.value)} disabled={saving || loading} />
          </div>

          <div className="space-y-2">
            <Label>{t('workspace.generalPage.logoLabel')}</Label>
            <Input type="file" accept="image/png,image/jpeg" onChange={onUploadLogo} disabled={saving || loading} />
            <Input type="file" accept="image/*" onChange={onUploadLogo} disabled={saving || loading} />
            {activeWorkspace?.logo_url && (
              <img src={activeWorkspace.logo_url} alt={activeWorkspace.name} className="size-16 rounded border object-cover" />
            )}
          </div>

          <Button onClick={onSave} disabled={!activeWorkspaceId || saving || loading}>{t('workspace.generalPage.saveButton')}</Button>

          {message && <p className="text-sm text-green-600">{message}</p>}
          {error && <p className="text-sm text-destructive">{error}</p>}
        </CardContent>
      </Card>
    </Container>
    </>
  );
}
