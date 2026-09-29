// Source: frontend/app/(protected)/workspace/billing/history/components/invoicing.tsx (DataGrid list pattern, itself copied from vendor/metronic/metronic-tailwind-react-demos)
'use client';

import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  ColumnDef,
  getCoreRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  PaginationState,
  SortingState,
  useReactTable,
} from '@tanstack/react-table';
import { Badge } from '@/components/ui/badge';
import {
  Card,
  CardFooter,
  CardHeader,
  CardTable,
  CardTitle,
} from '@/components/ui/card';
import { DataGrid } from '@/components/ui/data-grid';
import { DataGridColumnHeader } from '@/components/ui/data-grid-column-header';
import { DataGridPagination } from '@/components/ui/data-grid-pagination';
import { DataGridTable } from '@/components/ui/data-grid-table';
import { ScrollArea, ScrollBar } from '@/components/ui/scroll-area';
import { ContentLoader } from '@/components/common/content-loader';
import { useWalletTransactions } from '@/hooks/use-wallet';
import type { WalletTransaction } from '@/types';
import {
  formatToman,
  formatWalletDateFa,
  toWalletTxSourceLabel,
  toWalletTxStatus,
  toWalletTxTypeLabel,
} from './wallet-utils';

interface WalletTransactionsProps {
  workspaceId?: string | null;
}

export function WalletTransactions({ workspaceId }: WalletTransactionsProps) {
  const { t } = useTranslation();
  const { data, isLoading } = useWalletTransactions(workspaceId);
  const transactions = useMemo(() => data ?? [], [data]);

  const [pagination, setPagination] = useState<PaginationState>({
    pageIndex: 0,
    pageSize: 10,
  });
  const [sorting, setSorting] = useState<SortingState>([
    { id: 'created_at', desc: true },
  ]);

  const columns = useMemo<ColumnDef<WalletTransaction>[]>(
    () => [
      {
        id: 'type',
        accessorFn: (row) => row.type,
        header: ({ column }) => (
          <DataGridColumnHeader title={t('workspace.wallet.transactions.columns.type')} column={column} />
        ),
        cell: ({ row }) => (
          <span
            className={
              row.original.type === 'credit'
                ? 'text-success font-medium'
                : 'text-destructive font-medium'
            }
          >
            {toWalletTxTypeLabel(row.original.type, t)}
          </span>
        ),
        enableSorting: true,
        size: 90,
      },
      {
        id: 'description',
        accessorFn: (row) => row.description,
        header: ({ column }) => (
          <DataGridColumnHeader title={t('workspace.wallet.transactions.columns.description')} column={column} />
        ),
        cell: ({ row }) =>
          row.original.description || toWalletTxSourceLabel(row.original.source_type, t),
        enableSorting: false,
        size: 260,
      },
      {
        id: 'amount',
        accessorFn: (row) => row.amount,
        header: ({ column }) => (
          <DataGridColumnHeader title={t('workspace.wallet.transactions.columns.amount')} column={column} />
        ),
        cell: ({ row }) => (
          <span
            className={row.original.type === 'credit' ? 'text-success' : 'text-destructive'}
          >
            {row.original.type === 'credit' ? '+' : '-'}
            {formatToman(row.original.amount, t)}
          </span>
        ),
        enableSorting: true,
        size: 150,
      },
      {
        id: 'status',
        accessorFn: (row) => row.status,
        header: ({ column }) => (
          <DataGridColumnHeader title={t('workspace.wallet.transactions.columns.status')} column={column} />
        ),
        cell: ({ row }) => {
          const status = toWalletTxStatus(row.original.status, t);
          return (
            <Badge variant={status.variant} appearance="light">
              {status.label}
            </Badge>
          );
        },
        enableSorting: true,
        size: 120,
      },
      {
        id: 'created_at',
        accessorFn: (row) => row.created_at,
        header: ({ column }) => (
          <DataGridColumnHeader title={t('workspace.wallet.transactions.columns.date')} column={column} />
        ),
        cell: ({ row }) => formatWalletDateFa(row.original.created_at),
        enableSorting: true,
        size: 170,
      },
    ],
    [t],
  );

  const table = useReactTable({
    columns,
    data: transactions,
    pageCount: Math.ceil((transactions.length || 0) / pagination.pageSize),
    getRowId: (row) => row.id,
    state: {
      pagination,
      sorting,
    },
    onPaginationChange: setPagination,
    onSortingChange: setSorting,
    getCoreRowModel: getCoreRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    getSortedRowModel: getSortedRowModel(),
  });

  return (
    <DataGrid
      table={table}
      recordCount={transactions.length || 0}
      tableLayout={{ cellBorder: true }}
    >
      <Card>
        <CardHeader>
          <CardTitle>{t('workspace.wallet.transactions.title')}</CardTitle>
        </CardHeader>
        <CardTable>
          {isLoading ? (
            <ContentLoader className="h-40" />
          ) : (
            <ScrollArea>
              <DataGridTable />
              <ScrollBar orientation="horizontal" />
            </ScrollArea>
          )}
          {!isLoading && transactions.length === 0 && (
            <div className="py-10 text-center text-sm text-secondary-foreground">
              {t('workspace.wallet.transactions.empty')}
            </div>
          )}
        </CardTable>
        <CardFooter>
          <DataGridPagination />
        </CardFooter>
      </Card>
    </DataGrid>
  );
}
