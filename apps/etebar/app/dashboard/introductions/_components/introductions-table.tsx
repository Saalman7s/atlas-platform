'use client'

// Source: vendor/metronic/metronic-tailwind-react-demos/app/(protected)/user-management/users/
import { useMemo, useState } from 'react'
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
import { Search, X, Plus, EllipsisVertical } from 'lucide-react'
import { toJalali } from '@atlas/persian-date'
import { useDeleteIntroduction, useIntroductionList, useUpdateIntroductionStatus } from '@/hooks/use-introductions'
import { introductionStatusLabels, introductionStatusVariants, INTRODUCTION_STATUS_TRANSITIONS } from '@/lib/constants/introduction'
import { formatNumber } from '@/lib/utils/format'
import { EmptyState } from '@/components/common/empty-state'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardFooter, CardHeader, CardTable } from '@/components/ui/card'
import { DataGrid } from '@/components/ui/data-grid'
import { DataGridColumnHeader } from '@/components/ui/data-grid-column-header'
import { DataGridPagination } from '@/components/ui/data-grid-pagination'
import { DataGridTable } from '@/components/ui/data-grid-table'
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from '@/components/ui/dropdown-menu'
import { ScrollArea, ScrollBar } from '@/components/ui/scroll-area'

interface IntroductionRow {
  id: string
  introNumber: string
  monthlyLimit: string
  usedAmount: string
  issueDate: string
  expiryDate: string
  status: string
  personnel: { id: string; firstName: string; lastName: string; personnelCode: string } | null
  supplier: { id: string; name: string; code: string } | null
  contract: { id: string; contractNumber: string; title: string } | null
  _count: { installments: number }
}

function StatusBadge({ status }: { status: string }) {
  return <Badge variant={introductionStatusVariants[status] ?? 'secondary'}>{introductionStatusLabels[status] ?? status}</Badge>
}

function DeleteDialog({ item, onClose }: { item: IntroductionRow; onClose: () => void }) {
  const del = useDeleteIntroduction()
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
      <div className="w-full max-w-sm rounded-xl border border-border bg-card p-6 shadow-xl">
        <h3 className="mb-2 font-semibold">حذف معرفی‌نامه</h3>
        <p className="mb-5 text-sm text-muted-foreground">«{item.introNumber}» حذف شود؟ فقط معرفی‌نامه بدون خرید قابل حذف است.</p>
        <div className="flex justify-end gap-3">
          <Button variant="outline" size="sm" onClick={onClose} disabled={del.isPending}>انصراف</Button>
          <Button variant="destructive" size="sm" onClick={async () => { await del.mutateAsync(item.id); onClose() }} disabled={del.isPending}>
            {del.isPending ? 'در حال حذف...' : 'حذف'}
          </Button>
        </div>
      </div>
    </div>
  )
}

export function IntroductionsTable() {
  const router = useRouter()
  const changeStatus = useUpdateIntroductionStatus()
  const [deleteTarget, setDeleteTarget] = useState<IntroductionRow | null>(null)
  const [pagination, setPagination] = useState<PaginationState>({ pageIndex: 0, pageSize: 10 })
  const [sorting, setSorting] = useState<SortingState>([{ id: 'createdAt', desc: true }])
  const [search, setSearch] = useState('')
  const [searchQuery, setSearchQuery] = useState('')
  const [status, setStatus] = useState('all')

  const { data, isLoading } = useIntroductionList({
    page: pagination.pageIndex + 1,
    limit: pagination.pageSize,
    search: searchQuery,
    status: status !== 'all' ? status : '',
    sortBy: sorting[0]?.id ?? 'createdAt',
    sortOrder: sorting[0]?.desc ? 'desc' : 'asc',
  })

  const items: IntroductionRow[] = data?.data?.items ?? []
  const total = data?.data?.pagination?.total ?? 0

  const updateStatus = async (id: string, nextStatus: string) => {
    await changeStatus.mutateAsync({ id, status: nextStatus as 'ACTIVE' | 'USED' | 'EXPIRED' | 'CANCELLED' })
  }

  const columns = useMemo<ColumnDef<IntroductionRow>[]>(() => [
    {
      accessorKey: 'introNumber',
      id: 'introNumber',
      header: ({ column }) => <DataGridColumnHeader column={column} title="شماره معرفی‌نامه" />,
      cell: ({ row }) => (
        <Link href={`/dashboard/introductions/${row.original.id}`} className="font-mono text-xs font-semibold text-primary hover:underline">
          {row.original.introNumber}
        </Link>
      ),
    },
    {
      accessorKey: 'personnel',
      id: 'personnel',
      header: ({ column }) => <DataGridColumnHeader column={column} title="پرسنل" />,
      cell: ({ row }) => {
        const item = row.original.personnel
        return item ? (
          <div className="space-y-1">
            <Link href={`/dashboard/personnel/${item.id}`} className="block text-sm font-medium hover:text-primary" onClick={(e) => e.stopPropagation()}>
              {item.firstName} {item.lastName}
            </Link>
            <div className="text-xs text-muted-foreground">{item.personnelCode}</div>
          </div>
        ) : <span className="text-muted-foreground">—</span>
      },
    },
    {
      accessorKey: 'supplier',
      id: 'supplier',
      header: ({ column }) => <DataGridColumnHeader column={column} title="تأمین‌کننده" />,
      cell: ({ row }) => row.original.supplier?.name ?? <span className="text-muted-foreground">—</span>,
    },
    {
      accessorKey: 'monthlyLimit',
      id: 'monthlyLimit',
      header: ({ column }) => <DataGridColumnHeader column={column} title="سقف ماهانه" />,
      cell: ({ row }) => <span className="font-mono text-sm">{formatNumber(row.original.monthlyLimit)} ریال</span>,
    },
    {
      accessorKey: 'issueDate',
      id: 'issueDate',
      header: ({ column }) => <DataGridColumnHeader column={column} title="صدور" />,
      cell: ({ row }) => <span className="text-sm text-muted-foreground">{toJalali(row.original.issueDate)}</span>,
    },
    {
      accessorKey: 'expiryDate',
      id: 'expiryDate',
      header: ({ column }) => <DataGridColumnHeader column={column} title="انقضا" />,
      cell: ({ row }) => <span className="text-sm text-muted-foreground">{toJalali(row.original.expiryDate)}</span>,
    },
    {
      accessorKey: 'status',
      id: 'status',
      header: ({ column }) => <DataGridColumnHeader column={column} title="وضعیت" />,
      cell: ({ row }) => <StatusBadge status={row.original.status} />,
    },
    {
      id: 'actions',
      header: '',
      cell: ({ row }) => {
        const item = row.original
        const transitions = INTRODUCTION_STATUS_TRANSITIONS[item.status] ?? []
        return (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" mode="icon" size="sm" onClick={(e) => e.stopPropagation()} aria-label="عملیات">
                <EllipsisVertical className="size-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem onClick={() => router.push(`/dashboard/introductions/${item.id}`)}>مشاهده</DropdownMenuItem>
              {transitions.length > 0 && <DropdownMenuSeparator />}
              {transitions.map((nextStatus) => (
                <DropdownMenuItem key={nextStatus} onClick={() => updateStatus(item.id, nextStatus)}>
                  {introductionStatusLabels[nextStatus]}
                </DropdownMenuItem>
              ))}
              {item.status === 'ACTIVE' && item._count.installments === 0 && (
                <>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem className="text-destructive" onClick={() => setDeleteTarget(item)}>حذف</DropdownMenuItem>
                </>
              )}
            </DropdownMenuContent>
          </DropdownMenu>
        )
      },
    },
  ], [router])

  const table = useReactTable({
    data: items,
    columns,
    getCoreRowModel: getCoreRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    onPaginationChange: setPagination,
    onSortingChange: setSorting,
    manualPagination: true,
    manualSorting: true,
    manualFiltering: true,
    pageCount: Math.ceil(total / pagination.pageSize),
    state: { pagination, sorting },
  })

  return (
    <>
      {deleteTarget && <DeleteDialog item={deleteTarget} onClose={() => setDeleteTarget(null)} />}
      <DataGrid
        table={table}
        recordCount={total}
        isLoading={isLoading}
        onRowClick={(row) => router.push(`/dashboard/introductions/${row.id}`)}
        tableLayout={{ columnsResizable: true, columnsPinnable: true, columnsMovable: true, columnsVisibility: true }}
        tableClassNames={{ edgeCell: 'px-5' }}
      >
        <Card>
          <CardHeader className="flex flex-wrap items-center justify-between gap-3 px-5 py-4">
            <div className="relative">
              <Search className="absolute start-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
              <input
                className="h-9 w-72 rounded-md border border-input bg-background ps-9 pe-9 text-sm placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-ring"
                placeholder="جستجو: شماره، پرسنل، کد پرسنلی، تأمین‌کننده"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                onKeyDown={(e) => { if (e.key === 'Enter') { setSearchQuery(search); setPagination((p) => ({ ...p, pageIndex: 0 })) } }}
              />
              {search && (
                <button className="absolute end-3 top-1/2 -translate-y-1/2" onClick={() => { setSearch(''); setSearchQuery(''); setPagination((p) => ({ ...p, pageIndex: 0 })) }}>
                  <X className="size-4 text-muted-foreground" />
                </button>
              )}
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {['all', 'ACTIVE', 'USED', 'EXPIRED', 'CANCELLED'].map((value) => (
                <Button
                  key={value}
                  variant={status === value ? 'primary' : 'outline'}
                  size="sm"
                  onClick={() => { setStatus(value); setPagination((p) => ({ ...p, pageIndex: 0 })) }}
                >
                  {value === 'all' ? 'همه' : introductionStatusLabels[value]}
                </Button>
              ))}
              <Link href="/dashboard/introductions/new">
                <Button size="sm" variant="primary">
                  <Plus className="me-1 size-4" />
                  معرفی‌نامه جدید
                </Button>
              </Link>
            </div>
          </CardHeader>
          <CardTable>
            <ScrollArea>
              {!isLoading && items.length === 0 ? (
                <EmptyState title="هیچ معرفی‌نامه‌ای یافت نشد" description="اولین معرفی‌نامه را از روی درخواست تاییدشده ثبت کنید." illustration="11" actionLabel="معرفی‌نامه جدید" actionHref="/dashboard/introductions/new" />
              ) : (
                <DataGridTable />
              )}
              <ScrollBar orientation="horizontal" />
            </ScrollArea>
          </CardTable>
          <CardFooter><DataGridPagination /></CardFooter>
        </Card>
      </DataGrid>
    </>
  )
}
