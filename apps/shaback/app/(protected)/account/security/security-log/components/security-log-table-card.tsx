'use client';

import { useTranslation } from 'react-i18next';
import { Search, X } from 'lucide-react';
import { Table } from '@tanstack/react-table';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardFooter,
  CardHeader,
  CardHeading,
  CardTable,
} from '@/components/ui/card';
import { DataGrid } from '@/components/ui/data-grid';
import { DataGridPagination } from '@/components/ui/data-grid-pagination';
import { DataGridTable } from '@/components/ui/data-grid-table';
import { Input } from '@/components/ui/input';
import { ScrollArea, ScrollBar } from '@/components/ui/scroll-area';
import { IData } from './security-log-shared';
import { SecurityLogFilterPopover } from './security-log-filter-popover';
import { SecurityLogToolbar } from './security-log-toolbar';

interface SecurityLogTableCardProps {
  table: Table<IData>;
  recordCount: number;
  searchQuery: string;
  setSearchQuery: (value: string) => void;
  loading: boolean;
  error: string | null;
  selectedSeverities: string[];
  severityCounts: Record<string, number>;
  onSeverityChange: (checked: boolean, severity: string) => void;
}

export function SecurityLogTableCard({
  table,
  recordCount,
  searchQuery,
  setSearchQuery,
  loading,
  error,
  selectedSeverities,
  severityCounts,
  onSeverityChange,
}: SecurityLogTableCardProps) {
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
          <CardHeading>
            <div className="flex items-center gap-2.5">
              <div className="relative">
                <Search className="size-4 text-muted-foreground absolute start-3 top-1/2 -translate-y-1/2" />
                <Input
                  placeholder={t('account.security.log.searchPlaceholder')}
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
              <SecurityLogFilterPopover
                selectedSeverities={selectedSeverities}
                severityCounts={severityCounts}
                onSeverityChange={onSeverityChange}
              />
            </div>
          </CardHeading>
          <SecurityLogToolbar table={table} loading={loading} error={error} />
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
