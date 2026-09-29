import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/button';

interface ChannelsPaginationProps {
  pageIndex: number;
  totalPages: number;
  onPageIndexChange: (updater: (prev: number) => number) => void;
}

export function ChannelsPagination({
  pageIndex,
  totalPages,
  onPageIndexChange,
}: ChannelsPaginationProps) {
  const { t } = useTranslation();
  return (
    <div className="flex items-center justify-center gap-2">
      <Button
        variant="outline"
        size="sm"
        mode="icon"
        onClick={() => onPageIndexChange((p) => Math.max(0, p - 1))}
        disabled={pageIndex === 0}
      >
        <ChevronRight className="size-4" />
      </Button>
      <span className="text-sm text-muted-foreground">
        {t('channels.pagination.pageIndicator', { current: pageIndex + 1, total: totalPages })}
      </span>
      <Button
        variant="outline"
        size="sm"
        mode="icon"
        onClick={() => onPageIndexChange((p) => Math.min(totalPages - 1, p + 1))}
        disabled={pageIndex >= totalPages - 1}
      >
        <ChevronLeft className="size-4" />
      </Button>
    </div>
  );
}
