'use client';

import { useTranslation } from 'react-i18next';
import { Button } from '@/components/ui/button';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { pageSizeOptions } from './posts-list-shared';

export interface PostsPaginationFooterProps {
  pageIndex: number;
  pageSize: number;
  onPageSizeChange: (size: number) => void;
  hasNextPage: boolean;
  isLoading: boolean;
  onPrevPage: () => void;
  onNextPage: () => void;
}

export function PostsPaginationFooter({
  pageIndex,
  pageSize,
  onPageSizeChange,
  hasNextPage,
  isLoading,
  onPrevPage,
  onNextPage,
}: PostsPaginationFooterProps) {
  const { t } = useTranslation();
  return (
    <>
      <div className="text-sm text-muted-foreground">
        {t('posts.pageLabel', { page: pageIndex + 1 })}
      </div>
      <div className="flex items-center gap-2">
        <Select
          value={String(pageSize)}
          onValueChange={(v) => onPageSizeChange(Number(v))}
        >
          <SelectTrigger className="w-28">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {pageSizeOptions.map((size) => (
              <SelectItem key={size} value={String(size)}>
                {size} ردیف
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Button
          variant="outline"
          size="sm"
          onClick={onPrevPage}
          disabled={pageIndex === 0 || isLoading}
        >
          قبلی
        </Button>
        <Button
          variant="outline"
          size="sm"
          onClick={onNextPage}
          disabled={!hasNextPage || isLoading}
        >
          بعدی
        </Button>
      </div>
    </>
  );
}
