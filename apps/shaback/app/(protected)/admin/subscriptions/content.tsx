// Source: vendor/metronic/metronic-tailwind-react-demos/app/(protected)/user-management/users/components/user-list.tsx
'use client';

import { useEffect, useState, useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import type { TFunction } from 'i18next';
import { useAccessStore } from '@/store/accessStore';
import { RiErrorWarningFill } from '@remixicon/react';
import {
  CheckCircle2,
  Clock,
  Users,
  XCircle,
} from 'lucide-react';
import { api } from '@/lib/axios';
import { formatDate } from '@/lib/helpers';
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
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardFooter, CardHeader, CardTable } from '@/components/ui/card';
import { DataGrid } from '@/components/ui/data-grid';
import { DataGridTable } from '@/components/ui/data-grid-table';
import { DataGridPagination } from '@/components/ui/data-grid-pagination';
import { DataGridColumnHeader } from '@/components/ui/data-grid-column-header';
import { ScrollArea, ScrollBar } from '@/components/ui/scroll-area';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';

interface AdminSubscription {
  id: string;
  workspace_id: string;
  workspace_name: string;
  plan_id: string;
  plan_name: string;
  status: string;
  billing_cycle: string | null;
  started_at: string | null;
  expires_at: string | null;
}

function getStatusLabels(t: TFunction): Record<string, string> {
  return {
    active: t('admin.subscriptions.status.active'),
    expired: t('admin.subscriptions.status.expired'),
    cancelled: t('admin.subscriptions.status.cancelled'),
    trial: t('admin.subscriptions.status.trial'),
  };
}

const statusVariants: Record<
  string,
  'success' | 'destructive' | 'secondary' | 'warning'
> = {
  active: 'success',
  expired: 'destructive',
  cancelled: 'secondary',
  trial: 'warning',
};

export function SubscriptionsContent() {
  const { t } = useTranslation();
  const statusLabels = getStatusLabels(t);
  const permissions = useAccessStore((state) => state.permissions);
  const fetchAccess = useAccessStore((state) => state.fetchAccess);
  const [items, setItems] = useState<AdminSubscription[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [pagination, setPagination] = useState<PaginationState>({
    pageIndex: 0,
    pageSize: 10,
  });
  const [sorting, setSorting] = useState<SortingState>([
    { id: 'started_at', desc: true },
  ]);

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
        const { data } = await api.get<AdminSubscription[]>(
          '/api/v1/admin/subscriptions',
          { params: statusFilter !== 'all' ? { status: statusFilter } : {} },
        );
        setItems(data);
      } catch (err: unknown) {
        const message =
          (err as { response?: { data?: { detail?: string } } })?.response?.data
            ?.detail || t('admin.subscriptions.fetchError');
        setError(message);
      } finally {
        setIsLoading(false);
      }
    };

    fetchData();
  }, [canRead, statusFilter, t]);

  const counts = {
    active: items.filter((i) => i.status === 'active').length,
    expired: items.filter((i) => i.status === 'expired').length,
    trial: items.filter((i) => i.status === 'trial').length,
    cancelled: items.filter((i) => i.status === 'cancelled').length,
  };

  // Define columns
  const columns = useMemo<ColumnDef<AdminSubscription>[]>(
    () => [
      {
        accessorKey: 'workspace_name',
        id: 'workspace_name',
        header: ({ column }) => (
          <DataGridColumnHeader title={t('admin.subscriptions.table.workspace')} visibility={true} column={column} />
        ),
        cell: ({ row }) => {
          const sub = row.original;
          return (
            <span className="font-medium">
              {sub.workspace_name || sub.workspace_id}
            </span>
          );
        },
        size: 200,
        meta: {
          headerTitle: t('admin.subscriptions.table.workspace'),
          skeleton: <Skeleton className="h-4 w-32" />,
        },
        enableSorting: true,
      },
      {
        accessorKey: 'plan_name',
        id: 'plan_name',
        header: ({ column }) => (
          <DataGridColumnHeader title={t('admin.subscriptions.table.plan')} visibility={true} column={column} />
        ),
        cell: ({ row }) => {
          const sub = row.original;
          return <span className="text-sm">{sub.plan_name}</span>;
        },
        size: 150,
        meta: {
          headerTitle: t('admin.subscriptions.table.plan'),
          skeleton: <Skeleton className="h-4 w-24" />,
        },
        enableSorting: true,
      },
      {
        accessorKey: 'status',
        id: 'status',
        header: ({ column }) => (
          <DataGridColumnHeader title={t('admin.dashboard.table.status')} visibility={true} column={column} />
        ),
        cell: ({ row }) => {
          const sub = row.original;
          return (
            <Badge variant={statusVariants[sub.status] || 'secondary'}>
              {statusLabels[sub.status] || sub.status}
            </Badge>
          );
        },
        size: 120,
        meta: {
          headerTitle: t('admin.dashboard.table.status'),
          skeleton: <Skeleton className="h-5 w-16" />,
        },
        enableSorting: true,
      },
      {
        accessorKey: 'billing_cycle',
        id: 'billing_cycle',
        header: ({ column }) => (
          <DataGridColumnHeader title={t('admin.subscriptions.table.cycle')} visibility={true} column={column} />
        ),
        cell: ({ row }) => {
          const sub = row.original;
          return (
            <span className="text-sm text-muted-foreground">
              {sub.billing_cycle === 'yearly'
                ? t('admin.subscriptions.cycle.yearly')
                : sub.billing_cycle === 'monthly'
                  ? t('admin.subscriptions.cycle.monthly')
                  : '—'}
            </span>
          );
        },
        size: 100,
        meta: {
          headerTitle: t('admin.subscriptions.table.cycle'),
          skeleton: <Skeleton className="h-4 w-16" />,
        },
        enableSorting: true,
      },
      {
        accessorKey: 'started_at',
        id: 'started_at',
        header: ({ column }) => (
          <DataGridColumnHeader title={t('admin.subscriptions.table.startedAt')} visibility={true} column={column} />
        ),
        cell: ({ row }) => {
          const sub = row.original;
          return (
            <span className="text-sm text-muted-foreground">
              {sub.started_at ? formatDate(sub.started_at) : '—'}
            </span>
          );
        },
        size: 130,
        meta: {
          headerTitle: t('admin.subscriptions.table.startedAt'),
          skeleton: <Skeleton className="h-4 w-24" />,
        },
        enableSorting: true,
      },
      {
        accessorKey: 'expires_at',
        id: 'expires_at',
        header: ({ column }) => (
          <DataGridColumnHeader title={t('admin.subscriptions.table.expiresAt')} visibility={true} column={column} />
        ),
        cell: ({ row }) => {
          const sub = row.original;
          return (
            <span className="text-sm text-muted-foreground">
              {sub.expires_at ? formatDate(sub.expires_at) : '—'}
            </span>
          );
        },
        size: 130,
        meta: {
          headerTitle: t('admin.subscriptions.table.expiresAt'),
          skeleton: <Skeleton className="h-4 w-24" />,
        },
        enableSorting: true,
      },
    ],
    [t, statusLabels],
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
              <SelectItem value="all">{t('admin.subscriptions.all')}</SelectItem>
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
        <AlertTitle>{t('admin.subscriptions.noAccess')}</AlertTitle>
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
    <div className="grid gap-6">
      {/* Summary Cards */}
      {statusFilter === 'all' && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <Card
            className="cursor-pointer hover:border-emerald-400 transition-colors"
            onClick={() => setStatusFilter('active')}
          >
            <CardContent className="p-4 flex items-center gap-3">
              <div className="p-2 rounded-lg bg-emerald-500/10">
                <CheckCircle2 className="size-5 text-emerald-600" />
              </div>
              <div>
                <p className="text-2xl font-bold">{counts.active}</p>
                <p className="text-xs text-muted-foreground">{t('admin.dashboard.active')}</p>
              </div>
            </CardContent>
          </Card>
          <Card
            className="cursor-pointer hover:border-orange-400 transition-colors"
            onClick={() => setStatusFilter('trial')}
          >
            <CardContent className="p-4 flex items-center gap-3">
              <div className="p-2 rounded-lg bg-orange-500/10">
                <Clock className="size-5 text-orange-600" />
              </div>
              <div>
                <p className="text-2xl font-bold">{counts.trial}</p>
                <p className="text-xs text-muted-foreground">{t('admin.subscriptions.status.trial')}</p>
              </div>
            </CardContent>
          </Card>
          <Card
            className="cursor-pointer hover:border-destructive/40 transition-colors"
            onClick={() => setStatusFilter('expired')}
          >
            <CardContent className="p-4 flex items-center gap-3">
              <div className="p-2 rounded-lg bg-destructive/10">
                <XCircle className="size-5 text-destructive" />
              </div>
              <div>
                <p className="text-2xl font-bold">{counts.expired}</p>
                <p className="text-xs text-muted-foreground">{t('admin.subscriptions.status.expired')}</p>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4 flex items-center gap-3">
              <div className="p-2 rounded-lg bg-muted">
                <Users className="size-5 text-muted-foreground" />
              </div>
              <div>
                <p className="text-2xl font-bold">{items.length}</p>
                <p className="text-xs text-muted-foreground">{t('admin.subscriptions.totalSubscriptions')}</p>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Data Grid */}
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
    </div>
  );
}
