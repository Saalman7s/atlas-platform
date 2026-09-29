'use client';

import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { TFunction } from 'i18next';
import { api } from '@/lib/axios';
import type { Channel } from '@/types';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';

function getStatusOptions(t: TFunction) {
  return [
    { value: 'all', label: t('calendar.filterBar.status.all') },
    { value: 'DRAFT', label: t('calendar.filterBar.status.draft') },
    { value: 'SCHEDULED', label: t('calendar.filterBar.status.scheduled') },
    { value: 'PUBLISHED', label: t('calendar.filterBar.status.published') },
    { value: 'FAILED', label: t('calendar.filterBar.status.failed') },
  ];
}

export interface CalendarFilters {
  status?: string;
  channelId?: string;
}

interface CalendarFilterBarProps {
  workspaceId: string | null;
  filters: CalendarFilters;
  onFiltersChange: (filters: CalendarFilters) => void;
}

export function CalendarFilterBar({ workspaceId, filters, onFiltersChange }: CalendarFilterBarProps) {
  const { t } = useTranslation();
  const statusOptions = getStatusOptions(t);
  const [channels, setChannels] = useState<Channel[]>([]);

  useEffect(() => {
    if (!workspaceId) return;
    api
      .get<Channel[]>(`/api/v1/workspaces/${workspaceId}/channels`)
      .then((res) => setChannels(Array.isArray(res.data) ? res.data : []))
      .catch(() => setChannels([]));
  }, [workspaceId]);

  return (
    <div className="flex items-center gap-2">
      <Select
        value={filters.status ?? 'all'}
        onValueChange={(value) =>
          onFiltersChange({ ...filters, status: value === 'all' ? undefined : value })
        }
      >
        <SelectTrigger className="w-36">
          <SelectValue placeholder={t('calendar.filterBar.statusPlaceholder')} />
        </SelectTrigger>
        <SelectContent>
          {statusOptions.map((opt) => (
            <SelectItem key={opt.value} value={opt.value}>
              {opt.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>

      <Select
        value={filters.channelId ?? 'all'}
        onValueChange={(value) =>
          onFiltersChange({ ...filters, channelId: value === 'all' ? undefined : value })
        }
      >
        <SelectTrigger className="w-36">
          <SelectValue placeholder={t('calendar.filterBar.channelPlaceholder')} />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="all">{t('calendar.filterBar.allChannels')}</SelectItem>
          {channels.map((channel) => (
            <SelectItem key={channel.id} value={channel.id}>
              {channel.channel_name}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}
