'use client';

import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Loader2, Pencil, Trash2, X, Check, Link2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { ScrollArea } from '@/components/ui/scroll-area';
import { api } from '@/lib/axios';
import { getErrorMessage } from '@/lib/error-handler';
import { appToast } from '@/components/common/app-toast';
import type { CategoryOption } from './post-form-shared';

const COLOR_SWATCHES = [
  '#EF4444',
  '#F97316',
  '#F59E0B',
  '#22C55E',
  '#14B8A6',
  '#3B82F6',
  '#8B5CF6',
  '#EC4899',
];

interface ManageCategoriesDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  workspaceId: string;
  onCategoriesChanged: () => void;
}

interface CategoryForm {
  name: string;
  color: string;
  chainReplies: boolean;
}

const emptyForm: CategoryForm = { name: '', color: COLOR_SWATCHES[0], chainReplies: false };

export function ManageCategoriesDialog({
  open,
  onOpenChange,
  workspaceId,
  onCategoriesChanged,
}: ManageCategoriesDialogProps) {
  const { t } = useTranslation();
  const [categories, setCategories] = useState<CategoryOption[]>([]);
  const [loading, setLoading] = useState(false);
  const [createForm, setCreateForm] = useState<CategoryForm>(emptyForm);
  const [creating, setCreating] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editForm, setEditForm] = useState<CategoryForm>(emptyForm);
  const [savingId, setSavingId] = useState<string | null>(null);
  const [archiveTargetId, setArchiveTargetId] = useState<string | null>(null);
  const [archivingId, setArchivingId] = useState<string | null>(null);

  const loadCategories = async () => {
    setLoading(true);
    try {
      const { data } = await api.get<CategoryOption[]>(
        `/api/v1/workspaces/${workspaceId}/posts/categories/list`,
      );
      setCategories(data ?? []);
    } catch (err) {
      appToast.error(getErrorMessage(err, t('posts.categories.loadError')));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (open && workspaceId) {
      loadCategories();
      setCreateForm(emptyForm);
      setEditingId(null);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, workspaceId]);

  const handleCreate = async () => {
    if (!createForm.name.trim()) return;
    setCreating(true);
    try {
      await api.post(`/api/v1/workspaces/${workspaceId}/posts/categories`, {
        name: createForm.name.trim(),
        color: createForm.color,
        chain_replies: createForm.chainReplies,
      });
      appToast.success(t('posts.categories.createSuccess'));
      setCreateForm(emptyForm);
      await loadCategories();
      onCategoriesChanged();
    } catch (err) {
      appToast.error(getErrorMessage(err, t('posts.categories.saveError')));
    } finally {
      setCreating(false);
    }
  };

  const startEdit = (category: CategoryOption) => {
    setEditingId(category.id);
    setEditForm({
      name: category.name,
      color: category.color || COLOR_SWATCHES[0],
      chainReplies: Boolean(category.chain_replies),
    });
  };

  const handleSaveEdit = async (categoryId: string) => {
    if (!editForm.name.trim()) return;
    setSavingId(categoryId);
    try {
      await api.put(`/api/v1/workspaces/${workspaceId}/posts/categories/${categoryId}`, {
        name: editForm.name.trim(),
        color: editForm.color,
        chain_replies: editForm.chainReplies,
      });
      appToast.success(t('posts.categories.updateSuccess'));
      setEditingId(null);
      await loadCategories();
      onCategoriesChanged();
    } catch (err) {
      appToast.error(getErrorMessage(err, t('posts.categories.saveError')));
    } finally {
      setSavingId(null);
    }
  };

  const handleArchive = async () => {
    if (!archiveTargetId) return;
    setArchivingId(archiveTargetId);
    try {
      await api.delete(`/api/v1/workspaces/${workspaceId}/posts/categories/${archiveTargetId}`);
      appToast.success(t('posts.categories.archiveSuccess'));
      await loadCategories();
      onCategoriesChanged();
    } catch (err) {
      appToast.error(getErrorMessage(err, t('posts.categories.archiveError')));
    } finally {
      setArchivingId(null);
      setArchiveTargetId(null);
    }
  };

  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>{t('posts.categories.dialogTitle')}</DialogTitle>
            <DialogDescription>{t('posts.categories.dialogDescription')}</DialogDescription>
          </DialogHeader>

          <ScrollArea className="max-h-72">
            <div className="grid gap-2 pe-3">
              {loading && (
                <div className="flex justify-center py-4">
                  <Loader2 className="size-5 animate-spin text-muted-foreground" />
                </div>
              )}
              {!loading && categories.length === 0 && (
                <p className="py-4 text-center text-sm text-muted-foreground">
                  {t('posts.categories.emptyState')}
                </p>
              )}
              {!loading &&
                categories.map((category) => {
                  const isEditing = editingId === category.id;
                  if (isEditing) {
                    return (
                      <div key={category.id} className="grid gap-2 rounded-lg border p-3">
                        <Input
                          value={editForm.name}
                          onChange={(e) =>
                            setEditForm((prev) => ({ ...prev, name: e.target.value }))
                          }
                          placeholder={t('posts.categories.namePlaceholder')}
                        />
                        <div className="flex items-center gap-1.5">
                          {COLOR_SWATCHES.map((swatch) => (
                            <button
                              key={swatch}
                              type="button"
                              onClick={() => setEditForm((prev) => ({ ...prev, color: swatch }))}
                              className="size-5 rounded-full ring-offset-1"
                              style={{
                                backgroundColor: swatch,
                                boxShadow:
                                  editForm.color === swatch ? `0 0 0 2px ${swatch}` : undefined,
                              }}
                            />
                          ))}
                        </div>
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <Switch
                              checked={editForm.chainReplies}
                              onCheckedChange={(checked) =>
                                setEditForm((prev) => ({ ...prev, chainReplies: checked }))
                              }
                            />
                            <Label className="flex items-center gap-1 text-sm">
                              <Link2 className="size-3.5" />
                              {t('posts.categories.chainRepliesLabel')}
                            </Label>
                          </div>
                          <div className="flex items-center gap-1">
                            <Button
                              size="sm"
                              variant="ghost"
                              onClick={() => setEditingId(null)}
                              disabled={savingId === category.id}
                            >
                              <X className="size-4" />
                            </Button>
                            <Button
                              size="sm"
                              onClick={() => handleSaveEdit(category.id)}
                              disabled={savingId === category.id || !editForm.name.trim()}
                            >
                              {savingId === category.id ? (
                                <Loader2 className="size-4 animate-spin" />
                              ) : (
                                <Check className="size-4" />
                              )}
                            </Button>
                          </div>
                        </div>
                        <p className="text-xs text-muted-foreground">
                          {t('posts.categories.chainRepliesHint')}
                        </p>
                      </div>
                    );
                  }
                  return (
                    <div
                      key={category.id}
                      className="flex items-center justify-between gap-2 rounded-lg border p-2.5"
                    >
                      <div className="flex min-w-0 items-center gap-2">
                        <span
                          className="size-3 shrink-0 rounded-full"
                          style={{ backgroundColor: category.color || '#94A3B8' }}
                        />
                        <span className="truncate text-sm font-medium">{category.name}</span>
                        {category.chain_replies && (
                          <Link2 className="size-3.5 shrink-0 text-muted-foreground" />
                        )}
                      </div>
                      <div className="flex shrink-0 items-center gap-1">
                        <Button size="icon" variant="ghost" onClick={() => startEdit(category)}>
                          <Pencil className="size-4" />
                        </Button>
                        <Button
                          size="icon"
                          variant="ghost"
                          onClick={() => setArchiveTargetId(category.id)}
                        >
                          <Trash2 className="size-4 text-destructive" />
                        </Button>
                      </div>
                    </div>
                  );
                })}
            </div>
          </ScrollArea>

          <div className="grid gap-2 border-t pt-4">
            <Label>{t('posts.categories.nameLabel')}</Label>
            <Input
              value={createForm.name}
              onChange={(e) => setCreateForm((prev) => ({ ...prev, name: e.target.value }))}
              placeholder={t('posts.categories.namePlaceholder')}
              onKeyDown={(e) => e.key === 'Enter' && handleCreate()}
              disabled={creating}
            />
            <div className="flex items-center gap-1.5">
              {COLOR_SWATCHES.map((swatch) => (
                <button
                  key={swatch}
                  type="button"
                  onClick={() => setCreateForm((prev) => ({ ...prev, color: swatch }))}
                  className="size-5 rounded-full"
                  style={{
                    backgroundColor: swatch,
                    boxShadow: createForm.color === swatch ? `0 0 0 2px ${swatch}` : undefined,
                  }}
                />
              ))}
            </div>
            <div className="flex items-center gap-2">
              <Switch
                checked={createForm.chainReplies}
                onCheckedChange={(checked) =>
                  setCreateForm((prev) => ({ ...prev, chainReplies: checked }))
                }
              />
              <Label className="flex items-center gap-1 text-sm">
                <Link2 className="size-3.5" />
                {t('posts.categories.chainRepliesLabel')}
              </Label>
            </div>
            <p className="text-xs text-muted-foreground">
              {t('posts.categories.chainRepliesHint')}
            </p>
            <Button
              onClick={handleCreate}
              disabled={creating || !createForm.name.trim()}
              className="mt-1"
            >
              {creating ? t('posts.categories.creating') : t('posts.categories.createButton')}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      <AlertDialog open={Boolean(archiveTargetId)} onOpenChange={(o) => !o && setArchiveTargetId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t('posts.categories.archiveConfirmTitle')}</AlertDialogTitle>
            <AlertDialogDescription>
              {t('posts.categories.archiveConfirmBody')}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t('posts.channelSelector.cancel')}</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive hover:bg-destructive/90"
              disabled={Boolean(archivingId)}
              onClick={handleArchive}
            >
              {t('posts.categories.archiveButton')}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
