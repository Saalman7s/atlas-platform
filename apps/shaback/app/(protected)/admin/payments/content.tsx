// Source: vendor/metronic/metronic-tailwind-react-demos/app/(protected)/user-management/users/components/user-list.tsx
'use client';

import { useEffect, useState, useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { api } from '@/lib/axios';
import { useAccessStore } from '@/store/accessStore';
import {
  ColumnDef,
  getCoreRowModel,
  getFilteredRowModel,
  getPaginationRowModel,
  SortingState,
  useReactTable,
  PaginationState,
} from '@tanstack/react-table';
import { Alert, AlertIcon, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Card, CardFooter, CardHeader, CardTable } from '@/components/ui/card';
import { DataGrid } from '@/components/ui/data-grid';
import { DataGridTable } from '@/components/ui/data-grid-table';
import { DataGridPagination } from '@/components/ui/data-grid-pagination';
import { DataGridColumnHeader } from '@/components/ui/data-grid-column-header';
import { ScrollArea, ScrollBar } from '@/components/ui/scroll-area';
import { Skeleton } from '@/components/ui/skeleton';
import { Badge } from '@/components/ui/badge';
import { LoaderCircleIcon } from 'lucide-react';
import { RiErrorWarningFill } from '@remixicon/react';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import type { TFunction } from 'i18next';
import { formatDateTime } from '@/lib/helpers';
import { formatPriceToman } from '@/app/(protected)/workspace/billing/shared/billing-utils';

interface AdminPayment {
  id: string;
  workspace_id: string;
  plan_id: string | null;
  user_id: string | null;
  gateway: string;
  status: string;
  amount: number;
  currency: string;
  invoice_number: string;
  created_at: string;
  paid_at: string | null;
}

const getStatusLabels = (t: TFunction): Record<string, string> => ({
  initiated: t('admin.payments.statusLabels.initiated'),
  pending: t('admin.payments.statusLabels.pending'),
  success: t('admin.payments.statusLabels.success'),
  failed: t('admin.payments.statusLabels.failed'),
  cancelled: t('admin.payments.statusLabels.cancelled'),
  expired: t('admin.payments.statusLabels.expired'),
});

const getGatewayLabels = (t: TFunction): Record<string, string> => ({
  zibal: t('admin.payments.gatewayLabels.zibal'),
  card_to_card: t('admin.payments.gatewayLabels.cardToCard'),
  eitaa_wallet: t('admin.payments.gatewayLabels.eitaaWallet'),
  bale_wallet: t('admin.payments.gatewayLabels.baleWallet'),
  other: t('admin.payments.gatewayLabels.other'),
});

export function PaymentsContent() {
  const { t } = useTranslation();
  const permissions = useAccessStore((state) => state.permissions);
  const fetchAccess = useAccessStore((state) => state.fetchAccess);
  const [items, setItems] = useState<AdminPayment[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [pagination, setPagination] = useState<PaginationState>({
    pageIndex: 0,
    pageSize: 10,
  });
  const [sorting, setSorting] = useState<SortingState>([
    { id: 'created_at', desc: true },
  ]);

  const statusLabels = getStatusLabels(t);
  const gatewayLabels = getGatewayLabels(t);
  const canRead = permissions.includes('plans.read');

  useEffect(() => {
    fetchAccess();
  }, [fetchAccess]);

  useEffect(() => {
    if (!canRead) return;

    const fetchData = async () => {
      setIsLoading(true);
      setError(null);
      try {
        const { data } = await api.get<AdminPayment[]>(
          '/api/v1/admin/payments',
          { params: statusFilter !== 'all' ? { status: statusFilter } : {} },
        );
        setItems(data);
      } catch (err: unknown) {
        const message =
          (err as { response?: { data?: { detail?: string } } })?.response?.data
            ?.detail || t('admin.payments.fetchError');
        setError(message);
      } finally {
        setIsLoading(false);
      }
    };

    fetchData();
  }, [canRead, statusFilter, t]);

  // Define columns
  const columns = useMemo<ColumnDef<AdminPayment>[]>(
    () => [
      {
        accessorKey: 'invoice_number',
        id: 'invoice_number',
        header: ({ column }) => (
          <DataGridColumnHeader title={t('admin.payments.columns.invoiceNumber')} visibility={true} column={column} />
        ),
        cell: ({ row }) => {
          const payment = row.original;
          return (
            <span className="font-mono text-sm">{payment.invoice_number}</span>
          );
        },
        size: 180,
        meta: {
          headerTitle: t('admin.payments.columns.invoiceNumber'),
          skeleton: <Skeleton className="h-4 w-32" />,
        },
        enableSorting: true,
      },
      {
        accessorKey: 'amount',
        id: 'amount',
        header: ({ column }) => (
          <DataGridColumnHeader title={t('admin.payments.columns.amount')} visibility={true} column={column} />
        ),
        cell: ({ row }) => {
          const payment = row.original;
          return <span className="font-medium">{formatPriceToman(payment.amount, t)}</span>;
        },
        size: 140,
        meta: {
          headerTitle: t('admin.payments.columns.amount'),
          skeleton: <Skeleton className="h-4 w-24" />,
        },
        enableSorting: true,
      },
      {
        accessorKey: 'gateway',
        id: 'gateway',
        header: ({ column }) => (
          <DataGridColumnHeader title={t('admin.payments.columns.gateway')} visibility={true} column={column} />
        ),
        cell: ({ row }) => {
          const payment = row.original;
          return (
            <span className="text-sm text-muted-foreground">
              {gatewayLabels[payment.gateway] || payment.gateway}
            </span>
          );
        },
        size: 120,
        meta: {
          headerTitle: t('admin.payments.columns.gateway'),
          skeleton: <Skeleton className="h-4 w-20" />,
        },
        enableSorting: true,
      },
      {
        accessorKey: 'status',
        id: 'status',
        header: ({ column }) => (
          <DataGridColumnHeader title={t('admin.payments.columns.status')} visibility={true} column={column} />
        ),
        cell: ({ row }) => {
          const payment = row.original;
          return (
            <Badge
              variant={
                payment.status === 'success'
                  ? 'success'
                  : payment.status === 'failed' || payment.status === 'expired'
                    ? 'destructive'
                    : 'secondary'
              }
            >
              {statusLabels[payment.status] || payment.status}
            </Badge>
          );
        },
        size: 120,
        meta: {
          headerTitle: t('admin.payments.columns.status'),
          skeleton: <Skeleton className="h-5 w-16" />,
        },
        enableSorting: true,
      },
      {
        accessorKey: 'created_at',
        id: 'created_at',
        header: ({ column }) => (
          <DataGridColumnHeader title={t('admin.payments.columns.createdAt')} visibility={true} column={column} />
        ),
        cell: ({ row }) => {
          const payment = row.original;
          return (
            <span className="text-sm text-muted-foreground">
              {formatDateTime(payment.created_at)}
            </span>
          );
        },
        size: 160,
        meta: {
          headerTitle: t('admin.payments.columns.createdAt'),
          skeleton: <Skeleton className="h-4 w-28" />,
        },
        enableSorting: true,
      },
      {
        accessorKey: 'paid_at',
        id: 'paid_at',
        header: ({ column }) => (
          <DataGridColumnHeader title={t('admin.payments.columns.paidAt')} visibility={true} column={column} />
        ),
        cell: ({ row }) => {
          const payment = row.original;
          return (
            <span className="text-sm text-muted-foreground">
              {payment.paid_at ? formatDateTime(payment.paid_at) : '—'}
            </span>
          );
        },
        size: 160,
        meta: {
          headerTitle: t('admin.payments.columns.paidAt'),
          skeleton: <Skeleton className="h-4 w-28" />,
        },
        enableSorting: true,
      },
    ],
    [t, statusLabels, gatewayLabels],
  );

  // Create table instance
  const table = useReactTable({
    data: items,
    columns,
    getCoreRowModel: getCoreRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    onPaginationChange: setPagination,
    onSortingChange: setSorting,
    state: {
      pagination,
      sorting,
    },
    manualPagination: false,
    manualSorting: false,
  });

  // Toolbar component
  const DataGridToolbar = () => {
    return (
      <CardHeader>
        <div className="flex items-center gap-4">
          <Select value={statusFilter} onValueChange={setStatusFilter} disabled={isLoading}>
            <SelectTrigger className="w-[180px]">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">{t('admin.payments.allStatus')}</SelectItem>
              {Object.entries(statusLabels).map(([value, label]) => (
                <SelectItem key={value} value={value}>
                  {label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </CardHeader>
    );
  };

  if (!canRead) {
    return (
      <Alert variant="destructive">
        <AlertIcon>
          <RiErrorWarningFill />
        </AlertIcon>
        <AlertTitle>{t('admin.payments.noAccess')}</AlertTitle>
      </Alert>
    );
  }

  if (error) {
    return (
      <Alert variant="destructive">
        <AlertIcon>
          <RiErrorWarningFill />
        </AlertIcon>
        <AlertTitle>{error}</AlertTitle>
      </Alert>
    );
  }

  return (
    <DataGrid
      table={table}
      recordCount={items.length}
      isLoading={isLoading}
      tableLayout={{
        columnsResizable: true,
        columnsPinnable: false,
        columnsMovable: false,
        columnsVisibility: true,
      }}
      tableClassNames={{
        edgeCell: 'px-5',
      }}
    >
      <Card>
        <DataGridToolbar />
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
