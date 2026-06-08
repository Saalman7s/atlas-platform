'use client'

import { useMemo, useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import {
  ColumnDef, getCoreRowModel, getFilteredRowModel,
  getPaginationRowModel, PaginationState, SortingState, useReactTable,
} from '@tanstack/react-table'
import { ListToolbar } from '@/components/common/list-toolbar'
import { usePromotionList, useDeletePromotion, useChangePromotionStatus } from '@/hooks/use-promotions'
import { useDebouncedSearch } from '@/hooks/use-debounced-search'
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { KeenIcon } from '@/components/ui/keenicons'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardFooter, CardHeader, CardTable } from '@/components/ui/card'
import { DataGrid } from '@/components/ui/data-grid'
import { DataGridColumnHeader } from '@/components/ui/data-grid-column-header'
import { DataGridPagination } from '@/components/ui/data-grid-pagination'
import { DataGridTable } from '@/components/ui/data-grid-table'
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from '@/components/ui/dropdown-menu'
import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { ScrollArea, ScrollBar } from '@/components/ui/scroll-area'
import { Skeleton } from '@/components/ui/skeleton'
import { PromotionStatusBadge, PromotionTypeBadge, PromotionChannelBadge } from './promotion-status-badge'
import { promotionTypeLabels, promotionStatusLabels, promotionChannelLabels, PROMOTION_STATUS_TRANSITIONS } from '@/lib/constants/promotion'
import { formatNumber } from '@/lib/utils/format'

interface PromotionRow {
  id: string
  code: string
  title: string
  type: string
  channel: string
  status: string
  budget: string
  spentAmount: string
  startDate: string
  endDate: string
  _count: { expenses: number }
}

export function PromotionsTable() {
  const router = useRouter()
  const changeStatus = useChangePromotionStatus()
  const deletePromo = useDeletePromotion()
  const [deleteTarget, setDeleteTarget] = useState<PromotionRow | null>(null)
  const [pagination, setPagination] = useState<PaginationState>({ pageIndex: 0, pageSize: 10 })
  const [sorting, setSorting] = useState<SortingState>([{ id: 'createdAt', desc: true }])
  const { search, debouncedSearch, setSearch } = useDebouncedSearch()
  const [selectedType, setSelectedType] = useState('all')
  const [selectedStatus, setSelectedStatus] = useState('all')
  const [selectedChannel, setSelectedChannel] = useState('all')

  useEffect(() => {
    setPagination((p) => ({ ...p, pageIndex: 0 }))
  }, [debouncedSearch])

  const { data, isLoading } = usePromotionList({
    page: pagination.pageIndex + 1,
    limit: pagination.pageSize,
    search: debouncedSearch,
    type: selectedType !== 'all' ? selectedType : '',
    status: selectedStatus !== 'all' ? selectedStatus : '',
    channel: selectedChannel !== 'all' ? selectedChannel : '',
    sortBy: sorting[0]?.id ?? 'createdAt',
    sortOrder: sorting[0]?.desc ? 'desc' : 'asc',
  })

  const items: PromotionRow[] = data?.data?.items ?? []

  const columns = useMemo<ColumnDef<PromotionRow>[]>(() => [
    {
      accessorKey: 'code',
      id: 'code',
      header: ({ column }) => <DataGridColumnHeader title="کد تبلیغ" visibility column={column} />,
      cell: ({ row }) => (
        <Link href={`/dashboard/promotions/${row.original.id}`} className="font-mono text-primary text-xs hover:underline">
          {row.original.code}
        </Link>
      ),
      meta: { skeleton: <Skeleton className="h-4 w-28" /> , headerTitle: 'کد تبلیغ'},
      size: 140,
      enableSorting: false,
    },
    {
      accessorKey: 'title',
      id: 'title',
      header: ({ column }) => <DataGridColumnHeader title="عنوان" visibility column={column} />,
      cell: ({ row }) => <span className="font-medium text-sm">{row.original.title}</span>,
      meta: { skeleton: <Skeleton className="h-4 w-36" /> , headerTitle: 'عنوان'},
      size: 200,
      enableSorting: true,
    },
    {
      accessorKey: 'type',
      id: 'type',
      header: ({ column }) => <DataGridColumnHeader title="نوع" visibility column={column} />,
      cell: ({ row }) => <PromotionTypeBadge type={row.original.type} />,
      meta: { skeleton: <Skeleton className="h-6 w-20" /> , headerTitle: 'نوع'},
      size: 120,
      enableSorting: false,
    },
    {
      accessorKey: 'channel',
      id: 'channel',
      header: ({ column }) => <DataGridColumnHeader title="کانال" visibility column={column} />,
      cell: ({ row }) => <PromotionChannelBadge channel={row.original.channel} />,
      meta: { skeleton: <Skeleton className="h-6 w-20" /> , headerTitle: 'کانال'},
      size: 130,
      enableSorting: false,
    },
    {
      accessorKey: 'budget',
      id: 'budget',
      header: ({ column }) => <DataGridColumnHeader title="بودجه (ریال)" visibility column={column} />,
      cell: ({ row }) => (
        <div>
          <div className="text-sm font-medium">{formatNumber(Number(row.original.budget))}</div>
          <div className="text-xs text-muted-foreground">هزینه: {formatNumber(Number(row.original.spentAmount))}</div>
        </div>
      ),
      meta: { skeleton: <Skeleton className="h-8 w-28" /> , headerTitle: 'بودجه (ریال)'},
      size: 160,
      enableSorting: true,
    },
    {
      accessorKey: 'startDate',
      id: 'startDate',
      header: ({ column }) => <DataGridColumnHeader title="تاریخ شروع" visibility column={column} />,
      cell: ({ row }) => <span className="text-sm text-muted-foreground">{new Date(row.original.startDate).toLocaleDateString('fa-IR')}</span>,
      meta: { skeleton: <Skeleton className="h-4 w-24" /> , headerTitle: 'تاریخ شروع'},
      size: 120,
      enableSorting: true,
    },
    {
      accessorKey: 'endDate',
      id: 'endDate',
      header: ({ column }) => <DataGridColumnHeader title="تاریخ پایان" visibility column={column} />,
      cell: ({ row }) => <span className="text-sm text-muted-foreground">{new Date(row.original.endDate).toLocaleDateString('fa-IR')}</span>,
      meta: { skeleton: <Skeleton className="h-4 w-24" /> , headerTitle: 'تاریخ پایان'},
      size: 120,
      enableSorting: true,
    },
    {
      accessorKey: 'status',
      id: 'status',
      header: ({ column }) => <DataGridColumnHeader title="وضعیت" visibility column={column} />,
      cell: ({ row }) => <PromotionStatusBadge status={row.original.status} />,
      meta: { skeleton: <Skeleton className="h-6 w-24" /> , headerTitle: 'وضعیت'},
      size: 130,
      enableSorting: false,
    },
    {
      id: 'actions',
      header: '',
      cell: ({ row }) => {
        const promo = row.original
        const transitions = PROMOTION_STATUS_TRANSITIONS[promo.status] ?? []
        const statusLabels: Record<string, string> = {
          ACTIVE: 'فعال‌سازی', PAUSED: 'توقف', COMPLETED: 'تکمیل', CANCELLED: 'لغو',
        }
        return (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" mode="icon" size="sm"><KeenIcon icon="dots-vertical" className="text-base" /></Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem onClick={() => router.push(`/dashboard/promotions/${promo.id}`)}>مشاهده</DropdownMenuItem>
              {promo.status !== 'COMPLETED' && promo.status !== 'CANCELLED' && (
                <DropdownMenuItem onClick={() => router.push(`/dashboard/promotions/${promo.id}/edit`)}>ویرایش</DropdownMenuItem>
              )}
              {transitions.length > 0 && <DropdownMenuSeparator />}
              {transitions.map((s) => (
                <DropdownMenuItem key={s} onClick={() => changeStatus.mutate({ id: promo.id, status: s })}>
                  {statusLabels[s] ?? s}
                </DropdownMenuItem>
              ))}
              {promo.status === 'DRAFT' && (
                <>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem className="text-destructive" onClick={() => setDeleteTarget(promo)}>حذف</DropdownMenuItem>
                </>
              )}
            </DropdownMenuContent>
          </DropdownMenu>
        )
      },
      size: 50,
      enableSorting: false,
      enableHiding: false,
    },
  ], [router, changeStatus])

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
    <>
      <AlertDialog open={!!deleteTarget} onOpenChange={(open) => { if (!open) setDeleteTarget(null) }}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>حذف تبلیغ</AlertDialogTitle>
            <AlertDialogDescription>«{deleteTarget?.title}» حذف شود؟ فقط تبلیغات پیش‌نویس بدون هزینه قابل حذف هستند.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deletePromo.isPending}>انصراف</AlertDialogCancel>
            <AlertDialogAction
              disabled={deletePromo.isPending}
              onClick={async () => { if (deleteTarget) await deletePromo.mutateAsync(deleteTarget.id); setDeleteTarget(null) }}
            >
              {deletePromo.isPending ? 'در حال حذف...' : 'حذف'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
      <DataGrid table={table} recordCount={data?.data?.pagination?.total ?? 0} isLoading={isLoading}
        tableLayout={{ columnsResizable: true, columnsPinnable: true, columnsMovable: true, columnsVisibility: true }}
        tableClassNames={{ edgeCell: 'px-5' }}>
        <Card>
          <CardHeader className="flex-col sm:flex-row items-stretch sm:items-center py-5 gap-2.5">
            <ListToolbar
              search={search}
              onSearch={setSearch}
              searchPlaceholder="جستجو در کد یا عنوان..."
              searchClassName="ps-9 w-full sm:w-64"
              filters={[
                { key: 'type', label: 'نوع', options: Object.entries(promotionTypeLabels).map(([k, v]) => ({ value: k, label: v })) },
                { key: 'status', label: 'وضعیت', options: Object.entries(promotionStatusLabels).map(([k, v]) => ({ value: k, label: v })) },
                { key: 'channel', label: 'کانال', options: Object.entries(promotionChannelLabels).map(([k, v]) => ({ value: k, label: v })) },
              ]}
              activeFilters={{
                type: selectedType !== 'all' ? [selectedType] : [],
                status: selectedStatus !== 'all' ? [selectedStatus] : [],
                channel: selectedChannel !== 'all' ? [selectedChannel] : [],
              }}
              onFilterChange={(key, values) => {
                if (key === 'type') setSelectedType(values[0] ?? 'all')
                if (key === 'status') setSelectedStatus(values[0] ?? 'all')
                if (key === 'channel') setSelectedChannel(values[0] ?? 'all')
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
    </>
  )
}
