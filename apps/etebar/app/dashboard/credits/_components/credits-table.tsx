'use client'

import { useMemo, useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import {
  ColumnDef, getCoreRowModel, getFilteredRowModel,
  getPaginationRowModel, PaginationState, SortingState, useReactTable,
} from '@tanstack/react-table'
import { Search, X, Plus, EllipsisVertical } from 'lucide-react'
import { useCreditList, useDeleteCredit } from '@/hooks/use-credits'
import { Button } from '@/components/ui/button'
import { Card, CardFooter, CardHeader, CardTable } from '@/components/ui/card'
import { DataGrid } from '@/components/ui/data-grid'
import { DataGridColumnHeader } from '@/components/ui/data-grid-column-header'
import { DataGridPagination } from '@/components/ui/data-grid-pagination'
import { DataGridTable } from '@/components/ui/data-grid-table'
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from '@/components/ui/dropdown-menu'
import { ScrollArea, ScrollBar } from '@/components/ui/scroll-area'
import { EmptyState } from '@/components/common/empty-state'
import { CreditStatusBadge } from './credit-status-badge'
import { creditTypeLabels } from '@/lib/constants/credit'
import { formatNumber } from '@/lib/utils/format'
import { KeenIcon } from '@/components/ui/keenicons'

interface CreditRow {
  id: string
  creditNumber: string
  creditType: string
  status: string
  totalAmount: string
  remainingAmount: string
  installmentCount: number
  startDate: string
  endDate: string | null
  personnel: { id: string; firstName: string; lastName: string; personnelCode: string } | null
  supplier: { name: string } | null
}

function DeleteDialog({ id, creditNumber, onClose }: { id: string; creditNumber: string; onClose: () => void }) {
  const deleteCredit = useDeleteCredit()
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
      <div className="bg-card rounded-xl border border-border p-6 shadow-xl max-w-sm w-full mx-4">
        <div className="flex items-center gap-3 mb-4">
          <div className="w-10 h-10 rounded-full bg-destructive/10 text-destructive flex items-center justify-center">
            <KeenIcon icon="trash" className="text-lg" />
          </div>
          <div>
            <h3 className="font-semibold">حذف اعتبار</h3>
            <p className="text-muted-foreground text-sm">{creditNumber}</p>
          </div>
        </div>
        <p className="text-sm mb-5">آیا مطمئن هستید؟ این عمل غیرقابل بازگشت است.</p>
        <div className="flex gap-3 justify-end">
          <Button variant="outline" size="sm" onClick={onClose} disabled={deleteCredit.isPending}>انصراف</Button>
          <Button variant="destructive" size="sm" onClick={async () => { await deleteCredit.mutateAsync(id); onClose() }} disabled={deleteCredit.isPending}>
            {deleteCredit.isPending ? 'در حال حذف...' : 'حذف'}
          </Button>
        </div>
      </div>
    </div>
  )
}

export function CreditsTable() {
  const router = useRouter()
  const [deleteTarget, setDeleteTarget] = useState<{ id: string; creditNumber: string } | null>(null)
  const [pagination, setPagination] = useState<PaginationState>({ pageIndex: 0, pageSize: 10 })
  const [sorting, setSorting] = useState<SortingState>([{ id: 'createdAt', desc: true }])
  const [search, setSearch] = useState('')
  const [searchQuery, setSearchQuery] = useState('')

  const { data, isLoading } = useCreditList({
    page: pagination.pageIndex + 1,
    limit: pagination.pageSize,
    search: searchQuery,
    sortBy: sorting[0]?.id ?? 'createdAt',
    sortOrder: sorting[0]?.desc ? 'desc' : 'asc',
  })
  const items: CreditRow[] = data?.data?.items ?? []
  const total = data?.data?.pagination?.total ?? 0

  const columns = useMemo<ColumnDef<CreditRow>[]>(() => [
    {
      accessorKey: 'creditNumber',
      header: ({ column }) => <DataGridColumnHeader column={column} title="شماره اعتبار" />,
      cell: ({ row }) => <span className="font-mono text-xs font-semibold">{row.original.creditNumber}</span>,
    },
    {
      accessorKey: 'personnel',
      header: ({ column }) => <DataGridColumnHeader column={column} title="پرسنل" />,
      cell: ({ row }) => {
        const p = row.original.personnel
        return p ? (
          <Link href={`/dashboard/personnel/${p.id}`} className="font-medium hover:text-primary text-sm" onClick={e => e.stopPropagation()}>
            {p.firstName} {p.lastName}
          </Link>
        ) : <span className="text-muted-foreground">-</span>
      },
    },
    {
      accessorKey: 'creditType',
      header: ({ column }) => <DataGridColumnHeader column={column} title="نوع" />,
      cell: ({ row }) => <span className="text-sm">{creditTypeLabels[row.original.creditType] ?? row.original.creditType}</span>,
    },
    {
      accessorKey: 'supplier',
      header: ({ column }) => <DataGridColumnHeader column={column} title="فروشگاه" />,
      cell: ({ row }) => row.original.supplier?.name ?? <span className="text-muted-foreground">-</span>,
    },
    {
      accessorKey: 'totalAmount',
      header: ({ column }) => <DataGridColumnHeader column={column} title="مبلغ کل (ریال)" />,
      cell: ({ row }) => <span className="font-mono text-sm">{formatNumber(Number(row.original.totalAmount))}</span>,
    },
    {
      accessorKey: 'status',
      header: ({ column }) => <DataGridColumnHeader column={column} title="وضعیت" />,
      cell: ({ row }) => <CreditStatusBadge status={row.original.status} />,
    },
    {
      id: 'actions',
      header: '',
      cell: ({ row }) => (
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" mode="icon" size="sm" onClick={e => e.stopPropagation()}>
              <EllipsisVertical className="size-4" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem onClick={() => router.push(`/dashboard/credits/${row.original.id}`)}>مشاهده</DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem className="text-destructive" onClick={() => setDeleteTarget({ id: row.original.id, creditNumber: row.original.creditNumber })}>حذف</DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      ),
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
      {deleteTarget && <DeleteDialog id={deleteTarget.id} creditNumber={deleteTarget.creditNumber} onClose={() => setDeleteTarget(null)} />}
      <DataGrid
        table={table}
        recordCount={total}
        isLoading={isLoading}
        onRowClick={row => router.push(`/dashboard/credits/${row.id}`)}
        tableLayout={{ columnsResizable: true, columnsPinnable: true, columnsMovable: true, columnsVisibility: true }}
        tableClassNames={{ edgeCell: 'px-5' }}
      >
        <Card>
          <CardHeader className="py-4 px-5 flex flex-wrap gap-3 items-center justify-between">
            <div className="relative">
              <Search className="absolute start-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <input
                className="ps-9 pe-9 h-9 w-64 rounded-md border border-input bg-background text-sm placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-ring"
                placeholder="جستجو در اعتبارات..."
                value={search}
                onChange={e => setSearch(e.target.value)}
                onKeyDown={e => { if (e.key === 'Enter') { setSearchQuery(search); setPagination(p => ({ ...p, pageIndex: 0 })) } }}
              />
              {search && (
                <button className="absolute end-3 top-1/2 -translate-y-1/2" onClick={() => { setSearch(''); setSearchQuery('') }}>
                  <X className="h-4 w-4 text-muted-foreground" />
                </button>
              )}
            </div>
            <Link href="/dashboard/credits/new">
              <Button size="sm"><Plus className="h-4 w-4 me-1" />اعتبار جدید</Button>
            </Link>
          </CardHeader>
          <CardTable>
            <ScrollArea>
              {!isLoading && items.length === 0 ? (
                <EmptyState title="هیچ اعتباری یافت نشد" description="اولین اعتبار را ثبت کنید" illustration="1" actionLabel="اعتبار جدید" actionHref="/dashboard/credits/new" />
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
