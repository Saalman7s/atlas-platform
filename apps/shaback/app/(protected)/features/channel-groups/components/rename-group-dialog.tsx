'use client';

import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { LoaderCircleIcon } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import type { ChannelGroup } from './use-channel-groups';

export interface RenameGroupDialogProps {
  group: ChannelGroup | null;
  isSubmitting: boolean;
  onOpenChange: (open: boolean) => void;
  onSubmit: (name: string) => void;
}

export function RenameGroupDialog({
  group,
  isSubmitting,
  onOpenChange,
  onSubmit,
}: RenameGroupDialogProps) {
  const { t } = useTranslation();
  const [name, setName] = useState('');

  useEffect(() => {
    if (group) setName(group.name);
  }, [group]);

  return (
    <Dialog open={!!group} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{t('channelGroups.rename.title')}</DialogTitle>
        </DialogHeader>
        <Input value={name} onChange={(e) => setName(e.target.value)} />
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            {t('channelGroups.cancel')}
          </Button>
          <Button
            onClick={() => name.trim() && onSubmit(name.trim())}
            disabled={!name.trim() || isSubmitting}
          >
            {isSubmitting && <LoaderCircleIcon className="size-4 animate-spin me-2" />}
            {t('channelGroups.save')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
