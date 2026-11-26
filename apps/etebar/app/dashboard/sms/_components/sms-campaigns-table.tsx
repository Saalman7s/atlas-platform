'use client'

// sms-campaigns-table.tsx — ETB-M28 کارت ۰۷
// کپی از apps/etebar/app/dashboard/promotions/_components/promotions-table.tsx؛
// تفاوت‌ها: داده SmsCampaign، وضعیت‌های SMS، بدون ویرایش/حذف، لینک به /dashboard/sms/[id]

import { useMemo, useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import {
  ColumnDef,
  getCoreRowModel,
  getFilteredRowModel,
  getPaginationRowModel,
  PaginationState,
  SortingState,
  useReactTable,
} from '@tanstack/react-table'
import { ListToolbar } from '@atlas/ui'
import { useSmsCampaignList } from '@/hooks/use-sms-campaigns'
import { useDebouncedSearch } from '@/hooks/use-debounced-search'
import { KeenIcon } from '@atlas/ui'
import { Button } from '@atlas/ui'
import { Card, CardFooter, CardHeader, CardTable } from '@atlas/ui'
import { DataGrid } from '@atlas/ui'
import { DataGridColumnHeader } from '@atlas/ui'
import { DataGridPagination } from '@atlas/ui'
import { DataGridTable } from '@atlas/ui'
import { ScrollArea, ScrollBar } from '@atlas/ui'
import { Skeleton } from '@atlas/ui'
import { CampaignStatusBadge, campaignStatusLabels } from './campaign-status-badge'
import { toJalaliDateTime } from '@atlas/persian-date'

interface CampaignRow {
  id: string
  title: string
  purpose: string
  status: string
  total: number
  sent: number
  failed: number
  skipped: number
  dryRun: boolean
  createdAt: string
}

export function SmsCampaignsTable() {
  const router = useRouter()
  const [pagination, setPagination] = useState<PaginationState>({ pageIndex: 0, pageSize: 20 })
  const [sorting, setSorting] = useState<SortingState>([{ id: 'createdAt', desc: true }])
  const { search, debouncedSearch, setSearch } = useDebouncedSearch()
  const [selectedStatus, setSelectedStatus] = useState('all')

  useEffect(() => {
    setPagination((p) => ({ ...p, pageIndex: 0 }))
  }, [debouncedSearch])

  const { data, isLoading } = useSmsCampaignList({
    page: pagination.pageIndex + 1,
    limit: pagination.pageSize,
    status: selectedStatus !== 'all' ? selectedStatus : '',
  })

  const items: CampaignRow[] = data?.data?.items ?? []

  const columns = useMemo<ColumnDef<CampaignRow>[]>(() => [
    {
      accessorKey: 'title',
      id: 'title',
      header: ({ column }) => <DataGridColumnHeader title="عنوان کمپین" visibility column={column} />,
      cell: ({ row }) => (
        <Link href={`/dashboard/sms/${row.original.id}`} className="font-medium text-sm text-primary hover:underline">
          {row.original.title}
        </Link>
      ),
      meta: { skeleton: <Skeleton className="h-4 w-40" />, headerTitle: 'عنوان کمپین' },
      size: 220,
      enableSorting: false,
    },
    {
      accessorKey: 'purpose',
      id: 'purpose',
      header: ({ column }) => <DataGridColumnHeader title="موضوع" visibility column={column} />,
      cell: ({ row }) => <span className="text-sm text-muted-foreground">{row.original.purpose}</span>,
      meta: { skeleton: <Skeleton className="h-4 w-32" />, headerTitle: 'موضوع' },
      size: 160,
      enableSorting: false,
    },
    {
      accessorKey: 'status',
      id: 'status',
      header: ({ column }) => <DataGridColumnHeader title="وضعیت" visibility column={column} />,
      cell: ({ row }) => (
        <div className="flex items-center gap-2">
          <CampaignStatusBadge status={row.original.status} />
          {row.original.dryRun && <span className="text-xs text-muted-foreground">(آزمایشی)</span>}
        </div>
      ),
      meta: { skeleton: <Skeleton className="h-6 w-24" />, headerTitle: 'وضعیت' },
      size: 160,
      enableSorting: false,
    },
    {
      accessorKey: 'total',
      id: 'total',
      header: ({ column }) => <DataGridColumnHeader title="گیرندگان" visibility column={column} />,
      cell: ({ row }) => {
        const r = row.original
        return (
          <div className="text-sm">
            <div className="font-medium">{r.total.toLocaleString('fa-IR')} نفر</div>
            <div className="text-xs text-muted-foreground">
              ارسال‌شده: {r.sent} · خطا: {r.failed}
            </div>
          </div>
        )
      },
      meta: { skeleton: <Skeleton className="h-8 w-24" />, headerTitle: 'گیرندگان' },
      size: 160,
      enableSorting: false,
    },
    {
      accessorKey: 'createdAt',
      id: 'createdAt',
      header: ({ column }) => <DataGridColumnHeader title="تاریخ ایجاد" visibility column={column} />,
      cell: ({ row }) => (
        <span className="text-sm text-muted-foreground">
          {toJalaliDateTime(new Date(row.original.createdAt))}
        </span>
      ),
      meta: { skeleton: <Skeleton className="h-4 w-28" />, headerTitle: 'تاریخ ایجاد' },
      size: 160,
      enableSorting: true,
    },
    {
      id: 'actions',
      header: '',
      cell: ({ row }) => (
        <Button
          variant="ghost"
          mode="icon"
          size="sm"
          onClick={() => router.push(`/dashboard/sms/${row.original.id}`)}
        >
          <KeenIcon icon="eye" className="text-base" />
        </Button>
      ),
      size: 50,
      enableSorting: false,
      enableHiding: false,
    },
  ], [router])

  const [columnOrder, setColumnOrder] = useState<string[]>(columns.map((c) => c.id as string))

  const table = useReactTable({
    columns,
    data: items,
    pageCount: Math.ceil((data?.data?.pagination?.total ?? 0) / pagination.pageSize),
    getRowId: (row) => row.id,
    state: { pagination, sorting, columnOrder },
    columnResizeMode: 'onChange',
    onColumnOrderChange: setColumnOrder,
    onPaginationChange: setPagination,
    onSortingChange: setSorting,
    getCoreRowModel: getCoreRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    manualPagination: true,
    manualSorting: true,
    manualFiltering: true,
  })

  return (
    <DataGrid
      table={table}
      recordCount={data?.data?.pagination?.total ?? 0}
      isLoading={isLoading}
      tableLayout={{ columnsResizable: true, columnsPinnable: true, columnsMovable: true, columnsVisibility: true }}
      tableClassNames={{ edgeCell: 'px-5' }}
    >
      <Card>
        <CardHeader className="flex-col sm:flex-row items-stretch sm:items-center py-5 gap-2.5">
          <ListToolbar
            search={search}
            onSearch={setSearch}
            searchPlaceholder="جستجو..."
            searchClassName="ps-9 w-full sm:w-56"
            filters={[
              {
                key: 'status',
                label: 'وضعیت',
                options: Object.entries(campaignStatusLabels).map(([k, v]) => ({ value: k, label: v })),
              },
            ]}
            activeFilters={{
              status: selectedStatus !== 'all' ? [selectedStatus] : [],
            }}
            onFilterChange={(key, values) => {
              if (key === 'status') setSelectedStatus(values[0] ?? 'all')
              setPagination({ ...pagination, pageIndex: 0 })
            }}
          />
        </CardHeader>
        <CardTable>
          <ScrollArea>
            <DataGridTable />
            <ScrollBar orientation="horizontal" />
          </ScrollArea>
        </CardTable>
        <CardFooter><DataGridPagination /></CardFooter>
      </Card>
    </DataGrid>
  )
}
