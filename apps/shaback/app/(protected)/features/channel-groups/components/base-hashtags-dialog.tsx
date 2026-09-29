'use client';

import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { CircleX, LoaderCircleIcon } from 'lucide-react';
import { Badge, BadgeButton } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import type { ChannelGroup } from './use-channel-groups';

export interface BaseHashtagsDialogProps {
  group: ChannelGroup | null;
  isSubmitting: boolean;
  onOpenChange: (open: boolean) => void;
  onSubmit: (hashtags: string[]) => void;
}

export function BaseHashtagsDialog({
  group,
  isSubmitting,
  onOpenChange,
  onSubmit,
}: BaseHashtagsDialogProps) {
  const { t } = useTranslation();
  const [tags, setTags] = useState<string[]>([]);
  const [inputValue, setInputValue] = useState('');

  useEffect(() => {
    if (group) setTags(group.base_hashtags);
  }, [group]);

  const addTag = (raw: string) => {
    const tag = raw.trim().replace(/^#/, '');
    if (tag && !tags.some((t) => t.toLowerCase() === tag.toLowerCase())) {
      setTags((prev) => [...prev, tag]);
    }
    setInputValue('');
  };

  const removeTag = (tag: string) => setTags((prev) => prev.filter((t) => t !== tag));

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' || e.key === ',' || e.key === '،') {
      e.preventDefault();
      addTag(inputValue);
    }
  };

  return (
    <Dialog open={!!group} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{t('channelGroups.baseHashtags.title', { name: group?.name })}</DialogTitle>
          <DialogDescription>{t('channelGroups.baseHashtags.description')}</DialogDescription>
        </DialogHeader>

        <div className="grid gap-2.5">
          <Input
            placeholder={t('channelGroups.baseHashtags.placeholder')}
            value={inputValue}
            onChange={(e) => setInputValue(e.target.value)}
            onKeyDown={handleKeyDown}
          />
          <div className="flex flex-wrap items-center gap-2">
            {tags.length === 0 ? (
              <span className="text-xs text-muted-foreground">
                {t('channelGroups.baseHashtags.empty')}
              </span>
            ) : (
              tags.map((tag) => (
                <Badge key={tag} variant="secondary" appearance="light" className="gap-1">
                  #{tag}
                  <BadgeButton onClick={() => removeTag(tag)}>
                    <CircleX className="size-3.5 text-muted-foreground" />
                  </BadgeButton>
                </Badge>
              ))
            )}
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            {t('channelGroups.cancel')}
          </Button>
          <Button onClick={() => onSubmit(tags)} disabled={isSubmitting}>
            {isSubmitting && <LoaderCircleIcon className="size-4 animate-spin me-2" />}
            {t('channelGroups.save')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
