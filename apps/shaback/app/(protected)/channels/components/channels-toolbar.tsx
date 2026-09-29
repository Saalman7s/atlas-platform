import { LayoutGrid, List, Search, Settings2 } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';

export type ChannelsViewMode = 'cards' | 'list';
export type ChannelsStatusFilter =
  | 'all'
  | 'connected'
  | 'inactive'
  | 'disconnected'
  | 'error';
export type ChannelsSortBy = 'latest' | 'oldest' | 'name';

interface ChannelsToolbarProps {
  visibleCount: number;
  sortBy: ChannelsSortBy;
  onSortByChange: (value: ChannelsSortBy) => void;
  searchInput: string;
  onSearchInputChange: (value: string) => void;
  statusFilter: ChannelsStatusFilter;
  onStatusFilterChange: (value: ChannelsStatusFilter) => void;
  onApplyFilter: () => void;
  viewMode: ChannelsViewMode;
  onViewModeChange: (value: ChannelsViewMode) => void;
}

export function ChannelsToolbar({
  visibleCount,
  sortBy,
  onSortByChange,
  searchInput,
  onSearchInputChange,
  statusFilter,
  onStatusFilterChange,
  onApplyFilter,
  viewMode,
  onViewModeChange,
}: ChannelsToolbarProps) {
  const { t } = useTranslation();
  return (
    <div className="flex flex-wrap items-center justify-between gap-4">
      <h3 className="text-base font-medium text-mono">
        {t('channels.toolbar.channelCount', { count: visibleCount })}
      </h3>

      <div className="flex flex-wrap items-center gap-2.5">
        {/* مرتب‌سازی */}
        <Select
          value={sortBy}
          onValueChange={(value) => onSortByChange(value as ChannelsSortBy)}
        >
          <SelectTrigger className="w-32">
            <SelectValue placeholder={t('channels.toolbar.sortPlaceholder')} />
          </SelectTrigger>
          <SelectContent className="w-36">
            <SelectItem value="latest">{t('channels.toolbar.sort.latest')}</SelectItem>
            <SelectItem value="oldest">{t('channels.toolbar.sort.oldest')}</SelectItem>
            <SelectItem value="name">{t('channels.toolbar.sort.name')}</SelectItem>
          </SelectContent>
        </Select>

        {/* جستجو */}
        <div className="relative">
          <Search className="pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder={t('channels.toolbar.searchPlaceholder')}
            value={searchInput}
            onChange={(event) => onSearchInputChange(event.target.value)}
            className="w-44 ps-9"
          />
        </div>

        {/* وضعیت */}
        <Select
          value={statusFilter}
          onValueChange={(value) =>
            onStatusFilterChange(value as ChannelsStatusFilter)
          }
        >
          <SelectTrigger className="w-32">
            <SelectValue placeholder={t('channels.toolbar.statusPlaceholder')} />
          </SelectTrigger>
          <SelectContent className="w-36">
            <SelectItem value="all">{t('channels.toolbar.status.all')}</SelectItem>
            <SelectItem value="connected">{t('channels.toolbar.status.connected')}</SelectItem>
            <SelectItem value="inactive">{t('channels.toolbar.status.inactive')}</SelectItem>
            <SelectItem value="disconnected">{t('channels.toolbar.status.disconnected')}</SelectItem>
            <SelectItem value="error">{t('channels.toolbar.status.error')}</SelectItem>
          </SelectContent>
        </Select>

        {/* اعمال فیلتر */}
        <Button variant="outline" size="sm" onClick={onApplyFilter}>
          <Settings2 className="size-4" />
          {t('channels.toolbar.applyFilter')}
        </Button>

        {/* نوع نمایش */}
        <ToggleGroup
          type="single"
          variant="outline"
          value={viewMode}
          onValueChange={(value) => value && onViewModeChange(value as ChannelsViewMode)}
        >
          <ToggleGroupItem value="cards">
            <LayoutGrid className="size-4" />
          </ToggleGroupItem>
          <ToggleGroupItem value="list">
            <List className="size-4" />
          </ToggleGroupItem>
        </ToggleGroup>
      </div>
    </div>
  );
}
