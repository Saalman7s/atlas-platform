'use client'

// Source: vendor/metronic/metronic-tailwind-react-demos/app/(protected)/user-management/users/components/user-list.tsx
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
import { toJalali } from '@atlas/persian-date'
import { useCreditList, useDeleteCredit, useUpdateCreditStatus, useBulkUpdateCreditStatus } from '@/hooks/use-credits'
import { useDebouncedSearch } from '@/hooks/use-debounced-search'
import { creditStatusLabels, creditStatusVariants, CREDIT_STATUS_TRANSITIONS } from '@/lib/constants/credit'
import { formatNumber } from '@/lib/utils/format'
import { UserAvatar } from '@/components/ui/user-avatar'
import { EmptyState } from '@atlas/ui'
import { Badge } from '@atlas/ui'
import { Button } from '@atlas/ui'
import { Card, CardFooter, CardHeader, CardTable } from '@atlas/ui'
import { DataGrid } from '@atlas/ui'
import { DataGridColumnHeader } from '@atlas/ui'
import { DataGridPagination } from '@atlas/ui'
import { DataGridTable } from '@atlas/ui'
import { usePersistedTableState } from '@atlas/ui'
import { Checkbox } from '@atlas/ui'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@atlas/ui'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@atlas/ui'
import { Input } from '@atlas/ui'
import { ListToolbar } from '@atlas/ui'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@atlas/ui'
import { ScrollArea, ScrollBar } from '@atlas/ui'
import { Skeleton } from '@atlas/ui'
import { KeenIcon } from '@atlas/ui'

interface CreditRow {
  id: string
  monthlyLimit: string
  currentDebt: string
  remainingInst: number
  status: string
  reviewNote: string | null
  createdAt: string
  personnel: {
    id: string
    firstName: string
    lastName: string
    personnelCode: string
    nationalCode: string
    department: string | null
  } | null
}

function CreditActions({
  item,
  onDelete,
}: {
  item: CreditRow
  onDelete: (item: CreditRow) => void
}) {
  const router = useRouter()
  const changeStatus = useUpdateCreditStatus(item.id)
  const transitions = CREDIT_STATUS_TRANSITIONS[item.status] ?? []

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="ghost"
          mode="icon"
          size="sm"
          onClick={(e) => e.stopPropagation()}
          aria-label="عملیات"
        >
          <KeenIcon icon="dots-vertical" className="size-4" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuItem onClick={() => router.push(`/dashboard/credits/${item.id}`)}>
          <KeenIcon icon="eye" className="me-2 size-4" />
          مشاهده
        </DropdownMenuItem>
        {transitions.length > 0 && <DropdownMenuSeparator />}
        {transitions.map((nextStatus) => (
          <DropdownMenuItem
            key={nextStatus}
            onClick={(e) => {
              e.stopPropagation()
              changeStatus.mutate({ status: nextStatus as 'FINANCIAL_REVIEW' | 'APPROVED' | 'REJECTED' | 'CANCELLED' })
            }}
          >
            {creditStatusLabels[nextStatus]}
          </DropdownMenuItem>
        ))}
        <DropdownMenuSeparator />
        <DropdownMenuItem
          className="text-destructive focus:text-destructive"
          onClick={(e) => {
            e.stopPropagation()
            onDelete(item)
          }}
        >
          <KeenIcon icon="trash" className="me-2 size-4" />
          حذف
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

export function CreditsTable() {
  const router = useRouter()
  const deleteCredit = useDeleteCredit()
  const bulkUpdateStatus = useBulkUpdateCreditStatus()

  const [pagination, setPagination] = useState<PaginationState>({ pageIndex: 0, pageSize: 10 })
  const [sorting, setSorting] = usePersistedTableState<SortingState>('etebar:credits-table:sorting', [{ id: 'createdAt', desc: true }])
  const { search, debouncedSearch, setSearch } = useDebouncedSearch()
  const [selectedStatus, setSelectedStatus] = usePersistedTableState<string>('etebar:credits-table:status', 'all')
  const [deleteTarget, setDeleteTarget] = useState<CreditRow | null>(null)
  const [rowSelection, setRowSelection] = useState<Record<string, boolean>>({})

  useEffect(() => {
    setPagination((p) => ({ ...p, pageIndex: 0 }))
  }, [debouncedSearch])

  const { data, isLoading } = useCreditList({
    page: pagination.pageIndex + 1,
    limit: pagination.pageSize,
    search: debouncedSearch,
    status: selectedStatus !== 'all' ? selectedStatus : '',
    sortBy: sorting[0]?.id ?? 'createdAt',
    sortOrder: sorting[0]?.desc ? 'desc' : 'asc',
  })

  const items: CreditRow[] = data?.data?.items ?? []
  const total = data?.data?.pagination?.total ?? 0

  const columns = useMemo<ColumnDef<CreditRow>[]>(
    () => [
      {
        id: 'select',
        header: ({ table }) => (
          <Checkbox
            checked={table.getIsAllPageRowsSelected() || (table.getIsSomePageRowsSelected() && 'indeterminate')}
            onCheckedChange={(v) => table.toggleAllPageRowsSelected(!!v)}
            onClick={(e) => e.stopPropagation()}
            aria-label="انتخاب همه"
          />
        ),
        cell: ({ row }) => (
          <Checkbox
            checked={row.getIsSelected()}
            onCheckedChange={(v) => row.toggleSelected(!!v)}
            onClick={(e) => e.stopPropagation()}
            aria-label="انتخاب ردیف"
          />
        ),
        size: 40,
        enableSorting: false,
        enableHiding: false,
        enableResizing: false,
      },
      {
        accessorKey: 'personnel',
        id: 'personnel',
        header: ({ column }) => (
          <DataGridColumnHeader title="پرسنل" visibility={true} column={column} />
        ),
        cell: ({ row }) => {
          const p = row.original.personnel
          if (!p) return <span className="text-muted-foreground">—</span>
          return (
            <div className="flex items-center gap-3">
              <UserAvatar name={`${p.firstName} ${p.lastName}`} size="sm" />
              <div className="space-y-px">
                <Link
                  href={`/dashboard/personnel/${p.id}`}
                  className="block text-sm font-medium hover:text-primary"
                  onClick={(e) => e.stopPropagation()}
                >
                  {p.firstName} {p.lastName}
                </Link>
                <div className="text-xs text-muted-foreground">{p.personnelCode}</div>
              </div>
            </div>
          )
        },
        size: 220,
        meta: {
          headerTitle: 'پرسنل',
          skeleton: (
            <div className="flex items-center gap-3">
              <Skeleton className="size-8 rounded-full" />
              <div className="space-y-1">
                <Skeleton className="h-4 w-32" />
                <Skeleton className="h-3 w-20" />
              </div>
            </div>
          ),
        },
        enableSorting: false,
        enableHiding: false,
      },
      {
        id: 'department',
        header: ({ column }) => (
          <DataGridColumnHeader title="واحد" visibility={true} column={column} />
        ),
        cell: ({ row }) => {
          const dept = row.original.personnel?.department
          return dept
            ? <span className="text-sm">{dept}</span>
            : <span className="text-muted-foreground">—</span>
        },
        size: 130,
        meta: { headerTitle: 'واحد', skeleton: <Skeleton className="h-4 w-24" /> },
        enableSorting: false,
        enableHiding: true,
      },
      {
        accessorKey: 'monthlyLimit',
        id: 'monthlyLimit',
        header: ({ column }) => (
          <DataGridColumnHeader title="سقف ماهانه (ریال)" visibility={true} column={column} />
        ),
        cell: ({ row }) => (
          <span className="font-mono text-sm">{formatNumber(row.original.monthlyLimit)}</span>
        ),
        size: 165,
        meta: { headerTitle: 'سقف ماهانه', skeleton: <Skeleton className="h-5 w-24" /> },
        enableSorting: true,
        enableHiding: true,
      },
      {
        accessorKey: 'currentDebt',
        id: 'currentDebt',
        header: ({ column }) => (
          <DataGridColumnHeader title="بدهی جاری (ریال)" visibility={true} column={column} />
        ),
        cell: ({ row }) => (
          <span className="font-mono text-sm">{formatNumber(row.original.currentDebt)}</span>
        ),
        size: 160,
        meta: { headerTitle: 'بدهی جاری', skeleton: <Skeleton className="h-5 w-24" /> },
        enableSorting: true,
        enableHiding: true,
      },
      {
        accessorKey: 'remainingInst',
        id: 'remainingInst',
        header: ({ column }) => (
          <DataGridColumnHeader title="اقساط باقی‌مانده" visibility={true} column={column} />
        ),
        cell: ({ row }) => (
          <span className="text-sm">{row.original.remainingInst} قسط</span>
        ),
        size: 145,
        meta: { headerTitle: 'اقساط باقی‌مانده', skeleton: <Skeleton className="h-5 w-16" /> },
        enableSorting: true,
        enableHiding: true,
      },
      {
        accessorKey: 'status',
        id: 'status',
        header: ({ column }) => (
          <DataGridColumnHeader title="وضعیت" visibility={true} column={column} />
        ),
        cell: ({ row }) => (
          <Badge
            variant={creditStatusVariants[row.original.status] ?? 'secondary'}
            appearance="light"
            size="sm"
          >
            {creditStatusLabels[row.original.status] ?? row.original.status}
          </Badge>
        ),
        size: 140,
        meta: { headerTitle: 'وضعیت', skeleton: <Skeleton className="h-6 w-20 rounded-full" /> },
        enableSorting: true,
        enableHiding: true,
      },
      {
        accessorKey: 'createdAt',
        id: 'createdAt',
        header: ({ column }) => (
          <DataGridColumnHeader title="تاریخ ثبت" visibility={true} column={column} />
        ),
        cell: ({ row }) => (
          <span className="text-sm text-muted-foreground">{toJalali(row.original.createdAt)}</span>
        ),
        size: 120,
        meta: { headerTitle: 'تاریخ ثبت', skeleton: <Skeleton className="h-4 w-20" /> },
        enableSorting: true,
        enableHiding: true,
      },
      {
        id: 'actions',
        header: '',
        cell: ({ row }) => (
          <CreditActions item={row.original} onDelete={setDeleteTarget} />
        ),
        size: 50,
        meta: { skeleton: <Skeleton className="size-7 rounded" /> },
        enableSorting: false,
        enableHiding: false,
        enableResizing: false,
      },
    ],
    [],
  )

  const [columnOrder, setColumnOrder] = useState<string[]>(
    columns.map((col) => col.id as string),
  )

  const table = useReactTable({
    columns,
    data: items,
    pageCount: Math.ceil(total / pagination.pageSize),
    getRowId: (row: CreditRow) => row.id,
    state: { pagination, sorting, columnOrder, rowSelection },
    columnResizeMode: 'onChange',
    onColumnOrderChange: setColumnOrder,
    onPaginationChange: setPagination,
    onSortingChange: setSorting,
    onRowSelectionChange: setRowSelection,
    enableRowSelection: true,
    getCoreRowModel: getCoreRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    manualPagination: true,
    manualSorting: true,
    manualFiltering: true,
  })

  const selectedIds = Object.keys(rowSelection).filter((id) => rowSelection[id])
  const selectedRows = items.filter((item) => rowSelection[item.id])
  // اکشن bulk فقط وقتی نشون داده می‌شه که همه‌ی انتخاب‌شده‌ها یک transition مشترک داشته باشن
  const commonTransitions = selectedRows.length > 0
    ? selectedRows.reduce<string[]>((acc, row, idx) => {
        const rowTransitions = CREDIT_STATUS_TRANSITIONS[row.status] ?? []
        return idx === 0 ? rowTransitions : acc.filter((s) => rowTransitions.includes(s))
      }, [])
    : []



  return (
    <>
      <AlertDialog
        open={!!deleteTarget}
        onOpenChange={(open) => { if (!open) setDeleteTarget(null) }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>حذف درخواست اعتبار</AlertDialogTitle>
            <AlertDialogDescription>
              آیا مطمئن هستید؟ این عملیات قابل بازگشت نیست.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>انصراف</AlertDialogCancel>
            <AlertDialogAction
              onClick={async () => {
                if (deleteTarget) {
                  await deleteCredit.mutateAsync(deleteTarget.id)
                  setDeleteTarget(null)
                }
              }}
            >
              حذف
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <DataGrid
        table={table}
        recordCount={total}
        isLoading={isLoading}
        onRowClick={(row) => router.push(`/dashboard/credits/${row.id}`)}
        tableLayout={{
          columnsResizable: true,
          columnsPinnable: true,
          columnsMovable: true,
          columnsVisibility: true,
        }}
        tableClassNames={{ edgeCell: 'px-5' }}
      >
        <Card>
          <CardHeader className="flex-col sm:flex-row items-stretch sm:items-center py-5 gap-2.5">
            <ListToolbar
              search={search}
              onSearch={setSearch}
              searchPlaceholder="جستجو: نام و نام خانوادگی، کد پرسنلی، کد ملی"
              searchClassName="ps-9 w-full sm:w-72"
              filters={[
                { key: 'status', label: 'وضعیت', options: Object.entries(creditStatusLabels).map(([k, v]) => ({ value: k, label: v })) },
              ]}
              activeFilters={{ status: selectedStatus !== 'all' ? [selectedStatus] : [] }}
              onFilterChange={(key, values) => {
                if (key === 'status') setSelectedStatus(values[0] ?? 'all')
                setPagination((p) => ({ ...p, pageIndex: 0 }))
              }}
            />
            {selectedIds.length > 0 && (
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-sm text-muted-foreground">{selectedIds.length} مورد انتخاب شده</span>
                {commonTransitions.length === 0 ? (
                  <span className="text-xs text-muted-foreground">— هیچ اقدام مشترکی برای این ترکیب وضعیت‌ها ممکن نیست</span>
                ) : (
                  commonTransitions.map((s) => (
                    <Button
                      key={s}
                      size="sm"
                      variant={s === 'REJECTED' || s === 'CANCELLED' ? 'destructive' : 'primary'}
                      disabled={bulkUpdateStatus.isPending}
                      onClick={() => {
                        bulkUpdateStatus.mutate({ ids: selectedIds, status: s })
                        setRowSelection({})
                      }}
                    >
                      {creditStatusLabels[s]} ({selectedIds.length})
                    </Button>
                  ))
                )}
              </div>
            )}
          </CardHeader>
          <CardTable>
            <ScrollArea>
              {!isLoading && items.length === 0 ? (
                <EmptyState
                  title="هیچ درخواست اعتباری یافت نشد"
                  description="اولین درخواست اعتبار را ثبت کنید"
                  illustration="1"
                  actionLabel="اعتبار جدید"
                  actionHref="/dashboard/credits/new"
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
