'use client';

import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Check, SquarePen } from 'lucide-react';
import { toast } from 'sonner';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Table, TableBody, TableCell, TableRow } from '@/components/ui/table';
import { Textarea } from '@/components/ui/textarea';
import { api } from '@/lib/axios';
import { useWorkspaceStore } from '@/store/workspaceStore';

// Built per render so the type labels follow the active language.
function getWorkspaceTypeLabels(
  t: (key: string) => string,
): Record<string, string> {
  return {
    personal: t('account.editProfile.work.types.personal'),
    team: t('account.editProfile.work.types.team'),
    organization: t('account.editProfile.work.types.organization'),
  };
}

const Work = () => {
  const { t } = useTranslation();
  const { workspaces, activeWorkspaceId, fetchWorkspaces } = useWorkspaceStore();
  const workspaceTypeLabel = getWorkspaceTypeLabels(t);
  const activeWorkspace = workspaces.find((w) => w.id === activeWorkspaceId) ?? workspaces[0];

  const [editingName, setEditingName] = useState(false);
  const [editingDesc, setEditingDesc] = useState(false);
  const [draftName, setDraftName] = useState('');
  const [draftDesc, setDraftDesc] = useState('');
  const [saving, setSaving] = useState(false);

  async function saveField(field: 'name' | 'description', value: string) {
    if (!activeWorkspace?.id) return;
    setSaving(true);
    try {
      await api.put(`/api/v1/workspaces/${activeWorkspace.id}`, {
        name: field === 'name' ? value : activeWorkspace.name,
        description: field === 'description' ? value : activeWorkspace.description,
        type: activeWorkspace.type,
      });
      await fetchWorkspaces({ force: true });
      toast.success(t('account.editProfile.work.saveSuccess'));
      if (field === 'name') setEditingName(false);
      if (field === 'description') setEditingDesc(false);
    } catch {
      toast.error(t('account.editProfile.work.saveError'));
    } finally {
      setSaving(false);
    }
  }

  return (
    <Card className="min-w-full">
      <CardHeader>
        <CardTitle>{t('account.editProfile.work.title')}</CardTitle>
      </CardHeader>
      <CardContent className="kt-scrollable-x-auto pb-3 p-0">
        <Table className="align-middle text-sm text-muted-foreground">
          <TableBody>
            <TableRow>
              <TableCell className="py-2 min-w-36 text-secondary-foreground font-normal">
                {t('account.editProfile.work.name')}
              </TableCell>
              <TableCell className="py-2 min-w-72 w-full font-normal">
                {editingName ? (
                  <Input
                    value={draftName}
                    onChange={(e) => setDraftName(e.target.value)}
                    className="h-8 text-sm"
                    autoFocus
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') saveField('name', draftName);
                      if (e.key === 'Escape') setEditingName(false);
                    }}
                  />
                ) : (
                  <span className="text-foreground">{activeWorkspace?.name || '—'}</span>
                )}
              </TableCell>
              <TableCell className="py-2 text-end min-w-24">
                {editingName ? (
                  <Button variant="ghost" mode="icon" onClick={() => saveField('name', draftName)} disabled={saving}>
                    <Check size={16} className="text-green-500" />
                  </Button>
                ) : (
                  <Button
                    variant="ghost"
                    mode="icon"
                    onClick={() => {
                      setDraftName(activeWorkspace?.name || '');
                      setEditingName(true);
                    }}
                  >
                    <SquarePen size={16} className="text-blue-500" />
                  </Button>
                )}
              </TableCell>
            </TableRow>
            <TableRow>
              <TableCell className="py-2 text-secondary-foreground font-normal">
                {t('account.editProfile.work.type')}
              </TableCell>
              <TableCell className="py-2 text-foreground font-normal">
                {activeWorkspace?.type
                  ? workspaceTypeLabel[activeWorkspace.type] ?? activeWorkspace.type
                  : '—'}
              </TableCell>
              <TableCell className="py-2 text-end" />
            </TableRow>
            <TableRow>
              <TableCell className="py-2 text-secondary-foreground font-normal">
                {t('account.editProfile.work.slug')}
              </TableCell>
              <TableCell className="py-2 text-foreground font-normal">
                {activeWorkspace?.slug || '—'}
              </TableCell>
              <TableCell className="py-2 text-end" />
            </TableRow>
            <TableRow>
              <TableCell className="py-3 text-secondary-foreground font-normal">
                {t('account.editProfile.work.workspaces')}
              </TableCell>
              <TableCell className="py-3">
                <div className="flex flex-wrap gap-2.5">
                  {workspaces.length > 0 ? (
                    workspaces.map((w) => (
                      <Badge
                        key={w.id}
                        variant={w.id === activeWorkspaceId ? 'primary' : 'secondary'}
                      >
                        {w.name}
                      </Badge>
                    ))
                  ) : (
                    <span className="text-secondary-foreground">
                      {t('account.editProfile.work.noWorkspaces')}
                    </span>
                  )}
                </div>
              </TableCell>
              <TableCell className="py-3 text-end" />
            </TableRow>
            <TableRow>
              <TableCell className="py-4 text-secondary-foreground font-normal">
                {t('account.editProfile.work.description')}
              </TableCell>
              <TableCell className="py-4 font-normal">
                {editingDesc ? (
                  <Textarea
                    value={draftDesc}
                    onChange={(e) => setDraftDesc(e.target.value)}
                    className="text-sm min-h-[60px]"
                    autoFocus
                    onKeyDown={(e) => {
                      if (e.key === 'Escape') setEditingDesc(false);
                    }}
                  />
                ) : (
                  <span className="text-foreground">
                    {activeWorkspace?.description ||
                      t('account.editProfile.work.noDescription')}
                  </span>
                )}
              </TableCell>
              <TableCell className="py-4 text-end">
                {editingDesc ? (
                  <Button variant="ghost" mode="icon" onClick={() => saveField('description', draftDesc)} disabled={saving}>
                    <Check size={16} className="text-green-500" />
                  </Button>
                ) : (
                  <Button
                    variant="ghost"
                    mode="icon"
                    onClick={() => {
                      setDraftDesc(activeWorkspace?.description || '');
                      setEditingDesc(true);
                    }}
                  >
                    <SquarePen size={16} className="text-blue-500" />
                  </Button>
                )}
              </TableCell>
            </TableRow>
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  );
};

export { Work };
