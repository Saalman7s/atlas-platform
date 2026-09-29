'use client';

import { Badge } from '@/components/ui/badge';
import { useTranslation } from '@/hooks/useTranslation';
import type { SearchPostResult } from '@/hooks/use-global-search';

const statusLabels: Record<string, string> = {
  draft: 'پیش‌نویس',
  scheduled: 'زمان‌بندی‌شده',
  publishing: 'در حال ارسال',
  published: 'منتشرشده',
  failed: 'خطا',
  cancelled: 'لغوشده',
  paused: 'متوقف‌شده',
};

const statusVariants: Record<string, 'success' | 'destructive' | 'secondary' | 'warning'> = {
  published: 'success',
  failed: 'destructive',
  scheduled: 'warning',
  publishing: 'warning',
  draft: 'secondary',
  cancelled: 'secondary',
  paused: 'secondary',
};

export function SearchResultPost({
  item,
  onSelect,
}: {
  item: SearchPostResult;
  onSelect: (id: string) => void;
}) {
  const { t } = useTranslation();

  return (
    <button
      type="button"
      onClick={() => onSelect(item.id)}
      className="flex flex-col gap-1 w-full text-start rounded-lg px-3 py-2.5 hover:bg-accent transition-colors"
    >
      <div className="flex items-center justify-between gap-2">
        <span className="text-sm font-semibold text-mono truncate">
          {item.title || t('search.untitled_post')}
        </span>
        <Badge
          size="sm"
          variant={statusVariants[item.status] ?? 'secondary'}
          appearance="light"
        >
          {statusLabels[item.status] ?? item.status}
        </Badge>
      </div>
      {item.snippet && (
        <span className="text-xs text-muted-foreground truncate">{item.snippet}</span>
      )}
    </button>
  );
}
