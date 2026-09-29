'use client';

import { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { ArrowDown, ArrowUp, LoaderCircleIcon } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Textarea } from '@/components/ui/textarea';
import { ScrollArea } from '@/components/ui/scroll-area';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { sanitizeHtml } from '@/components/common/sanitize-html';
import { getPlatformLabel } from '@/app/(protected)/account/home/profile/components/constants';
import type { ChannelGroup, SignatureElementType, SignatureSettings } from './use-channel-groups';
import { emptySignatureSettings, fetchSignaturePreview } from './use-channel-groups';

export interface SignatureSettingsDialogProps {
  group: ChannelGroup | null;
  workspaceId: string | null;
  isSubmitting: boolean;
  onOpenChange: (open: boolean) => void;
  onSubmit: (settings: SignatureSettings) => void;
}

export function SignatureSettingsDialog({
  group,
  workspaceId,
  isSubmitting,
  onOpenChange,
  onSubmit,
}: SignatureSettingsDialogProps) {
  const { t } = useTranslation();
  const platformLabel = useMemo(() => getPlatformLabel(t), [t]);
  const [settings, setSettings] = useState<SignatureSettings>(emptySignatureSettings());
  const [previewChannelId, setPreviewChannelId] = useState<string>('');
  const [preview, setPreview] = useState<{
    html: string;
    fits: boolean;
    length: number;
    limit: number;
  } | null>(null);
  const [previewLoading, setPreviewLoading] = useState(false);

  useEffect(() => {
    if (!group) return;
    setSettings(group.signature_settings ?? emptySignatureSettings());
    setPreviewChannelId(group.channels[0]?.id ?? '');
  }, [group]);

  const elementLabels: Record<SignatureElementType, string> = useMemo(
    () => ({
      comments_link: t('channelGroups.signature.element.comments_link'),
      cross_platform_links: t('channelGroups.signature.element.cross_platform_links'),
      support_handle: t('channelGroups.signature.element.support_handle'),
      invite_link: t('channelGroups.signature.element.invite_link'),
      custom_text: t('channelGroups.signature.element.custom_text'),
    }),
    [t],
  );

  useEffect(() => {
    if (!group || !workspaceId || !previewChannelId) {
      setPreview(null);
      return;
    }
    let cancelled = false;
    setPreviewLoading(true);
    const timer = setTimeout(async () => {
      try {
        const result = await fetchSignaturePreview(workspaceId, previewChannelId, {
          signatureSettingsOverride: settings,
        });
        if (!cancelled) {
          setPreview({
            html: result.signature_html,
            fits: result.fits,
            length: result.estimated_length,
            limit: result.limit,
          });
        }
      } catch {
        if (!cancelled) setPreview(null);
      } finally {
        if (!cancelled) setPreviewLoading(false);
      }
    }, 400);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [group, workspaceId, previewChannelId, settings]);

  const moveElement = (index: number, direction: -1 | 1) => {
    setSettings((prev) => {
      const target = index + direction;
      if (target < 0 || target >= prev.elements.length) return prev;
      const elements = [...prev.elements];
      [elements[index], elements[target]] = [elements[target], elements[index]];
      return { ...prev, elements };
    });
  };

  const toggleElement = (index: number, enabled: boolean) => {
    setSettings((prev) => {
      const elements = [...prev.elements];
      elements[index] = { ...elements[index], enabled };
      return { ...prev, elements };
    });
  };

  const setChannelLink = (
    channelId: string,
    field: 'comments_link' | 'invite_link',
    value: string,
  ) => {
    setSettings((prev) => ({
      ...prev,
      per_channel: {
        ...prev.per_channel,
        [channelId]: { ...prev.per_channel[channelId], [field]: value },
      },
    }));
  };

  return (
    <Dialog open={!!group} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>{t('channelGroups.signature.title', { name: group?.name })}</DialogTitle>
        </DialogHeader>
        <DialogBody className="p-0">
          <ScrollArea className="max-h-[65vh]">
            <div className="grid gap-5 px-1 pb-1">
              <p className="text-sm text-muted-foreground">
                {t('channelGroups.signature.description')}
              </p>

              <div className="flex items-center gap-2">
                <Switch
                  checked={settings.enabled}
                  onCheckedChange={(enabled) => setSettings((prev) => ({ ...prev, enabled }))}
                />
                <Label>{t('channelGroups.signature.enabledLabel')}</Label>
              </div>

              <div className="grid gap-2">
                <Label>{t('channelGroups.signature.elementsTitle')}</Label>
                <p className="text-xs text-muted-foreground">
                  {t('channelGroups.signature.elementsHint')}
                </p>
                <div className="grid gap-1.5">
                  {settings.elements.map((element, index) => (
                    <div
                      key={element.type}
                      className="flex items-center gap-2 rounded border border-border p-2"
                    >
                      <Switch
                        checked={element.enabled}
                        onCheckedChange={(checked) => toggleElement(index, checked)}
                      />
                      <span className="flex-1 text-sm">{elementLabels[element.type]}</span>
                      <Button
                        size="icon"
                        variant="ghost"
                        type="button"
                        disabled={index === 0}
                        onClick={() => moveElement(index, -1)}
                      >
                        <ArrowUp className="size-4" />
                      </Button>
                      <Button
                        size="icon"
                        variant="ghost"
                        type="button"
                        disabled={index === settings.elements.length - 1}
                        onClick={() => moveElement(index, 1)}
                      >
                        <ArrowDown className="size-4" />
                      </Button>
                    </div>
                  ))}
                </div>
              </div>

              <div className="grid gap-2">
                <Label>{t('channelGroups.signature.supportHandleLabel')}</Label>
                <Input
                  value={settings.support_handle ?? ''}
                  placeholder={t('channelGroups.signature.supportHandlePlaceholder')}
                  onChange={(e) =>
                    setSettings((prev) => ({ ...prev, support_handle: e.target.value }))
                  }
                />
              </div>

              <div className="grid gap-2">
                <Label>{t('channelGroups.signature.customTextLabel')}</Label>
                <Textarea
                  value={settings.custom_text ?? ''}
                  placeholder={t('channelGroups.signature.customTextPlaceholder')}
                  onChange={(e) => setSettings((prev) => ({ ...prev, custom_text: e.target.value }))}
                  rows={2}
                />
              </div>

              <div className="grid gap-2">
                <Label>{t('channelGroups.signature.crossPlatformLabelLabel')}</Label>
                <Input
                  value={settings.cross_platform_label ?? ''}
                  placeholder={t('channelGroups.signature.crossPlatformLabelPlaceholder')}
                  onChange={(e) =>
                    setSettings((prev) => ({ ...prev, cross_platform_label: e.target.value }))
                  }
                />
              </div>

              <div className="grid gap-2">
                <Label>{t('channelGroups.signature.separatorLabel')}</Label>
                <Select
                  value={settings.separator}
                  onValueChange={(value: 'none' | 'divider') =>
                    setSettings((prev) => ({ ...prev, separator: value }))
                  }
                >
                  <SelectTrigger className="max-w-xs">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="divider">
                      {t('channelGroups.signature.separatorDivider')}
                    </SelectItem>
                    <SelectItem value="none">{t('channelGroups.signature.separatorNone')}</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {group && group.channels.length > 0 && (
                <div className="grid gap-2">
                  <Label>{t('channelGroups.signature.perChannelTitle')}</Label>
                  <p className="text-xs text-muted-foreground">
                    {t('channelGroups.signature.perChannelHint')}
                  </p>
                  <div className="grid gap-2">
                    {group.channels.map((channel) => (
                      <div key={channel.id} className="grid gap-1.5 rounded border border-border p-2">
                        <span className="text-xs font-medium text-muted-foreground">
                          {channel.channel_name} · {platformLabel[channel.platform] ?? channel.platform}
                        </span>
                        <Input
                          value={settings.per_channel[channel.id]?.comments_link ?? ''}
                          placeholder={t('channelGroups.signature.commentsLinkPlaceholder')}
                          onChange={(e) => setChannelLink(channel.id, 'comments_link', e.target.value)}
                        />
                        <Input
                          value={settings.per_channel[channel.id]?.invite_link ?? ''}
                          placeholder={t('channelGroups.signature.inviteLinkPlaceholder')}
                          onChange={(e) => setChannelLink(channel.id, 'invite_link', e.target.value)}
                        />
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div className="grid gap-2 border-t pt-4">
                <div className="flex items-center justify-between">
                  <Label>{t('channelGroups.signature.previewTitle')}</Label>
                  {group && group.channels.length > 1 && (
                    <Select value={previewChannelId} onValueChange={setPreviewChannelId}>
                      <SelectTrigger className="h-8 max-w-48 text-xs">
                        <SelectValue placeholder={t('channelGroups.signature.previewChannelLabel')} />
                      </SelectTrigger>
                      <SelectContent>
                        {group.channels.map((channel) => (
                          <SelectItem key={channel.id} value={channel.id}>
                            {channel.channel_name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  )}
                </div>
                <div className="rounded-lg border border-dashed border-border p-3 text-sm min-h-16">
                  {previewLoading ? (
                    <LoaderCircleIcon className="size-4 animate-spin text-muted-foreground" />
                  ) : preview?.html ? (
                    <div
                      className="[&_p]:my-1 [&_a]:text-primary [&_a]:underline"
                      dangerouslySetInnerHTML={{ __html: sanitizeHtml(preview.html) }}
                    />
                  ) : (
                    <span className="text-muted-foreground">
                      {t('channelGroups.signature.previewEmpty')}
                    </span>
                  )}
                </div>
                {preview?.html && (
                  <p className={`text-xs ${preview.fits ? 'text-muted-foreground' : 'text-destructive'}`}>
                    {preview.fits
                      ? t('channelGroups.signature.previewLength', {
                          length: preview.length,
                          limit: preview.limit,
                        })
                      : t('channelGroups.signature.previewOverflow')}
                  </p>
                )}
              </div>
            </div>
          </ScrollArea>
        </DialogBody>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            {t('channelGroups.cancel')}
          </Button>
          <Button onClick={() => onSubmit(settings)} disabled={isSubmitting}>
            {isSubmitting && <LoaderCircleIcon className="size-4 animate-spin me-2" />}
            {t('channelGroups.save')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
