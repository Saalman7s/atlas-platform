// Source: apps/etebar/app/dashboard/credits/bulk-import/history/page.tsx (pattern)
'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import {
  ColumnDef,
  getCoreRowModel,
  getFilteredRowModel,
  getPaginationRowModel,
  PaginationState,
  useReactTable,
} from '@tanstack/react-table';
import { Container } from '@/components/common/container';
import { Card, CardHeader, CardHeading, CardToolbar, CardTable, CardFooter } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertTitle } from '@/components/ui/alert';
import { DataGrid } from '@/components/ui/data-grid';
import { DataGridTable } from '@/components/ui/data-grid-table';
import { DataGridPagination } from '@/components/ui/data-grid-pagination';
import { aippRequest } from '@/lib/aipp-client';
import type { AippOrderRow, ApiEnvelope } from '@/lib/aipp-types';
import { toJalaliDateTime } from '@atlas/persian-date';

function formatNumber(value: number | null): string {
  if (value === null) {
    return '-';
  }
  return new Intl.NumberFormat('fa-IR').format(value);
}

function getStatusVariant(status: string): 'secondary' | 'success' | 'warning' | 'info' | 'destructive' {
  switch (status) {
    case 'completed':
      return 'success';
    case 'pending':
      return 'warning';
    case 'processing':
      return 'info';
    case 'failed':
      return 'destructive';
    default:
      return 'secondary';
  }
}

function getStatusLabel(status: string): string {
  const labels: Record<string, string> = {
    pending: 'در انتظار',
    processing: 'در حال پردازش',
    completed: 'تکمیل شده',
    failed: 'ناموفق',
  };
  return labels[status] || status;
}

export default function OrdersPage() {
  const orders = useQuery({
    queryKey: ['aipp', 'orders'],
    queryFn: () =>
      aippRequest<ApiEnvelope<AippOrderRow[]>>('dashboard/orders?limit=50'),
  });

  const data = orders.data?.data ?? [];

  const [pagination, setPagination] = useState<PaginationState>({ pageIndex: 0, pageSize: 10 });

  const columns = useMemo<ColumnDef<AippOrderRow>[]>(
    () => [
      {
        accessorKey: 'id',
        header: 'شناسه',
        cell: ({ row }) => (
          <Link
            href={`/dashboard/orders/${row.original.id}`}
            className="font-mono text-xs text-primary hover:underline"
          >
            {row.original.id.slice(0, 8)}
          </Link>
        ),
      },
      {
        accessorKey: 'status',
        header: 'وضعیت',
        cell: ({ row }) => (
          <Badge variant={getStatusVariant(row.original.status)}>
            {getStatusLabel(row.original.status)}
          </Badge>
        ),
      },
      {
        accessorKey: 'priority',
        header: 'اولویت',
        cell: ({ row }) => <span className="text-foreground">{row.original.priority}</span>,
      },
      {
        accessorKey: 'totalPrice',
        header: 'قیمت',
        cell: ({ row }) => (
          <span className="font-medium">{formatNumber(row.original.totalPrice)}</span>
        ),
      },
      {
        accessorKey: 'createdAt',
        header: 'زمان ایجاد',
        cell: ({ row }) => (
          <span className="text-muted-foreground">{toJalaliDateTime(row.original.createdAt)}</span>
        ),
      },
    ],
    [],
  );

  const table = useReactTable({
    data,
    columns,
    pageCount: Math.ceil(data.length / pagination.pageSize),
    state: { pagination },
    onPaginationChange: setPagination,
    getCoreRowModel: getCoreRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    manualPagination: false,
  });

  return (
    <Container>
      <DataGrid table={table} recordCount={data.length} isLoading={orders.isLoading}>
        <Card>
          <CardHeader>
            <CardHeading>لیست سفارش‌ها</CardHeading>
            <CardToolbar>
              <Button variant="primary" asChild>
                <Link href="/dashboard/orders/new">سفارش جدید</Link>
              </Button>
            </CardToolbar>
          </CardHeader>

          {orders.isError && (
            <div className="px-7.5 py-5">
              <Alert variant="destructive">
                <AlertTitle>دریافت لیست سفارش‌ها ناموفق بود.</AlertTitle>
              </Alert>
            </div>
          )}

          <CardTable>
            <DataGridTable />
          </CardTable>

          <CardFooter>
            <DataGridPagination />
          </CardFooter>
        </Card>
      </DataGrid>
    </Container>
  );
}
