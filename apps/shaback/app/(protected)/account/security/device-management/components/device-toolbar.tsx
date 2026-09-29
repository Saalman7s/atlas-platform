'use client';

import { useTranslation } from 'react-i18next';
import { LogOut, Search, Settings2, X } from 'lucide-react';
import { Table } from '@tanstack/react-table';
import { Button } from '@/components/ui/button';
import { CardToolbar } from '@/components/ui/card';
import { DataGridColumnVisibility } from '@/components/ui/data-grid-column-visibility';
import { Input } from '@/components/ui/input';
import { IData } from './device-shared';

interface DeviceToolbarProps {
  table: Table<IData>;
  searchQuery: string;
  setSearchQuery: (value: string) => void;
  loading: boolean;
  error: string | null;
  onRevokeAllClick: () => void;
}

export function DeviceToolbar({
  table,
  searchQuery,
  setSearchQuery,
  loading,
  error,
  onRevokeAllClick,
}: DeviceToolbarProps) {
  const { t } = useTranslation();

  return (
    <CardToolbar>
      <div className="flex items-center gap-2.5">
        <div className="relative">
          <Search className="size-4 text-muted-foreground absolute start-3 top-1/2 -translate-y-1/2" />
          <Input
            placeholder={t('account.security.deviceManagement.searchPlaceholder')}
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="ps-9 w-40"
          />
          {searchQuery.length > 0 && (
            <Button
              mode="icon"
              variant="ghost"
              className="absolute end-1.5 top-1/2 -translate-y-1/2 h-6 w-6"
              onClick={() => setSearchQuery('')}
            >
              <X />
            </Button>
          )}
        </div>
      </div>
      <div className="flex items-center gap-2.5">
        {loading && (
          <span className="text-sm text-muted-foreground">
            {t('account.security.common.loading')}
          </span>
        )}
        {error && <span className="text-sm text-destructive">{error}</span>}
        <DataGridColumnVisibility
          table={table}
          trigger={
            <Button variant="outline" size="sm">
              <Settings2 className="size-3.5" />
              {t('account.security.deviceManagement.columnsButton')}
            </Button>
          }
        />
        <Button variant="destructive" size="sm" onClick={onRevokeAllClick}>
          <LogOut className="size-3.5" />
          {t('account.security.deviceManagement.revokeAllButton')}
        </Button>
      </div>
    </CardToolbar>
  );
}
