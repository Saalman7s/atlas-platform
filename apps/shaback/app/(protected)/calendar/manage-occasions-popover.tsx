'use client';

import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { CalendarPlus, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import {
  useCreateOccasion,
  useDeleteOccasion,
  useWorkspaceOccasions,
} from './use-calendar-occasions';

interface ManageOccasionsPopoverProps {
  workspaceId: string | null;
}

export function ManageOccasionsPopover({ workspaceId }: ManageOccasionsPopoverProps) {
  const { t } = useTranslation();
  const { data: occasions } = useWorkspaceOccasions(workspaceId);
  const createOccasion = useCreateOccasion(workspaceId);
  const deleteOccasion = useDeleteOccasion(workspaceId);

  const [title, setTitle] = useState('');
  const [month, setMonth] = useState('');
  const [day, setDay] = useState('');

  const handleAdd = () => {
    const jalaliMonth = Number(month);
    const jalaliDay = Number(day);
    if (!title.trim() || !jalaliMonth || !jalaliDay) return;

    createOccasion.mutate(
      { title: title.trim(), jalali_month: jalaliMonth, jalali_day: jalaliDay, recurring: true },
      {
        onSuccess: () => {
          setTitle('');
          setMonth('');
          setDay('');
        },
      },
    );
  };

  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button variant="outline" size="sm" className="gap-1.5">
          <CalendarPlus className="size-4" />
          <span className="max-sm:sr-only">{t('calendar.occasions.customButton')}</span>
        </Button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-72 space-y-3 p-3">
        <div className="text-sm font-medium">{t('calendar.occasions.popoverTitle')}</div>

        <div className="space-y-1.5 max-h-40 overflow-y-auto">
          {(occasions ?? []).length === 0 && (
            <div className="text-xs text-muted-foreground">{t('calendar.occasions.empty')}</div>
          )}
          {(occasions ?? []).map((occasion) => (
            <div key={occasion.id} className="flex items-center justify-between gap-2 text-xs">
              <span className="truncate">
                {occasion.jalali_month}/{occasion.jalali_day} — {occasion.title}
              </span>
              <Button
                variant="ghost"
                size="icon"
                className="size-6 shrink-0"
                onClick={() => deleteOccasion.mutate(occasion.id)}
              >
                <Trash2 className="size-3.5 text-destructive" />
              </Button>
            </div>
          ))}
        </div>

        <div className="space-y-2 border-t border-border pt-2">
          <Input
            placeholder={t('calendar.occasions.titlePlaceholder')}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
          />
          <div className="flex gap-2">
            <Input
              type="number"
              min={1}
              max={12}
              placeholder={t('calendar.occasions.monthPlaceholder')}
              value={month}
              onChange={(e) => setMonth(e.target.value)}
            />
            <Input
              type="number"
              min={1}
              max={31}
              placeholder={t('calendar.occasions.dayPlaceholder')}
              value={day}
              onChange={(e) => setDay(e.target.value)}
            />
          </div>
          <Button size="sm" className="w-full" onClick={handleAdd} disabled={createOccasion.isPending}>
            {t('calendar.occasions.addButton')}
          </Button>
        </div>
      </PopoverContent>
    </Popover>
  );
}
