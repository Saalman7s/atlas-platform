// Source: apps/mizban/app/dashboard/_components/persons-table.tsx (الگوی DataGrid با pagination سمت سرور + ListToolbar)
'use client'

import { useMemo, useState, useEffect } from 'react'
import {
  ColumnDef,
  getCoreRowModel,
  getPaginationRowModel,
  PaginationState,
  useReactTable,
} from '@tanstack/react-table'
import { toJalaliDateTime } from '@atlas/persian-date'
import { EmptyState } from '@atlas/ui'
import { ListToolbar } from '@atlas/ui'
import { useDebouncedSearch } from '@/bonyad/hooks/use-debounced-search'
import { useDepositsList, useReturnDeposit } from '@/bonyad/hooks/use-deposits'
import { depositStatusLabels } from '@/bonyad/lib/hosting/constants/deposit'
import { Badge } from '@atlas/ui'
import { Button } from '@atlas/ui'
import { KeenIcon } from '@atlas/ui'
import { Card, CardFooter, CardHeader, CardTable } from '@atlas/ui'
import { DataGrid } from '@atlas/ui'
import { DataGridColumnHeader } from '@atlas/ui'
import { DataGridPagination } from '@atlas/ui'
import { DataGridTable } from '@atlas/ui'
import { ScrollArea, ScrollBar } from '@atlas/ui'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@atlas/ui'
import { Skeleton } from '@atlas/ui'

interface DepositRow {
  id: string
  receiptNumber: number
  depositorName: string
  status: string
  storedAt: string
  returnedAt: string | null
  items: { id: string; title: string; quantity: number }[]
}

export function DepositsTable() {
  const [status, setStatus] = useState<string>('ALL')
  const [pagination, setPagination] = useState<PaginationState>({ pageIndex: 0, pageSize: 10 })
  const { search, debouncedSearch, setSearch } = useDebouncedSearch()
  const returnMutation = useReturnDeposit()

  useEffect(() => {
    setPagination((p) => ({ ...p, pageIndex: 0 }))
  }, [status, debouncedSearch])

  const { data, isLoading } = useDepositsList({
    status: status === 'ALL' ? undefined : status,
    search: debouncedSearch || undefined,
    page: pagination.pageIndex + 1,
    pageSize: pagination.pageSize,
  })

  const items: DepositRow[] = data?.data?.items ?? []
  const total: number = data?.data?.total ?? 0

  const columns = useMemo<ColumnDef<DepositRow>[]>(() => [
    {
      id: 'receiptNumber',
      header: ({ column }) => <DataGridColumnHeader title="شماره قبض" column={column} />,
      cell: ({ row }) => <span className="font-mono text-xs">#{row.original.receiptNumber}</span>,
      meta: { skeleton: <Skeleton className="h-4 w-12" /> },
      size: 100,
      enableSorting: false,
    },
    {
      id: 'depositorName',
      header: ({ column }) => <DataGridColumnHeader title="سپارنده" column={column} />,
      cell: ({ row }) => <span className="font-medium text-sm">{row.original.depositorName}</span>,
      meta: { skeleton: <Skeleton className="h-4 w-32" /> },
      size: 180,
      enableSorting: false,
    },
    {
      id: 'items',
      header: ({ column }) => <DataGridColumnHeader title="اقلام" column={column} />,
      cell: ({ row }) => (
        <span className="text-xs text-muted-foreground">
          {row.original.items.map((item) => `${item.title} × ${item.quantity}`).join('، ')}
        </span>
      ),
      meta: { skeleton: <Skeleton className="h-4 w-40" /> },
      size: 220,
      enableSorting: false,
    },
    {
      id: 'status',
      header: ({ column }) => <DataGridColumnHeader title="وضعیت" column={column} />,
      cell: ({ row }) => (
        <Badge variant={row.original.status === 'STORED' ? 'primary' : 'secondary'}>
          {depositStatusLabels[row.original.status]}
        </Badge>
      ),
      meta: { skeleton: <Skeleton className="h-5 w-20" /> },
      size: 110,
      enableSorting: false,
    },
    {
      accessorKey: 'storedAt',
      id: 'storedAt',
      header: ({ column }) => <DataGridColumnHeader title="زمان سپردن" column={column} />,
      cell: ({ row }) => <span className="text-xs text-muted-foreground">{toJalaliDateTime(row.original.storedAt)}</span>,
      meta: { skeleton: <Skeleton className="h-4 w-24" /> },
      size: 150,
      enableSorting: false,
    },
    {
      id: 'returnedAt',
      header: ({ column }) => <DataGridColumnHeader title="زمان بازگشت" column={column} />,
      cell: ({ row }) => (
        <span className="text-xs text-muted-foreground">
          {row.original.returnedAt ? toJalaliDateTime(row.original.returnedAt) : '—'}
        </span>
      ),
      meta: { skeleton: <Skeleton className="h-4 w-24" /> },
      size: 150,
      enableSorting: false,
    },
    {
      id: 'actions',
      header: ({ column }) => <DataGridColumnHeader title="عملیات" column={column} />,
      cell: ({ row }) =>
        row.original.status === 'STORED' ? (
          <Button
            type="button"
            variant="primary"
            size="sm"
            disabled={returnMutation.isPending}
            onClick={() => returnMutation.mutate(row.original.id)}
          >
            <KeenIcon icon="check-circle" className="me-1 text-xs" />
            بازگشت امانت
          </Button>
        ) : (
          <span className="text-xs text-muted-foreground">—</span>
        ),
      meta: { skeleton: <Skeleton className="h-8 w-24" /> },
      size: 140,
      enableSorting: false,
    },
  ], [returnMutation])

  const table = useReactTable({
    columns,
    data: items,
    pageCount: Math.ceil(total / pagination.pageSize),
    getRowId: (row) => row.id,
    state: { pagination },
    onPaginationChange: setPagination,
    getCoreRowModel: getCoreRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    manualPagination: true,
  })

  if (!isLoading && items.length === 0 && status === 'ALL' && !debouncedSearch) {
    return (
      <EmptyState
        title="هنوز امانتی ثبت نشده"
        description="پس از ثبت قبض امانت، فهرست آن‌ها در اینجا نمایش داده می‌شود"
        illustration="2"
      />
    )
  }

  return (
    <DataGrid table={table} recordCount={total} isLoading={isLoading}>
      <Card>
        <CardHeader className="flex-col sm:flex-row items-stretch sm:items-center py-5 gap-2.5">
          <ListToolbar
            search={search}
            onSearch={setSearch}
            searchPlaceholder="جستجو با شماره قبض، شماره کارت، کد ملی یا نام سپارنده..."
            searchClassName="ps-9 w-full sm:w-80"
            extra={
              <Select value={status} onValueChange={setStatus}>
                <SelectTrigger className="w-full sm:w-52">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="ALL">همه</SelectItem>
                  <SelectItem value="STORED">نگهداری‌شده</SelectItem>
                  <SelectItem value="RETURNED">بازگشت‌داده‌شده</SelectItem>
                </SelectContent>
              </Select>
            }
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
  )
}
