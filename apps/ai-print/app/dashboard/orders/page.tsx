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
import { Search, X } from 'lucide-react';
import { Container } from '@/components/common/container';
import { Card, CardHeader, CardHeading, CardToolbar, CardTable, CardFooter } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Alert, AlertTitle } from '@/components/ui/alert';
import { DataGrid } from '@/components/ui/data-grid';
import { DataGridTable } from '@/components/ui/data-grid-table';
import { DataGridPagination } from '@/components/ui/data-grid-pagination';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { aippRequest } from '@/lib/aipp-client';
import type { AippOrderRow, ApiEnvelope } from '@/lib/aipp-types';
import { toJalaliDateTime } from '@atlas/persian-date';
import { ORDER_STATUS_LABELS, getOrderStatusLabel, getOrderStatusVariant } from './[id]/constants/status';

function formatNumber(value: number | null): string {
  if (value === null) {
    return '-';
  }
  return new Intl.NumberFormat('fa-IR').format(value);
}

export default function OrdersPage() {
  const orders = useQuery({
    queryKey: ['aipp', 'orders'],
    queryFn: () =>
      aippRequest<ApiEnvelope<AippOrderRow[]>>('dashboard/orders?limit=50'),
  });

  const data = orders.data?.data ?? [];

  const [pagination, setPagination] = useState<PaginationState>({ pageIndex: 0, pageSize: 10 });
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');

  const filteredData = useMemo(() => {
    return data.filter((order) => {
      const matchesStatus = statusFilter === 'all' || order.status === statusFilter;
      const query = searchQuery.trim().toLowerCase();
      const matchesQuery =
        !query ||
        order.id.toLowerCase().includes(query) ||
        getOrderStatusLabel(order.status).toLowerCase().includes(query);
      return matchesStatus && matchesQuery;
    });
  }, [data, searchQuery, statusFilter]);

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
          <Badge variant={getOrderStatusVariant(row.original.status)}>
            {getOrderStatusLabel(row.original.status)}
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
    data: filteredData,
    columns,
    pageCount: Math.ceil(filteredData.length / pagination.pageSize),
    state: { pagination },
    onPaginationChange: setPagination,
    getCoreRowModel: getCoreRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    manualPagination: false,
  });

  return (
    <Container>
      <DataGrid table={table} recordCount={filteredData.length} isLoading={orders.isLoading}>
        <Card>
          <CardHeader>
            <CardHeading>لیست سفارش‌ها</CardHeading>
            <CardToolbar className="gap-2.5">
              <div className="relative">
                <Search className="size-4 text-muted-foreground absolute start-3 top-1/2 -translate-y-1/2" />
                <Input
                  placeholder="جستجو بر اساس شناسه یا وضعیت..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="ps-9 w-56"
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
              <Select value={statusFilter} onValueChange={setStatusFilter}>
                <SelectTrigger className="w-40">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">همه‌ی وضعیت‌ها</SelectItem>
                  {Object.entries(ORDER_STATUS_LABELS).map(([value, label]) => (
                    <SelectItem key={value} value={value}>
                      {label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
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
