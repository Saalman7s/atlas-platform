'use client'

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
import { useContractList, useDeleteContract, useChangeContractStatus } from '@/hooks/use-contracts'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardFooter, CardHeader, CardTable } from '@/components/ui/card'
import { DataGrid } from '@/components/ui/data-grid'
import { EmptyState } from '@/components/common/empty-state'
import { DataGridColumnHeader } from '@/components/ui/data-grid-column-header'
import { DataGridPagination } from '@/components/ui/data-grid-pagination'
import { DataGridTable } from '@/components/ui/data-grid-table'
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from '@/components/ui/dropdown-menu'
import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { ScrollArea, ScrollBar } from '@/components/ui/scroll-area'
import { Skeleton } from '@/components/ui/skeleton'
import { ContractStatusBadge, ContractTypeBadge } from './contract-status-badge'
import { contractStatusLabels, contractTypeLabels, CONTRACT_STATUS_TRANSITIONS } from '@/lib/constants/contract'
import { formatNumber } from '@/lib/utils/format'

interface ContractRow {
  id: string
  contractNumber: string
  title: string
  type: string
  status: string
  maxMonthlyCredit: string | null
  startDate: string
  endDate: string
  supplier: { id: string; name: string; code: string; category: string } | null
  _count: { introductions: number; expenses: number }
}

function DeleteDialog({ contract, onClose }: { contract: ContractRow; onClose: () => void }) {
  const del = useDeleteContract()
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
      <div className="bg-card rounded-xl border border-border p-6 shadow-xl max-w-sm w-full mx-4">
        <h3 className="font-semibold mb-2">حذف قرارداد</h3>
        <p className="text-sm text-muted-foreground mb-5">«{contract.title}» حذف شود؟ فقط قراردادهای پیش‌نویس قابل حذف هستند.</p>
        <div className="flex gap-3 justify-end">
          <Button variant="outline" size="sm" onClick={onClose} disabled={del.isPending}>انصراف</Button>
          <Button variant="destructive" size="sm" onClick={async () => { await del.mutateAsync(contract.id); onClose() }} disabled={del.isPending}>
            {del.isPending ? 'در حال حذف...' : 'حذف'}
          </Button>
        </div>
      </div>
    </div>
  )
}

export function ContractsTable() {
  const router = useRouter()
  const changeStatus = useChangeContractStatus()
  const [deleteTarget, setDeleteTarget] = useState<ContractRow | null>(null)

  const [pagination, setPagination] = useState<PaginationState>({ pageIndex: 0, pageSize: 10 })
  const [sorting, setSorting] = useState<SortingState>([{ id: 'createdAt', desc: true }])
  const [search, setSearch] = useState('')
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedType, setSelectedType] = useState('all')
  const [selectedStatus, setSelectedStatus] = useState('all')

  const { data, isLoading } = useContractList({
    page: pagination.pageIndex + 1,
    limit: pagination.pageSize,
    search: searchQuery,
    type: selectedType !== 'all' ? selectedType : '',
    status: selectedStatus !== 'all' ? selectedStatus : '',
    sortBy: sorting[0]?.id ?? 'createdAt',
    sortOrder: sorting[0]?.desc ? 'desc' : 'asc',
  })

  const items: ContractRow[] = data?.data?.items ?? []

  if (!isLoading && items.length === 0) return (
    <EmptyState
      title="هنوز قراردادی ثبت نشده"
      description="اولین قرارداد با فروشگاه را ثبت کنید"
      illustration="11"
      actionLabel="قرارداد جدید"
      actionHref="/dashboard/contracts/new"
    />
  )

  const columns = useMemo<ColumnDef<ContractRow>[]>(() => [
    {
      accessorKey: 'contractNumber',
      id: 'contractNumber',
      header: ({ column }) => <DataGridColumnHeader title="شماره قرارداد" visibility column={column} />,
      cell: ({ row }) => (
        <Link href={`/dashboard/contracts/${row.original.id}`} className="font-mono text-primary text-xs hover:underline">
          {row.original.contractNumber}
        </Link>
      ),
      meta: { skeleton: <Skeleton className="h-4 w-32" /> },
      size: 160,
      enableSorting: false,
    },
    {
      accessorKey: 'title',
      id: 'title',
      header: ({ column }) => <DataGridColumnHeader title="عنوان" visibility column={column} />,
      cell: ({ row }) => (
        <div className="max-w-[200px]">
          <div className="font-medium text-sm truncate">{row.original.title}</div>
          {row.original.supplier && <div className="text-xs text-muted-foreground truncate">{row.original.supplier.name}</div>}
        </div>
      ),
      meta: { skeleton: <div><Skeleton className="h-4 w-40 mb-1" /><Skeleton className="h-3 w-24" /></div> },
      size: 220,
      enableSorting: true,
    },
    {
      accessorKey: 'type',
      id: 'type',
      header: ({ column }) => <DataGridColumnHeader title="نوع" visibility column={column} />,
      cell: ({ row }) => <ContractTypeBadge type={row.original.type} />,
      meta: { skeleton: <Skeleton className="h-5 w-16" /> },
      size: 100,
      enableSorting: false,
    },
    {
      accessorKey: 'maxMonthlyCredit',
      id: 'maxMonthlyCredit',
      header: ({ column }) => <DataGridColumnHeader title="سقف اعتبار ماهانه" visibility column={column} />,
      cell: ({ row }) => <span className="font-mono text-sm">{formatNumber(Number(row.original.maxMonthlyCredit ?? 0))}</span>,
      meta: { skeleton: <Skeleton className="h-4 w-24" /> },
      size: 140,
      enableSorting: true,
    },
    {
      accessorKey: 'startDate',
      id: 'startDate',
      header: ({ column }) => <DataGridColumnHeader title="شروع" visibility column={column} />,
      cell: ({ row }) => <span className="text-xs text-muted-foreground">{new Date(row.original.startDate).toLocaleDateString('fa-IR')}</span>,
      meta: { skeleton: <Skeleton className="h-4 w-20" /> },
      size: 100,
      enableSorting: true,
    },
    {
      accessorKey: 'endDate',
      id: 'endDate',
      header: ({ column }) => <DataGridColumnHeader title="پایان" visibility column={column} />,
      cell: ({ row }) => {
        const end = new Date(row.original.endDate)
        const isNear = end <= new Date(Date.now() + 30 * 24 * 60 * 60 * 1000) && end > new Date() && row.original.status === 'ACTIVE'
        return (
          <span className={`text-xs ${isNear ? 'text-warning font-semibold' : 'text-muted-foreground'}`}>
            {end.toLocaleDateString('fa-IR')}
            {isNear && ' ⚠️'}
          </span>
        )
      },
      meta: { skeleton: <Skeleton className="h-4 w-20" /> },
      size: 110,
      enableSorting: true,
    },
    {
      accessorKey: 'status',
      id: 'status',
      header: ({ column }) => <DataGridColumnHeader title="وضعیت" visibility column={column} />,
      cell: ({ row }) => <ContractStatusBadge status={row.original.status} />,
      meta: { skeleton: <Skeleton className="h-5 w-20" /> },
      size: 110,
      enableSorting: false,
    },
    {
      id: 'credits',
      header: ({ column }) => <DataGridColumnHeader title="اعتبارات" visibility column={column} />,
      cell: ({ row }) => (
        <Badge variant={row.original._count.introductions > 0 ? 'info' : 'outline'}>{row.original._count.introductions}</Badge>
      ),
      meta: { skeleton: <Skeleton className="h-5 w-8" /> },
      size: 80,
      enableSorting: false,
    },
    {
      id: 'actions',
      header: () => null,
      cell: ({ row }) => {
        const c = row.original
        const transitions = CONTRACT_STATUS_TRANSITIONS[c.status] ?? []
        return (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" mode="icon" size="sm" aria-label="عملیات">
                <EllipsisVertical className="size-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="min-w-40">
              <DropdownMenuItem onClick={() => router.push(`/dashboard/contracts/${c.id}`)}>
                مشاهده
              </DropdownMenuItem>
              {(c.status === 'DRAFT' || c.status === 'ACTIVE') && (
                <DropdownMenuItem onClick={() => router.push(`/dashboard/contracts/${c.id}/edit`)}>
                  ویرایش
                </DropdownMenuItem>
              )}
              {transitions.length > 0 && <DropdownMenuSeparator />}
              {transitions.map((s) => (
                <DropdownMenuItem key={s} onClick={() => changeStatus.mutateAsync({ id: c.id, status: s })}>
                  {contractStatusLabels[s] ?? s}
                </DropdownMenuItem>
              ))}
              {c.status === 'DRAFT' && (
                <>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem className="text-destructive" onClick={() => setDeleteTarget(c)}>حذف</DropdownMenuItem>
                </>
              )}
            </DropdownMenuContent>
          </DropdownMenu>
        )
      },
      size: 48,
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

  const Toolbar = () => (
    <CardHeader className="flex-col flex-wrap sm:flex-row items-stretch sm:items-center py-5 gap-3">
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 flex-1">
        <div className="relative">
          <Search className="size-4 text-muted-foreground absolute start-3 top-1/2 -translate-y-1/2" />
          <Input
            placeholder="جستجو در شماره، عنوان یا تأمین‌کننده..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            onKeyDown={(e) => { if (e.key === 'Enter') { setSearchQuery(search); setPagination({ ...pagination, pageIndex: 0 }) } }}
            disabled={isLoading}
            className="ps-9 w-full sm:w-72"
          />
          {searchQuery && (
            <Button mode="icon" variant="dim" className="absolute end-1.5 top-1/2 -translate-y-1/2 h-6 w-6"
              onClick={() => { setSearch(''); setSearchQuery(''); }}>
              <X className="size-3" />
            </Button>
          )}
        </div>
        <Select value={selectedType} onValueChange={(v) => { setSelectedType(v); setPagination({ ...pagination, pageIndex: 0 }) }} disabled={isLoading}>
          <SelectTrigger className="w-full sm:w-36"><SelectValue placeholder="نوع" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">همه انواع</SelectItem>
            {Object.entries(contractTypeLabels).map(([k, v]) => <SelectItem key={k} value={k}>{v}</SelectItem>)}
          </SelectContent>
        </Select>
        <Select value={selectedStatus} onValueChange={(v) => { setSelectedStatus(v); setPagination({ ...pagination, pageIndex: 0 }) }} disabled={isLoading}>
          <SelectTrigger className="w-full sm:w-36"><SelectValue placeholder="وضعیت" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">همه وضعیت‌ها</SelectItem>
            {Object.entries(contractStatusLabels).map(([k, v]) => <SelectItem key={k} value={k}>{v}</SelectItem>)}
          </SelectContent>
        </Select>
      </div>
      <Link href="/dashboard/contracts/new">
        <Button><Plus className="size-4 me-1.5" />قرارداد جدید</Button>
      </Link>
    </CardHeader>
  )

  return (
    <>
      {deleteTarget && <DeleteDialog contract={deleteTarget} onClose={() => setDeleteTarget(null)} />}
      <DataGrid
        table={table}
        recordCount={data?.data?.pagination?.total ?? 0}
        isLoading={isLoading}
        onRowClick={(row) => router.push(`/dashboard/contracts/${row.id}`)}
        tableLayout={{ columnsResizable: true, columnsPinnable: true, columnsMovable: true, columnsVisibility: true }}
        tableClassNames={{ edgeCell: 'px-5' }}
      >
        <Card>
          <Toolbar />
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
    </>
  )
}
