'use client'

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
import { KeenIcon } from '@/components/ui/keenicons'
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { ListToolbar } from '@/components/common/list-toolbar'
import { useContractList, useDeleteContract, useChangeContractStatus } from '@/hooks/use-contracts'
import { useDebouncedSearch } from '@/hooks/use-debounced-search'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardFooter, CardHeader, CardTable } from '@/components/ui/card'
import { DataGrid } from '@/components/ui/data-grid'
import { EmptyState } from '@/components/common/empty-state'
import { DataGridColumnHeader } from '@/components/ui/data-grid-column-header'
import { DataGridPagination } from '@/components/ui/data-grid-pagination'
import { DataGridTable } from '@/components/ui/data-grid-table'
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from '@/components/ui/dropdown-menu'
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

export function ContractsTable() {
  const router = useRouter()
  const changeStatus = useChangeContractStatus()
  const deleteContract = useDeleteContract()
  const [deleteTarget, setDeleteTarget] = useState<ContractRow | null>(null)

  const [pagination, setPagination] = useState<PaginationState>({ pageIndex: 0, pageSize: 10 })
  const [sorting, setSorting] = useState<SortingState>([{ id: 'createdAt', desc: true }])
  const { search, debouncedSearch, setSearch } = useDebouncedSearch()
  const [selectedType, setSelectedType] = useState('all')
  const [selectedStatus, setSelectedStatus] = useState('all')

  useEffect(() => {
    setPagination((p) => ({ ...p, pageIndex: 0 }))
  }, [debouncedSearch])

  const { data, isLoading } = useContractList({
    page: pagination.pageIndex + 1,
    limit: pagination.pageSize,
    search: debouncedSearch,
    type: selectedType !== 'all' ? selectedType : '',
    status: selectedStatus !== 'all' ? selectedStatus : '',
    sortBy: sorting[0]?.id ?? 'createdAt',
    sortOrder: sorting[0]?.desc ? 'desc' : 'asc',
  })

  const items: ContractRow[] = data?.data?.items ?? []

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
      meta: { skeleton: <Skeleton className="h-4 w-32" /> , headerTitle: 'شماره قرارداد'},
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
      meta: { skeleton: <div><Skeleton className="h-4 w-40 mb-1" /><Skeleton className="h-3 w-24" /></div> , headerTitle: 'عنوان'},
      size: 220,
      enableSorting: true,
    },
    {
      accessorKey: 'type',
      id: 'type',
      header: ({ column }) => <DataGridColumnHeader title="نوع" visibility column={column} />,
      cell: ({ row }) => <ContractTypeBadge type={row.original.type} />,
      meta: { skeleton: <Skeleton className="h-5 w-16" /> , headerTitle: 'نوع'},
      size: 100,
      enableSorting: false,
    },
    {
      accessorKey: 'maxMonthlyCredit',
      id: 'maxMonthlyCredit',
      header: ({ column }) => <DataGridColumnHeader title="سقف اعتبار ماهانه" visibility column={column} />,
      cell: ({ row }) => <span className="font-mono text-sm">{formatNumber(Number(row.original.maxMonthlyCredit ?? 0))}</span>,
      meta: { skeleton: <Skeleton className="h-4 w-24" /> , headerTitle: 'سقف اعتبار ماهانه'},
      size: 140,
      enableSorting: true,
    },
    {
      accessorKey: 'startDate',
      id: 'startDate',
      header: ({ column }) => <DataGridColumnHeader title="شروع" visibility column={column} />,
      cell: ({ row }) => <span className="text-xs text-muted-foreground">{new Date(row.original.startDate).toLocaleDateString('fa-IR')}</span>,
      meta: { skeleton: <Skeleton className="h-4 w-20" /> , headerTitle: 'شروع'},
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
      meta: { skeleton: <Skeleton className="h-4 w-20" /> , headerTitle: 'پایان'},
      size: 110,
      enableSorting: true,
    },
    {
      accessorKey: 'status',
      id: 'status',
      header: ({ column }) => <DataGridColumnHeader title="وضعیت" visibility column={column} />,
      cell: ({ row }) => <ContractStatusBadge status={row.original.status} />,
      meta: { skeleton: <Skeleton className="h-5 w-20" /> , headerTitle: 'وضعیت'},
      size: 110,
      enableSorting: false,
    },
    {
      id: 'credits',
      header: ({ column }) => <DataGridColumnHeader title="اعتبارات" visibility column={column} />,
      cell: ({ row }) => (
        <Badge variant={row.original._count.introductions > 0 ? 'info' : 'outline'}>{row.original._count.introductions}</Badge>
      ),
      meta: { skeleton: <Skeleton className="h-5 w-8" /> , headerTitle: 'اعتبارات'},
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
                <KeenIcon icon="dots-vertical" className="text-base" />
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

  return (
    <>
      <AlertDialog open={!!deleteTarget} onOpenChange={(open) => { if (!open) setDeleteTarget(null) }}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>حذف قرارداد</AlertDialogTitle>
            <AlertDialogDescription>«{deleteTarget?.title}» حذف شود؟ فقط قراردادهای پیش‌نویس قابل حذف هستند.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deleteContract.isPending}>انصراف</AlertDialogCancel>
            <AlertDialogAction
              disabled={deleteContract.isPending}
              onClick={async () => { if (deleteTarget) await deleteContract.mutateAsync(deleteTarget.id); setDeleteTarget(null) }}
            >
              {deleteContract.isPending ? 'در حال حذف...' : 'حذف'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
      {!isLoading && items.length === 0 ? (
        <EmptyState
          title="هنوز قراردادی ثبت نشده"
          description="اولین قرارداد با فروشگاه را ثبت کنید"
          illustration="11"
          actionLabel="قرارداد جدید"
          actionHref="/dashboard/contracts/new"
        />
      ) : (
        <DataGrid
          table={table}
          recordCount={data?.data?.pagination?.total ?? 0}
          isLoading={isLoading}
          onRowClick={(row) => router.push(`/dashboard/contracts/${row.id}`)}
          tableLayout={{ columnsResizable: true, columnsPinnable: true, columnsMovable: true, columnsVisibility: true }}
          tableClassNames={{ edgeCell: 'px-5' }}
        >
          <Card>
            <CardHeader className="flex-col sm:flex-row items-stretch sm:items-center py-5 gap-2.5">
              <ListToolbar
                search={search}
                onSearch={setSearch}
                searchPlaceholder="جستجو در شماره، عنوان یا تأمین‌کننده..."
                searchClassName="ps-9 w-full sm:w-80"
                filters={[
                  { key: 'type', label: 'نوع', options: Object.entries(contractTypeLabels).map(([k, v]) => ({ value: k, label: v })) },
                  { key: 'status', label: 'وضعیت', options: Object.entries(contractStatusLabels).map(([k, v]) => ({ value: k, label: v })) },
                ]}
                activeFilters={{
                  type: selectedType !== 'all' ? [selectedType] : [],
                  status: selectedStatus !== 'all' ? [selectedStatus] : [],
                }}
                onFilterChange={(key, values) => {
                  if (key === 'type') setSelectedType(values[0] ?? 'all')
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
            <CardFooter>
              <DataGridPagination />
            </CardFooter>
          </Card>
        </DataGrid>
      )}
    </>
  )
}
