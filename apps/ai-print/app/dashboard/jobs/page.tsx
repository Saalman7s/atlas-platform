// Source: apps/etebar/app/dashboard/credits/bulk-import/history/page.tsx (pattern)
'use client';

import { useMemo, useState } from 'react';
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
import { Card, CardHeader, CardHeading, CardTable, CardFooter } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertTitle } from '@/components/ui/alert';
import { DataGrid } from '@/components/ui/data-grid';
import { DataGridTable } from '@/components/ui/data-grid-table';
import { DataGridPagination } from '@/components/ui/data-grid-pagination';
import { aippRequest } from '@/lib/aipp-client';
import type { AippJobRow, ApiEnvelope } from '@/lib/aipp-types';
import { toJalaliDateTime } from '@atlas/persian-date';

function getJobStatusVariant(status: string): 'secondary' | 'success' | 'warning' | 'info' | 'destructive' {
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

function getJobStatusLabel(status: string): string {
  const labels: Record<string, string> = {
    pending: 'در انتظار',
    processing: 'در حال پردازش',
    completed: 'تکمیل شده',
    failed: 'ناموفق',
  };
  return labels[status] || status;
}

export default function JobsPage() {
  const jobs = useQuery({
    queryKey: ['aipp', 'jobs'],
    queryFn: () => aippRequest<ApiEnvelope<AippJobRow[]>>('dashboard/jobs?limit=50'),
  });

  const data = jobs.data?.data ?? [];

  const [pagination, setPagination] = useState<PaginationState>({ pageIndex: 0, pageSize: 10 });

  const columns = useMemo<ColumnDef<AippJobRow>[]>(
    () => [
      {
        accessorKey: 'id',
        header: 'شناسه Job',
        cell: ({ row }) => <span className="font-mono text-xs">{row.original.id.slice(0, 8)}</span>,
      },
      {
        accessorKey: 'provider',
        header: 'Provider',
        cell: ({ row }) => <span className="font-medium">{row.original.provider ?? 'unknown'}</span>,
      },
      {
        accessorKey: 'status',
        header: 'وضعیت Job',
        cell: ({ row }) => (
          <Badge variant={getJobStatusVariant(row.original.status)}>
            {getJobStatusLabel(row.original.status)}
          </Badge>
        ),
      },
      {
        id: 'orderStatus',
        header: 'وضعیت Order',
        cell: ({ row }) => (
          <span className="text-muted-foreground">{row.original.order.status}</span>
        ),
      },
      {
        accessorKey: 'attempts',
        header: 'Attempts',
        cell: ({ row }) => <span>{row.original.attempts}</span>,
      },
      {
        accessorKey: 'createdAt',
        header: 'ایجاد',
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
      <DataGrid table={table} recordCount={data.length} isLoading={jobs.isLoading}>
        <Card>
          <CardHeader>
            <CardHeading>لیست Jobها</CardHeading>
          </CardHeader>

          {jobs.isError && (
            <div className="px-7.5 py-5">
              <Alert variant="destructive">
                <AlertTitle>دریافت لیست Jobها ناموفق بود.</AlertTitle>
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
