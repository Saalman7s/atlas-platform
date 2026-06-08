'use client'

// Source: vendor/metronic/metronic-tailwind-react-demos/app/(protected)/user-management/users/components/user-list.tsx
import { useMemo, useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import {
  ColumnDef,
  getCoreRowModel,
  getFilteredRowModel,
  getPaginationRowModel,
  PaginationState,
  SortingState,
  useReactTable,
} from '@tanstack/react-table'
import { toJalali } from '@atlas/persian-date'
import {
  usePurchaseRequestList,
  useDeletePurchaseRequest,
} from '@/hooks/use-purchase-requests'
import { useDebouncedSearch } from '@/hooks/use-debounced-search'
import {
  purchaseRequestStatusLabels,
  purchaseRequestStatusVariants,
} from '@/lib/constants/credit'
import { formatCurrency } from '@/lib/utils'
import { EmptyState } from '@/components/common/empty-state'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardFooter, CardHeader, CardTable } from '@/components/ui/card'
import { DataGrid } from '@/components/ui/data-grid'
import { DataGridColumnHeader } from '@/components/ui/data-grid-column-header'
import { DataGridPagination } from '@/components/ui/data-grid-pagination'
import { DataGridTable } from '@/components/ui/data-grid-table'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { ListToolbar } from '@/components/common/list-toolbar'
import { ScrollArea, ScrollBar } from '@/components/ui/scroll-area'
import { Skeleton } from '@/components/ui/skeleton'
import { KeenIcon } from '@/components/ui/keenicons'

interface PurchaseRow {
  id: string
  status: string
  requestNote: string | null
  totalAmount: string | null
  installmentCount: number | null
  installmentValue: string | null
  requestDate: string
  createdAt: string
  personnel: { id: string; firstName: string; lastName: string; personnelCode: string; department: string | null } | null
  supplier: { id: string; name: string; code: string | null } | null
  creditRequest: { id: string; monthlyLimit: string; status: string } | null
}

function PurchaseActions({ item, onDelete }: { item: PurchaseRow; onDelete: (item: PurchaseRow) => void }) {
  const router = useRouter()
  const canDelete = ['PENDING', 'REJECTED', 'CANCELLED'].includes(item.status)

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" mode="icon" size="sm" onClick={(e) => e.stopPropagation()} aria-label="عملیات">
          <KeenIcon icon="dots-vertical" className="size-4" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuItem onClick={() => router.push(`/dashboard/purchase-requests/${item.id}`)}>
          <KeenIcon icon="eye" className="me-2 size-4" />
          مشاهده جزئیات
        </DropdownMenuItem>
        {canDelete && (
          <DropdownMenuItem
            className="text-destructive focus:text-destructive"
            onClick={(e) => { e.stopPropagation(); onDelete(item) }}
          >
            <KeenIcon icon="trash" className="me-2 size-4" />
            حذف
          </DropdownMenuItem>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

export function PurchaseRequestsTable() {
  const router = useRouter()
  const [pagination, setPagination] = useState<PaginationState>({ pageIndex: 0, pageSize: 20 })
  const [sorting, setSorting] = useState<SortingState>([])
  const { search, debouncedSearch, setSearch } = useDebouncedSearch()
  const [selectedStatus, setSelectedStatus] = useState('all')
  const [deleteTarget, setDeleteTarget] = useState<PurchaseRow | null>(null)
  const deleteRequest = useDeletePurchaseRequest()

  useEffect(() => {
    setPagination((p) => ({ ...p, pageIndex: 0 }))
  }, [debouncedSearch])

  const { data, isLoading } = usePurchaseRequestList({
    page: pagination.pageIndex + 1,
    limit: pagination.pageSize,
    search: debouncedSearch || undefined,
    status: selectedStatus !== 'all' ? selectedStatus : undefined,
  })

  const items: PurchaseRow[] = data?.data?.items ?? []
  const total: number = data?.data?.pagination?.total ?? 0

  const columns = useMemo<ColumnDef<PurchaseRow>[]>(
    () => [
      {
        accessorKey: 'personnel',
        id: 'personnel',
        header: ({ column }) => <DataGridColumnHeader title="پرسنل" visibility={true} column={column} />,
        cell: ({ row }) => {
          const p = row.original.personnel
          if (!p) return <span className="text-muted-foreground text-sm">—</span>
          return (
            <div>
              <p className="text-sm font-medium">{p.firstName} {p.lastName}</p>
              <p className="text-xs text-muted-foreground">{p.personnelCode}</p>
            </div>
          )
        },
        size: 160,
        meta: { headerTitle: 'پرسنل', skeleton: <Skeleton className="h-9 w-28" /> },
        enableSorting: false,
        enableHiding: false,
      },
      {
        accessorKey: 'supplier',
        id: 'supplier',
        header: ({ column }) => <DataGridColumnHeader title="فروشگاه" visibility={true} column={column} />,
        cell: ({ row }) => {
          const s = row.original.supplier
          if (!s) return <span className="text-muted-foreground text-sm">—</span>
          return <span className="text-sm">{s.name}</span>
        },
        size: 150,
        meta: { headerTitle: 'فروشگاه', skeleton: <Skeleton className="h-5 w-24" /> },
        enableSorting: false,
        enableHiding: true,
      },
      {
        accessorKey: 'totalAmount',
        id: 'totalAmount',
        header: ({ column }) => <DataGridColumnHeader title="مبلغ کل" visibility={true} column={column} />,
        cell: ({ row }) => (
          row.original.totalAmount
            ? <span className="text-sm font-medium">{formatCurrency(Number(row.original.totalAmount))}</span>
            : <span className="text-xs text-muted-foreground">تعیین نشده</span>
        ),
        size: 140,
        meta: { headerTitle: 'مبلغ کل', skeleton: <Skeleton className="h-4 w-24" /> },
        enableSorting: false,
        enableHiding: true,
      },
      {
        accessorKey: 'installmentCount',
        id: 'installmentCount',
        header: ({ column }) => <DataGridColumnHeader title="اقساط" visibility={true} column={column} />,
        cell: ({ row }) => (
          row.original.installmentCount
            ? (
              <div>
                <span className="text-sm">{row.original.installmentCount} قسط</span>
                {row.original.installmentValue && (
                  <p className="text-xs text-muted-foreground">{formatCurrency(Number(row.original.installmentValue))} ریال/ماه</p>
                )}
              </div>
            )
            : <span className="text-xs text-muted-foreground">—</span>
        ),
        size: 130,
        meta: { headerTitle: 'اقساط', skeleton: <Skeleton className="h-4 w-16" /> },
        enableSorting: false,
        enableHiding: true,
      },
      {
        accessorKey: 'status',
        id: 'status',
        header: ({ column }) => <DataGridColumnHeader title="وضعیت" visibility={true} column={column} />,
        cell: ({ row }) => (
          <Badge
            variant={(purchaseRequestStatusVariants[row.original.status] as any) ?? 'secondary'}
            appearance="light"
            size="sm"
          >
            {purchaseRequestStatusLabels[row.original.status] ?? row.original.status}
          </Badge>
        ),
        size: 160,
        meta: { headerTitle: 'وضعیت', skeleton: <Skeleton className="h-6 w-28 rounded-full" /> },
        enableSorting: true,
        enableHiding: true,
      },
      {
        accessorKey: 'requestDate',
        id: 'requestDate',
        header: ({ column }) => <DataGridColumnHeader title="تاریخ درخواست" visibility={true} column={column} />,
        cell: ({ row }) => (
          <span className="text-sm text-muted-foreground">{toJalali(row.original.requestDate)}</span>
        ),
        size: 115,
        meta: { headerTitle: 'تاریخ درخواست', skeleton: <Skeleton className="h-4 w-20" /> },
        enableSorting: true,
        enableHiding: true,
      },
      {
        id: 'actions',
        header: '',
        cell: ({ row }) => <PurchaseActions item={row.original} onDelete={setDeleteTarget} />,
        size: 50,
        meta: { skeleton: <Skeleton className="size-7 rounded" /> },
        enableSorting: false,
        enableHiding: false,
        enableResizing: false,
      },
    ],
    [],
  )

  const [columnOrder, setColumnOrder] = useState<string[]>(columns.map((c) => c.id as string))

  const table = useReactTable({
    columns,
    data: items,
    pageCount: Math.ceil(total / pagination.pageSize),
    getRowId: (row: PurchaseRow) => row.id,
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
            <AlertDialogTitle>حذف درخواست خرید اعتباری</AlertDialogTitle>
            <AlertDialogDescription>آیا مطمئن هستید؟ این عملیات قابل بازگشت نیست.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>انصراف</AlertDialogCancel>
            <AlertDialogAction onClick={async () => {
              if (deleteTarget) {
                await deleteRequest.mutateAsync(deleteTarget.id)
                setDeleteTarget(null)
              }
            }}>حذف</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <DataGrid
        table={table}
        recordCount={total}
        isLoading={isLoading}
        onRowClick={(row) => router.push(`/dashboard/purchase-requests/${row.id}`)}
        tableLayout={{ columnsResizable: true, columnsPinnable: true, columnsMovable: true, columnsVisibility: true }}
        tableClassNames={{ edgeCell: 'px-5' }}
      >
        <Card>
          <CardHeader className="flex-col sm:flex-row items-stretch sm:items-center py-5 gap-2.5">
            <ListToolbar
              search={search}
              onSearch={setSearch}
              searchPlaceholder="جستجو: نام و نام خانوادگی، کد پرسنلی، فروشگاه"
              searchClassName="ps-9 w-full sm:w-72"
              filters={[
                { key: 'status', label: 'وضعیت', options: Object.entries(purchaseRequestStatusLabels).map(([k, v]) => ({ value: k, label: v })) },
              ]}
              activeFilters={{ status: selectedStatus !== 'all' ? [selectedStatus] : [] }}
              onFilterChange={(key, values) => {
                if (key === 'status') setSelectedStatus(values[0] ?? 'all')
                setPagination((p) => ({ ...p, pageIndex: 0 }))
              }}
            />
          </CardHeader>
          <CardTable>
            <ScrollArea>
              {!isLoading && items.length === 0 ? (
                <EmptyState
                  title="هیچ درخواستی یافت نشد"
                  description="اولین درخواست خرید اعتباری را ثبت کنید"
                  illustration="1"
                  actionLabel="درخواست جدید"
                  actionHref="/dashboard/purchase-requests/new"
                />
              ) : (
                <DataGridTable />
              )}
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
