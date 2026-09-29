'use client';

import { useRef, useState } from 'react';
import Link from 'next/link';
import { RiErrorWarningFill } from '@remixicon/react';
import { AlertCircle, CheckCircle2, Clock, Lock, Trash2 } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import type { UseFormReturn } from 'react-hook-form';
import type { Channel, PostChannelInfo, PostDetailResponse } from '@/types';
import { toAbsoluteUrl } from '@/lib/helpers';
import { api } from '@/lib/axios';
import { getErrorMessage } from '@/lib/error-handler';
import { appToast } from '@/components/common/app-toast';
import { Alert, AlertIcon, AlertTitle } from '@/components/ui/alert';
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
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { FormField, FormItem, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Switch } from '@/components/ui/switch';
import { hasRichFormatting, platformCapabilities, getPlatformLabels, platformLogos } from './post-form-shared';

export interface PostChannelSelectorProps {
  form: UseFormReturn<any>;
  channels: Channel[];
  selectedChannelIds: string[];
  channelOptions: Record<string, { pin: boolean; view_to_delete?: number | null }>;
  setChannelOptions: React.Dispatch<
    React.SetStateAction<Record<string, { pin: boolean; view_to_delete?: number | null }>>
  >;
  onToggleChannel: (channelId: string) => void;
  post: PostDetailResponse | null;
  isPublished: boolean;
  isLoading: boolean;
  canSubmit: boolean;
  hasMedia: boolean;
  activeWorkspaceId?: string | null;
  onChannelDeleted?: () => void;
}

export function PostChannelSelector({
  form,
  channels,
  selectedChannelIds,
  channelOptions,
  setChannelOptions,
  onToggleChannel,
  post,
  isPublished,
  isLoading,
  canSubmit,
  hasMedia,
  activeWorkspaceId,
  onChannelDeleted,
}: PostChannelSelectorProps) {
  const { t } = useTranslation();
  const platformLabels = getPlatformLabels(t);
  const contentHasFormatting = hasRichFormatting(form.watch('content'));
  // کلیک روی هرجای کارت باید دقیقاً همون مسیر کلیک مستقیم روی خودِ چک‌باکس رو طی کنه
  // (نه یک فراخوانی موازی/جداگانه‌ی onToggleChannel) — وگرنه در اولین انتخاب یک کانال
  // (وقتی چک‌باکس هنوز هیچ‌وقت کلیک نخورده) با Radix Checkbox ref composition تداخل
  // پیدا می‌کنه و کرش «Maximum update depth exceeded» می‌ده.
  const checkboxRefs = useRef<Record<string, HTMLButtonElement | null>>({});

  // حذف پیام منتشرشده از یک یا همه‌ی شبکه‌ها (وضعیت واقعی روی پلتفرم — نه حذف رکورد از دیتابیس)
  const [deletingChannelId, setDeletingChannelId] = useState<string | null>(null);
  const [confirmDeleteChannelId, setConfirmDeleteChannelId] = useState<string | null>(null);
  const [deletingAll, setDeletingAll] = useState(false);
  const [confirmDeleteAll, setConfirmDeleteAll] = useState(false);

  const publishedChannelsCount =
    post?.post_channels?.filter((pc) => pc.status === 'PUBLISHED').length ?? 0;

  const runDeleteChannel = async (postChannelId: string) => {
    if (!activeWorkspaceId || !post) return;
    setDeletingChannelId(postChannelId);
    try {
      const { data } = await api.delete(
        `/api/v1/workspaces/${activeWorkspaceId}/posts/${post.id}/channels/${postChannelId}`,
      );
      if (data?.success) {
        appToast.success(t('posts.channelSelector.deleteSuccess'));
      } else {
        appToast.error(data?.message || t('posts.channelSelector.deleteError'));
      }
      onChannelDeleted?.();
    } catch (err) {
      appToast.error(getErrorMessage(err, t('posts.channelSelector.deleteError')));
    } finally {
      setDeletingChannelId(null);
      setConfirmDeleteChannelId(null);
    }
  };

  const runDeleteAllChannels = async () => {
    if (!activeWorkspaceId || !post) return;
    setDeletingAll(true);
    try {
      const { data } = await api.delete(
        `/api/v1/workspaces/${activeWorkspaceId}/posts/${post.id}/channels`,
      );
      if (data?.success) {
        appToast.success(t('posts.channelSelector.deleteSuccess'));
      } else {
        appToast.error(data?.message || t('posts.channelSelector.deleteError'));
      }
      onChannelDeleted?.();
    } catch (err) {
      appToast.error(getErrorMessage(err, t('posts.channelSelector.deleteError')));
    } finally {
      setDeletingAll(false);
      setConfirmDeleteAll(false);
    }
  };

  return (
    <Card>
      <CardHeader className="flex flex-row items-start justify-between gap-3">
        <div>
          <CardTitle>{t('posts.channelSelector.title')}</CardTitle>
          <CardDescription>{t('posts.channelSelector.description')}</CardDescription>
        </div>
        {publishedChannelsCount > 0 && (
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="text-destructive hover:text-destructive shrink-0"
            disabled={deletingAll}
            onClick={() => setConfirmDeleteAll(true)}
          >
            <Trash2 className="size-3.5" />
            {t('posts.channelSelector.deleteAllChannels')}
          </Button>
        )}
      </CardHeader>
      <CardContent>
        {!canSubmit && (
          <Alert variant="warning" className="mb-4">
            <AlertIcon>
              <RiErrorWarningFill />
            </AlertIcon>
            <AlertTitle className="flex flex-wrap items-center gap-2">
              <span>{t('posts.channelSelector.noChannelWarning')}</span>
              <Link href="/channels/connect" className="font-medium link">
                {t('posts.channelSelector.connectChannel')}
              </Link>
            </AlertTitle>
          </Alert>
        )}
        <FormField
          control={form.control}
          name="channelIds"
          render={() => (
            <FormItem>
              <div className="grid gap-3 lg:grid-cols-2 lg:items-start">
                {channels.map((channel) => {
                  const isSelected = selectedChannelIds.includes(channel.id);
                  const postChannelInfo: PostChannelInfo | undefined = post?.post_channels?.find(
                    (pc) => pc.channel_id === channel.id,
                  );
                  const caps = platformCapabilities[channel.platform];
                  // کانال قطع/خطادار قابل انتخاب نیست — ولی اگر از قبل انتخاب شده بود
                  // (مثلاً پستی که قبلاً برای این کانال ساخته شده و بعداً قطع شده)
                  // باید بتوان آن را از انتخاب خارج کرد، پس toggle کاملاً قفل نمی‌شود.
                  const isConnected = channel.status === 'ACTIVE';
                  const canToggle = isConnected || isSelected;

                  return (
                    <div
                      key={channel.id}
                      onClick={() =>
                        !isLoading && canToggle && checkboxRefs.current[channel.id]?.click()
                      }
                      className={[
                        'rounded-xl border p-4 transition-colors',
                        canToggle ? 'cursor-pointer' : 'cursor-not-allowed opacity-60',
                        isSelected
                          ? 'border-primary bg-primary/5'
                          : 'border-border hover:border-primary/30',
                      ].join(' ')}
                    >
                      <div className="flex items-start gap-3">
                        <Checkbox
                          ref={(el) => {
                            checkboxRefs.current[channel.id] = el;
                          }}
                          checked={isSelected}
                          disabled={isLoading || !canToggle}
                          onCheckedChange={() => onToggleChannel(channel.id)}
                          onClick={(e) => e.stopPropagation()}
                          className="mt-0.5"
                        />
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <img
                              src={toAbsoluteUrl(
                                `/media/brand-logos/${platformLogos[channel.platform] || 'telegram.svg'}`,
                              )}
                              alt={channel.platform}
                              className="size-5 shrink-0"
                            />
                            <span className="font-medium text-sm">{channel.channel_name}</span>
                            <Badge variant="outline" className="text-xs">
                              {platformLabels[channel.platform]}
                            </Badge>
                            {!isConnected && (
                              <Badge variant="destructive" appearance="light" className="text-xs">
                                {t('posts.channelSelector.notConnected')}
                              </Badge>
                            )}
                          </div>

                          {isSelected && (
                            <div
                              className="mt-3 space-y-3 pt-3 border-t border-border/50"
                              onClick={(e) => e.stopPropagation()}
                            >
                              {/* وضعیت کانال */}
                              {postChannelInfo && (
                                <div className="flex items-center gap-2 flex-wrap">
                                  <span className="text-xs text-muted-foreground">
                                    {t('posts.channelSelector.statusLabel')}
                                  </span>
                                  {postChannelInfo.status === 'PUBLISHED' && (
                                    <Badge className="bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200">
                                      <CheckCircle2 className="me-1 size-3" />
                                      {t('posts.channelSelector.statusPublished')}
                                    </Badge>
                                  )}
                                  {postChannelInfo.status === 'SCHEDULED' && (
                                    <Badge className="bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200">
                                      <Clock className="me-1 size-3" />
                                      {t('posts.channelSelector.statusScheduled')}
                                    </Badge>
                                  )}
                                  {postChannelInfo.status === 'DRAFT' && (
                                    <Badge variant="secondary">
                                      {t('posts.channelSelector.statusDraft')}
                                    </Badge>
                                  )}
                                  {postChannelInfo.status === 'FAILED' && (
                                    <Badge variant="destructive">
                                      <AlertCircle className="me-1 size-3" />
                                      {t('posts.channelSelector.statusFailed')}
                                    </Badge>
                                  )}
                                  {postChannelInfo.status === 'PAUSED' && (
                                    <Badge variant="secondary">
                                      {t('posts.channelSelector.statusPaused')}
                                    </Badge>
                                  )}
                                  {postChannelInfo.status === 'DELETED' && (
                                    <Badge variant="secondary" className="text-muted-foreground">
                                      <Trash2 className="me-1 size-3" />
                                      {t('posts.channelSelector.statusDeleted')}
                                    </Badge>
                                  )}
                                  {postChannelInfo.published_at && (
                                    <span className="text-xs text-muted-foreground">
                                      {new Date(postChannelInfo.published_at).toLocaleString('fa-IR')}
                                    </span>
                                  )}
                                  {postChannelInfo.status === 'PUBLISHED' && caps?.supportsDelete && (
                                    <Button
                                      type="button"
                                      variant="ghost"
                                      size="sm"
                                      className="ms-auto h-6 px-2 text-xs text-destructive hover:text-destructive"
                                      disabled={deletingChannelId === postChannelInfo.id}
                                      onClick={() => setConfirmDeleteChannelId(postChannelInfo.id)}
                                    >
                                      <Trash2 className="size-3" />
                                      {t('posts.channelSelector.deleteFromChannel')}
                                    </Button>
                                  )}
                                </div>
                              )}

                              {postChannelInfo?.error_message && (
                                <Alert variant="destructive" className="py-2">
                                  <AlertCircle className="size-3" />
                                  <AlertTitle className="text-xs">
                                    {postChannelInfo.error_message}
                                  </AlertTitle>
                                </Alert>
                              )}

                              {/* سنجاق — فقط برای پلتفرم‌هایی که واقعاً پشتیبانی می‌کنند */}
                              {caps?.supportsPin && postChannelInfo?.status !== 'DELETED' && (
                                <div className="flex items-center justify-between">
                                  <span className="text-xs font-medium">
                                    {t('posts.channelSelector.pin')}
                                  </span>
                                  <Switch
                                    size="sm"
                                    checked={channelOptions[channel.id]?.pin || false}
                                    onCheckedChange={(checked: boolean) =>
                                      setChannelOptions((prev) => ({
                                        ...prev,
                                        [channel.id]: {
                                          ...(prev[channel.id] ?? { pin: false, view_to_delete: null }),
                                          pin: checked,
                                        },
                                      }))
                                    }
                                    disabled={isLoading}
                                  />
                                </div>
                              )}

                              {/* حذف بعد از N بازدید — فقط ایتا (viewCountForDelete) این را واقعاً به API پاس می‌دهد */}
                              {caps?.supportsDeleteAfterViews && postChannelInfo?.status !== 'DELETED' && (
                                <div className="flex items-center gap-3">
                                  <span className="flex-1 text-xs font-medium">
                                    {t('posts.channelSelector.deleteAfterViews')}
                                  </span>
                                  <Input
                                    type="number"
                                    min="0"
                                    placeholder={t('posts.channelSelector.optionalPlaceholder')}
                                    value={channelOptions[channel.id]?.view_to_delete || ''}
                                    onChange={(e) =>
                                      setChannelOptions((prev) => ({
                                        ...prev,
                                        [channel.id]: {
                                          ...(prev[channel.id] ?? { pin: false, view_to_delete: null }),
                                          view_to_delete: e.target.value
                                            ? parseInt(e.target.value, 10)
                                            : null,
                                        },
                                      }))
                                    }
                                    disabled={isLoading}
                                    className="w-24 h-7 text-xs"
                                  />
                                </div>
                              )}

                              {/* محدودیت‌های پلتفرم روی پست منتشرشده */}
                              {isPublished && (
                                <div className="space-y-1 rounded-lg bg-amber-50 dark:bg-amber-900/20 p-2">
                                  {!caps?.canEditText && (
                                    <div className="flex items-center gap-1.5 text-xs text-amber-700 dark:text-amber-400">
                                      <Lock className="size-3" />
                                      {t('posts.channelSelector.editTextLocked', {
                                        platform: platformLabels[channel.platform],
                                      })}
                                    </div>
                                  )}
                                  {!caps?.canEditMedia && (
                                    <div className="flex items-center gap-1.5 text-xs text-amber-700 dark:text-amber-400">
                                      <Lock className="size-3" />
                                      {t('posts.channelSelector.editMediaLocked')}
                                    </div>
                                  )}
                                  {!caps?.canEdit && (
                                    <div className="flex items-center gap-1.5 text-xs text-amber-700 dark:text-amber-400">
                                      <Lock className="size-3" />
                                      {t('posts.channelSelector.editLocked')}
                                    </div>
                                  )}
                                </div>
                              )}

                              {/* فرمت‌بندی (بولد/ایتالیک/لینک/...) روی کپشن رسانه در برخی پلتفرم‌ها اصلاً پشتیبانی نمی‌شود */}
                              {hasMedia && contentHasFormatting && caps && !caps.preservesFormattingOnMediaCaption && (
                                <div className="flex items-center gap-1.5 rounded-lg bg-amber-50 dark:bg-amber-900/20 p-2 text-xs text-amber-700 dark:text-amber-400">
                                  <AlertCircle className="size-3 shrink-0" />
                                  {t('posts.channelSelector.formattingLostWithMedia', {
                                    platform: platformLabels[channel.platform],
                                  })}
                                </div>
                              )}
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
              <FormMessage className="mt-2" />
            </FormItem>
          )}
        />
      </CardContent>

      <AlertDialog
        open={Boolean(confirmDeleteChannelId)}
        onOpenChange={(open) => !open && setConfirmDeleteChannelId(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t('posts.channelSelector.deleteFromChannelConfirmTitle')}</AlertDialogTitle>
            <AlertDialogDescription>
              {t('posts.channelSelector.deleteFromChannelConfirmBody')}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t('posts.channelSelector.cancel')}</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive hover:bg-destructive/90"
              disabled={Boolean(deletingChannelId)}
              onClick={() => confirmDeleteChannelId && runDeleteChannel(confirmDeleteChannelId)}
            >
              {t('posts.channelSelector.deleteFromChannel')}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog open={confirmDeleteAll} onOpenChange={setConfirmDeleteAll}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t('posts.channelSelector.deleteAllChannels')}</AlertDialogTitle>
            <AlertDialogDescription>
              {t('posts.channelSelector.deleteAllChannelsConfirmBody')}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t('posts.channelSelector.cancel')}</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive hover:bg-destructive/90"
              disabled={deletingAll}
              onClick={runDeleteAllChannels}
            >
              {t('posts.channelSelector.deleteAllChannels')}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </Card>
  );
}
