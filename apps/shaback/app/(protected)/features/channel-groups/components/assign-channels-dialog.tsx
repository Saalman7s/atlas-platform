'use client';

import { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { LoaderCircleIcon } from 'lucide-react';
import type { Channel } from '@/types';
import { getPlatformLabel } from '@/app/(protected)/account/home/profile/components/constants';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import type { ChannelGroup } from './use-channel-groups';

export interface AssignChannelsDialogProps {
  group: ChannelGroup | null;
  channels: Channel[];
  /** channel_id -> name of the group it currently belongs to (any group, including this one) */
  currentGroupNameByChannelId: Record<string, string>;
  isSubmitting: boolean;
  onOpenChange: (open: boolean) => void;
  onSubmit: (channelIds: string[]) => void;
}

export function AssignChannelsDialog({
  group,
  channels,
  currentGroupNameByChannelId,
  isSubmitting,
  onOpenChange,
  onSubmit,
}: AssignChannelsDialogProps) {
  const { t } = useTranslation();
  const platformLabel = useMemo(() => getPlatformLabel(t), [t]);
  const [selected, setSelected] = useState<string[]>([]);

  useEffect(() => {
    if (group) setSelected(group.channels.map((c) => c.id));
  }, [group]);

  return (
    <Dialog open={!!group} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>{t('channelGroups.assign.title', { name: group?.name })}</DialogTitle>
        </DialogHeader>
        <DialogBody className="grid gap-2 max-h-96 overflow-y-auto">
          {channels.length === 0 && (
            <div className="py-6 text-center text-sm text-muted-foreground">
              {t('channelGroups.noChannels')}
            </div>
          )}
          {channels.map((channel) => {
            const otherGroupName =
              group && currentGroupNameByChannelId[channel.id] !== group.name
                ? currentGroupNameByChannelId[channel.id]
                : undefined;
            return (
              <label
                key={channel.id}
                className="flex items-center gap-2 rounded border border-border p-2 text-sm"
              >
                <Checkbox
                  checked={selected.includes(channel.id)}
                  onCheckedChange={(checked) => {
                    setSelected((prev) =>
                      checked ? [...prev, channel.id] : prev.filter((id) => id !== channel.id),
                    );
                  }}
                />
                <span className="font-medium">{channel.channel_name}</span>
                <span className="text-xs text-muted-foreground">
                  {platformLabel[channel.platform] ?? channel.platform}
                </span>
                {otherGroupName && (
                  <span className="text-xs text-warning">
                    {t('channelGroups.assign.movingFrom', { name: otherGroupName })}
                  </span>
                )}
              </label>
            );
          })}
        </DialogBody>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            {t('channelGroups.cancel')}
          </Button>
          <Button onClick={() => onSubmit(selected)} disabled={isSubmitting}>
            {isSubmitting && <LoaderCircleIcon className="size-4 animate-spin me-2" />}
            {t('channelGroups.save')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
