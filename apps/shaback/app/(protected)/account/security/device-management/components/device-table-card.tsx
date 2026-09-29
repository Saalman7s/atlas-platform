'use client';

import { useTranslation } from 'react-i18next';
import { Table } from '@tanstack/react-table';
import {
  Card,
  CardFooter,
  CardHeader,
  CardTable,
} from '@/components/ui/card';
import { DataGrid } from '@/components/ui/data-grid';
import { DataGridPagination } from '@/components/ui/data-grid-pagination';
import { DataGridTable } from '@/components/ui/data-grid-table';
import { ScrollArea, ScrollBar } from '@/components/ui/scroll-area';
import { IData } from './device-shared';
import { DeviceToolbar } from './device-toolbar';

interface DeviceTableCardProps {
  table: Table<IData>;
  recordCount: number;
  searchQuery: string;
  setSearchQuery: (value: string) => void;
  loading: boolean;
  error: string | null;
  onRevokeAllClick: () => void;
}

export function DeviceTableCard({
  table,
  recordCount,
  searchQuery,
  setSearchQuery,
  loading,
  error,
  onRevokeAllClick,
}: DeviceTableCardProps) {
  const { t } = useTranslation();

  return (
    <DataGrid
      table={table}
      recordCount={recordCount}
      tableLayout={{
        columnsPinnable: true,
        columnsMovable: true,
        columnsVisibility: true,
        cellBorder: true,
      }}
    >
      <Card>
        <CardHeader>
          <h3 className="text-base font-semibold text-foreground">
            {t('account.security.deviceManagement.cardTitle')}
          </h3>
          <p className="text-sm text-muted-foreground">
            {t('account.security.deviceManagement.cardDescription')}
          </p>
          <DeviceToolbar
            table={table}
            searchQuery={searchQuery}
            setSearchQuery={setSearchQuery}
            loading={loading}
            error={error}
            onRevokeAllClick={onRevokeAllClick}
          />
        </CardHeader>
        <CardTable>
          <ScrollArea>
            <DataGridTable />
            <ScrollBar orientation="horizontal" />
          </ScrollArea>
        </CardTable>
        <CardFooter>
          <DataGridPagination />
        </CardFooter>
      </Card>
    </DataGrid>
  );
}
