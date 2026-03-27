'use client'

import { useMemo, useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import {
  ColumnDef, getCoreRowModel, getFilteredRowModel,
  getPaginationRowModel, PaginationState, SortingState, useReactTable,
} from '@tanstack/react-table'
import { Search, X, Plus, EllipsisVertical } from 'lucide-react'
import { usePromotionList, useDeletePromotion, useChangePromotionStatus } from '@/hooks/use-promotions'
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

function DeleteDialog({ promo, onClose }: { promo: PromotionRow; onClose: () => void }) {
  const del = useDeletePromotion()
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
      <div className="bg-card rounded-xl border border-border p-6 shadow-xl max-w-sm w-full mx-4">
        <h3 className="font-semibold mb-2">حذف تبلیغ</h3>
        <p className="text-sm text-muted-foreground mb-5">«{promo.title}» حذف شود؟ فقط تبلیغات پیش‌نویس بدون هزینه قابل حذف هستند.</p>
        <div className="flex gap-3 justify-end">
          <Button variant="outline" size="sm" onClick={onClose} disabled={del.isPending}>انصراف</Button>
          <Button variant="destructive" size="sm" onClick={async () => { await del.mutateAsync(promo.id); onClose() }} disabled={del.isPending}>
            {del.isPending ? 'در حال حذف...' : 'حذف'}
          </Button>
        </div>
      </div>
    </div>
  )
}

export function PromotionsTable() {
  const router = useRouter()
  const changeStatus = useChangePromotionStatus()
  const [deleteTarget, setDeleteTarget] = useState<PromotionRow | null>(null)
  const [pagination, setPagination] = useState<PaginationState>({ pageIndex: 0, pageSize: 10 })
  const [sorting, setSorting] = useState<SortingState>([{ id: 'createdAt', desc: true }])
  const [search, setSearch] = useState('')
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedType, setSelectedType] = useState('all')
  const [selectedStatus, setSelectedStatus] = useState('all')
  const [selectedChannel, setSelectedChannel] = useState('all')

  const { data, isLoading } = usePromotionList({
    page: pagination.pageIndex + 1,
    limit: pagination.pageSize,
    search: searchQuery,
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
      meta: { skeleton: <Skeleton className="h-4 w-28" /> },
      size: 140,
      enableSorting: false,
    },
    {
      accessorKey: 'title',
      id: 'title',
      header: ({ column }) => <DataGridColumnHeader title="عنوان" visibility column={column} />,
      cell: ({ row }) => <span className="font-medium text-sm">{row.original.title}</span>,
      meta: { skeleton: <Skeleton className="h-4 w-36" /> },
      size: 200,
      enableSorting: true,
    },
    {
      accessorKey: 'type',
      id: 'type',
      header: ({ column }) => <DataGridColumnHeader title="نوع" visibility column={column} />,
      cell: ({ row }) => <PromotionTypeBadge type={row.original.type} />,
      meta: { skeleton: <Skeleton className="h-6 w-20" /> },
      size: 120,
      enableSorting: false,
    },
    {
      accessorKey: 'channel',
      id: 'channel',
      header: ({ column }) => <DataGridColumnHeader title="کانال" visibility column={column} />,
      cell: ({ row }) => <PromotionChannelBadge channel={row.original.channel} />,
      meta: { skeleton: <Skeleton className="h-6 w-20" /> },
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
      meta: { skeleton: <Skeleton className="h-8 w-28" /> },
      size: 160,
      enableSorting: true,
    },
    {
      accessorKey: 'startDate',
      id: 'startDate',
      header: ({ column }) => <DataGridColumnHeader title="تاریخ شروع" visibility column={column} />,
      cell: ({ row }) => <span className="text-sm text-muted-foreground">{new Date(row.original.startDate).toLocaleDateString('fa-IR')}</span>,
      meta: { skeleton: <Skeleton className="h-4 w-24" /> },
      size: 120,
      enableSorting: true,
    },
    {
      accessorKey: 'endDate',
      id: 'endDate',
      header: ({ column }) => <DataGridColumnHeader title="تاریخ پایان" visibility column={column} />,
      cell: ({ row }) => <span className="text-sm text-muted-foreground">{new Date(row.original.endDate).toLocaleDateString('fa-IR')}</span>,
      meta: { skeleton: <Skeleton className="h-4 w-24" /> },
      size: 120,
      enableSorting: true,
    },
    {
      accessorKey: 'status',
      id: 'status',
      header: ({ column }) => <DataGridColumnHeader title="وضعیت" visibility column={column} />,
      cell: ({ row }) => <PromotionStatusBadge status={row.original.status} />,
      meta: { skeleton: <Skeleton className="h-6 w-24" /> },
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
              <Button variant="ghost" mode="icon" size="sm"><EllipsisVertical className="size-4" /></Button>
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

  const Toolbar = () => {
    const [inputVal, setInputVal] = useState(search)
    const doSearch = () => { setSearchQuery(inputVal); setPagination({ ...pagination, pageIndex: 0 }) }
    return (
      <CardHeader className="flex-col sm:flex-row items-stretch sm:items-center py-5 gap-3 flex-wrap">
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 flex-1 flex-wrap">
          <div className="relative">
            <Search className="size-4 text-muted-foreground absolute start-3 top-1/2 -translate-y-1/2" />
            <Input placeholder="جستجو در کد یا عنوان..." value={inputVal} onChange={(e) => setInputVal(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && doSearch()} className="ps-9 w-full sm:w-56" />
            {searchQuery && <Button mode="icon" variant="dim" className="absolute end-1.5 top-1/2 -translate-y-1/2 h-6 w-6" onClick={() => { setSearchQuery(''); setInputVal('') }}><X className="size-3" /></Button>}
          </div>
          <Select value={selectedType} onValueChange={(v) => { setSelectedType(v); setPagination({ ...pagination, pageIndex: 0 }) }}>
            <SelectTrigger className="w-full sm:w-36"><SelectValue placeholder="همه انواع" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">همه انواع</SelectItem>
              {Object.entries(promotionTypeLabels).map(([k, v]) => <SelectItem key={k} value={k}>{v}</SelectItem>)}
            </SelectContent>
          </Select>
          <Select value={selectedStatus} onValueChange={(v) => { setSelectedStatus(v); setPagination({ ...pagination, pageIndex: 0 }) }}>
            <SelectTrigger className="w-full sm:w-36"><SelectValue placeholder="همه وضعیت‌ها" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">همه وضعیت‌ها</SelectItem>
              {Object.entries(promotionStatusLabels).map(([k, v]) => <SelectItem key={k} value={k}>{v}</SelectItem>)}
            </SelectContent>
          </Select>
          <Select value={selectedChannel} onValueChange={(v) => { setSelectedChannel(v); setPagination({ ...pagination, pageIndex: 0 }) }}>
            <SelectTrigger className="w-full sm:w-36"><SelectValue placeholder="همه کانال‌ها" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">همه کانال‌ها</SelectItem>
              {Object.entries(promotionChannelLabels).map(([k, v]) => <SelectItem key={k} value={k}>{v}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>
        <div className="flex items-center justify-end">
          <Link href="/dashboard/promotions/new">
            <Button><Plus className="size-4 me-1" />تبلیغ جدید</Button>
          </Link>
        </div>
      </CardHeader>
    )
  }

  return (
    <>
      {deleteTarget && <DeleteDialog promo={deleteTarget} onClose={() => setDeleteTarget(null)} />}
      <DataGrid table={table} recordCount={data?.data?.pagination?.total ?? 0} isLoading={isLoading}
        tableLayout={{ columnsResizable: true, columnsPinnable: true, columnsMovable: true, columnsVisibility: true }}
        tableClassNames={{ edgeCell: 'px-5' }}>
        <Card>
          <Toolbar />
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
