'use client';

import { useTranslation } from 'react-i18next';
import { FileDown, Settings2 } from 'lucide-react';
import { Table } from '@tanstack/react-table';
import { Button } from '@/components/ui/button';
import { CardToolbar } from '@/components/ui/card';
import { DataGridColumnVisibility } from '@/components/ui/data-grid-column-visibility';
import { IData } from './security-log-shared';

interface SecurityLogToolbarProps {
  table: Table<IData>;
  loading: boolean;
  error: string | null;
}

export function SecurityLogToolbar({
  table,
  loading,
  error,
}: SecurityLogToolbarProps) {
  const { t } = useTranslation();

  return (
    <CardToolbar>
      <div className="flex items-center gap-2.5">
        {loading && (
          <span className="text-sm text-muted-foreground">
            {t('account.security.common.loading')}
          </span>
        )}
        {error && <span className="text-sm text-destructive">{error}</span>}
      </div>
      <div className="flex items-center gap-2.5">
        <Button variant="outline" size="sm">
          <FileDown className="size-3.5" />
          {t('account.security.log.exportButton')}
        </Button>
        <DataGridColumnVisibility
          table={table}
          trigger={
            <Button variant="outline" size="sm">
              <Settings2 className="size-3.5" />
              {t('account.security.log.columnsButton')}
            </Button>
          }
        />
      </div>
    </CardToolbar>
  );
}
