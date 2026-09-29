'use client';

import { LayoutGrid, List, Search, Settings2, X } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Badge, BadgeButton } from '@/components/ui/badge';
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
import { getSortOptions } from './posts-list-shared';
import type { CategoryOption } from './post-form-shared';

export interface PostsFilterBarProps {
  resultCount: number;
  fixedStatus?: 'SCHEDULED' | 'DRAFT';
  sort: string;
  onSortChange: (value: string) => void;
  searchInput: string;
  onSearchInputChange: (value: string) => void;
  onApplyFilters: () => void;
  status: string;
  onStatusChange: (value: string) => void;
  categories: CategoryOption[];
  categoryId: string;
  onCategoryChange: (value: string) => void;
  hashtag: string;
  onClearHashtag: () => void;
  viewMode: 'cards' | 'list';
  onViewModeChange: (value: 'cards' | 'list') => void;
}

export function PostsFilterBar({
  resultCount,
  fixedStatus,
  sort,
  onSortChange,
  searchInput,
  onSearchInputChange,
  onApplyFilters,
  status,
  onStatusChange,
  categories,
  categoryId,
  onCategoryChange,
  hashtag,
  onClearHashtag,
  viewMode,
  onViewModeChange,
}: PostsFilterBarProps) {
  const { t } = useTranslation();
  return (
    <div className="flex items-center justify-between gap-2.5 flex-wrap">
      <div className="flex items-center gap-2.5 flex-wrap">
        <h3 className="text-base text-mono font-medium">
          {t('posts.filterBar.resultCount', { count: resultCount })}
        </h3>
        {hashtag && (
          <Badge variant="info" appearance="light">
            {t('posts.filterBar.hashtagFilterLabel', { tag: hashtag })}
            <BadgeButton onClick={onClearHashtag}>
              <X />
            </BadgeButton>
          </Badge>
        )}
      </div>
      <div className="flex items-center flex-wrap gap-2.5">
        {/* مرتب‌سازی */}
        <Select value={sort} onValueChange={onSortChange}>
          <SelectTrigger className="w-36">
            <SelectValue placeholder={t('posts.filterBar.sortPlaceholder')} />
          </SelectTrigger>
          <SelectContent>
            {getSortOptions(t).map((opt) => (
              <SelectItem key={opt.value} value={opt.value}>
                {opt.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        {/* جستجو */}
        <div className="flex relative">
          <Search className="size-4 text-muted-foreground absolute start-3 top-1/2 -translate-y-1/2" />
          <Input
            placeholder={t('posts.filterBar.searchPlaceholder')}
            value={searchInput}
            onChange={(e) => onSearchInputChange(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') onApplyFilters();
            }}
            className="ps-9 w-40"
          />
        </div>

        {/* وضعیت — فقط در صفحه همه پست‌ها */}
        {!fixedStatus && (
          <Select value={status} onValueChange={onStatusChange}>
            <SelectTrigger className="w-28">
              <SelectValue placeholder={t('posts.filterBar.statusPlaceholder')} />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">{t('posts.filterBar.status.all')}</SelectItem>
              <SelectItem value="DRAFT">{t('posts.filterBar.status.draft')}</SelectItem>
              <SelectItem value="SCHEDULED">{t('posts.filterBar.status.scheduled')}</SelectItem>
              <SelectItem value="PUBLISHING">{t('posts.filterBar.status.publishing')}</SelectItem>
              <SelectItem value="PUBLISHED">{t('posts.filterBar.status.published')}</SelectItem>
              <SelectItem value="FAILED">{t('posts.filterBar.status.failed')}</SelectItem>
              <SelectItem value="CANCELLED">{t('posts.filterBar.status.cancelled')}</SelectItem>
            </SelectContent>
          </Select>
        )}

        {/* دسته‌بندی */}
        {categories.length > 0 && (
          <Select value={categoryId} onValueChange={onCategoryChange}>
            <SelectTrigger className="w-36">
              <SelectValue placeholder={t('posts.filterBar.categoryPlaceholder')} />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">{t('posts.filterBar.allCategories')}</SelectItem>
              {categories.map((category) => (
                <SelectItem key={category.id} value={category.id}>
                  {category.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        )}

        {/* دکمه اعمال فیلتر */}
        <Button variant="outline" onClick={onApplyFilters}>
          <Settings2 size={16} />
          {t('posts.filterBar.applyFilters')}
        </Button>

        {/* نمای کارت / لیست */}
        <ToggleGroup
          type="single"
          variant="outline"
          value={viewMode}
          onValueChange={(v) => v && onViewModeChange(v as 'cards' | 'list')}
        >
          <ToggleGroupItem value="cards" title={t('posts.filterBar.cardsViewTitle')}>
            <LayoutGrid size={16} />
          </ToggleGroupItem>
          <ToggleGroupItem value="list" title={t('posts.filterBar.listViewTitle')}>
            <List size={16} />
          </ToggleGroupItem>
        </ToggleGroup>
      </div>
    </div>
  );
}
