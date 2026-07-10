'use client'

import { useMemo, useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import {
  ColumnDef, getCoreRowModel, getFilteredRowModel,
  getPaginationRowModel, PaginationState, SortingState, useReactTable,
} from '@tanstack/react-table'
import { Search, X, Plus, EllipsisVertical } from 'lucide-react'
import { ListToolbar } from '@atlas/ui'
import { useExpenseList, useDeleteExpense, useChangeExpenseStatus, useBulkChangeExpenseStatus } from '@/hooks/use-expenses'
import { useDebouncedSearch } from '@/hooks/use-debounced-search'
import { Badge } from '@atlas/ui'
import { Button } from '@atlas/ui'
import { Card, CardFooter, CardHeader, CardTable } from '@atlas/ui'
import { DataGrid } from '@atlas/ui'
import { EmptyState } from '@atlas/ui'
import { DataGridColumnHeader } from '@atlas/ui'
import { DataGridPagination } from '@atlas/ui'
import { DataGridTable } from '@atlas/ui'
import { usePersistedTableState } from '@atlas/ui'
import { Checkbox } from '@atlas/ui'
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from '@atlas/ui'
import { Input } from '@atlas/ui'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@atlas/ui'
import { ScrollArea, ScrollBar } from '@atlas/ui'
import { Skeleton } from '@atlas/ui'
import { ExpenseStatusBadge, ExpenseCategoryBadge } from './expense-status-badge'
import { expenseCategoryLabels, expenseStatusLabels, EXPENSE_STATUS_TRANSITIONS } from '@/lib/constants/expense'
import { formatNumber } from '@/lib/utils/format'
import { toJalali } from '@atlas/persian-date'

interface ExpenseRow {
  id: string
  title: string
  amount: string
  category: string
  status: string
  expenseDate: string
  receiptNumber: string | null
  promotion: { id: string; title: string; code: string } | null
  supplier: { id: string; name: string } | null
}

function DeleteDialog({ expense, onClose }: { expense: ExpenseRow; onClose: () => void }) {
  const del = useDeleteExpense()
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
      <div className="bg-card rounded-xl border border-border p-6 shadow-xl max-w-sm w-full mx-4">
        <h3 className="font-semibold mb-2">حذف هزینه</h3>
        <p className="text-sm text-muted-foreground mb-5">«{expense.title}» حذف شود؟</p>
        <div className="flex gap-3 justify-end">
          <Button variant="outline" size="sm" onClick={onClose} disabled={del.isPending}>انصراف</Button>
          <Button variant="destructive" size="sm" onClick={async () => { await del.mutateAsync(expense.id); onClose() }} disabled={del.isPending}>
            {del.isPending ? 'در حال حذف...' : 'حذف'}
          </Button>
        </div>
      </div>
    </div>
  )
}

export function ExpensesTable() {
  const router = useRouter()
  const changeStatus = useChangeExpenseStatus()
  const bulkChangeStatus = useBulkChangeExpenseStatus()
  const [deleteTarget, setDeleteTarget] = useState<ExpenseRow | null>(null)
  const [pagination, setPagination] = useState<PaginationState>({ pageIndex: 0, pageSize: 10 })
  const [sorting, setSorting] = usePersistedTableState<SortingState>('etebar:expenses-table:sorting', [{ id: 'createdAt', desc: true }])
  const { search, debouncedSearch, setSearch } = useDebouncedSearch()
  const [selectedCategory, setSelectedCategory] = usePersistedTableState<string>('etebar:expenses-table:category', 'all')
  const [selectedStatus, setSelectedStatus] = usePersistedTableState<string>('etebar:expenses-table:status', 'all')
  const [rowSelection, setRowSelection] = useState<Record<string, boolean>>({})

  useEffect(() => {
    setPagination((p) => ({ ...p, pageIndex: 0 }))
  }, [debouncedSearch])

  const { data, isLoading } = useExpenseList({
    page: pagination.pageIndex + 1,
    limit: pagination.pageSize,
    search: debouncedSearch,
    category: selectedCategory !== 'all' ? selectedCategory : '',
    status: selectedStatus !== 'all' ? selectedStatus : '',
    sortBy: sorting[0]?.id ?? 'createdAt',
    sortOrder: sorting[0]?.desc ? 'desc' : 'asc',
  })

  const items: ExpenseRow[] = data?.data?.items ?? []

  const columns = useMemo<ColumnDef<ExpenseRow>[]>(() => [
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
      accessorKey: 'title',
      id: 'title',
      header: ({ column }) => <DataGridColumnHeader title="عنوان" visibility column={column} />,
      cell: ({ row }) => (
        <div>
          <Link href={`/dashboard/expenses/${row.original.id}`} className="font-medium text-sm hover:text-primary transition-colors">
            {row.original.title}
          </Link>
          {row.original.receiptNumber && (
            <div className="text-xs text-muted-foreground font-mono">رسید: {row.original.receiptNumber}</div>
          )}
        </div>
      ),
      meta: { skeleton: <Skeleton className="h-8 w-36" />, headerTitle: 'عنوان' },
      size: 220,
      enableSorting: true,
    },
    {
      accessorKey: 'amount',
      id: 'amount',
      header: ({ column }) => <DataGridColumnHeader title="مبلغ (ریال)" visibility column={column} />,
      cell: ({ row }) => <span className="font-mono text-sm font-semibold">{formatNumber(Number(row.original.amount))}</span>,
      meta: { skeleton: <Skeleton className="h-4 w-28" />, headerTitle: 'مبلغ' },
      size: 150,
      enableSorting: true,
    },
    {
      accessorKey: 'category',
      id: 'category',
      header: ({ column }) => <DataGridColumnHeader title="دسته‌بندی" visibility column={column} />,
      cell: ({ row }) => <ExpenseCategoryBadge category={row.original.category} />,
      meta: { skeleton: <Skeleton className="h-6 w-20" />, headerTitle: 'دسته‌بندی' },
      size: 130,
      enableSorting: false,
    },
    {
      accessorKey: 'expenseDate',
      id: 'expenseDate',
      header: ({ column }) => <DataGridColumnHeader title="تاریخ هزینه" visibility column={column} />,
      cell: ({ row }) => <span className="text-sm text-muted-foreground">{toJalali(row.original.expenseDate)}</span>,
      meta: { skeleton: <Skeleton className="h-4 w-24" />, headerTitle: 'تاریخ هزینه' },
      size: 120,
      enableSorting: true,
    },
    {
      accessorKey: 'promotion',
      id: 'promotion',
      header: ({ column }) => <DataGridColumnHeader title="تبلیغ مرتبط" visibility column={column} />,
      cell: ({ row }) => row.original.promotion ? (
        <Link href={`/dashboard/promotions/${row.original.promotion.id}`} className="text-primary text-xs hover:underline font-mono">
          {row.original.promotion.code}
        </Link>
      ) : <span className="text-muted-foreground text-xs">—</span>,
      meta: { skeleton: <Skeleton className="h-4 w-24" />, headerTitle: 'تبلیغ مرتبط' },
      size: 130,
      enableSorting: false,
    },
    {
      accessorKey: 'status',
      id: 'status',
      header: ({ column }) => <DataGridColumnHeader title="وضعیت" visibility column={column} />,
      cell: ({ row }) => <ExpenseStatusBadge status={row.original.status} />,
      meta: { skeleton: <Skeleton className="h-6 w-24" />, headerTitle: 'وضعیت' },
      size: 130,
      enableSorting: false,
    },
    {
      id: 'actions',
      header: '',
      cell: ({ row }) => {
        const exp = row.original
        const transitions = EXPENSE_STATUS_TRANSITIONS[exp.status] ?? []
        const statusLabels: Record<string, string> = {
          APPROVED: 'تأیید', REJECTED: 'رد', PAID: 'پرداخت‌شده', PENDING: 'بازگشت به انتظار',
        }
        return (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" mode="icon" size="sm"><EllipsisVertical className="size-4" /></Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem onClick={() => router.push(`/dashboard/expenses/${exp.id}`)}>مشاهده</DropdownMenuItem>
              {exp.status === 'PENDING' && (
                <DropdownMenuItem onClick={() => router.push(`/dashboard/expenses/${exp.id}/edit`)}>ویرایش</DropdownMenuItem>
              )}
              {transitions.length > 0 && <DropdownMenuSeparator />}
              {transitions.map((s) => (
                <DropdownMenuItem key={s} onClick={() => changeStatus.mutate({ id: exp.id, status: s })}>
                  {statusLabels[s] ?? s}
                </DropdownMenuItem>
              ))}
              {exp.status === 'PENDING' && (
                <>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem className="text-destructive" onClick={() => setDeleteTarget(exp)}>حذف</DropdownMenuItem>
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
  const commonTransitions = selectedRows.length > 0
    ? selectedRows.reduce<string[]>((acc, row, idx) => {
        const rowTransitions = EXPENSE_STATUS_TRANSITIONS[row.status] ?? []
        return idx === 0 ? rowTransitions : acc.filter((s) => rowTransitions.includes(s))
      }, [])
    : []
  const bulkStatusLabels: Record<string, string> = {
    APPROVED: 'تأیید', REJECTED: 'رد', PAID: 'پرداخت‌شده', PENDING: 'بازگشت به انتظار',
  }

  return (
    <>
      {deleteTarget && <DeleteDialog expense={deleteTarget} onClose={() => setDeleteTarget(null)} />}
      {!isLoading && items.length === 0 ? (
        <EmptyState
          title="هنوز هزینه‌ای ثبت نشده"
          description="اولین هزینه سازمان را ثبت کنید"
          illustration="2"
          actionLabel="ثبت هزینه جدید"
          actionHref="/dashboard/expenses/new"
        />
      ) : (
        <DataGrid table={table} recordCount={data?.data?.pagination?.total ?? 0} isLoading={isLoading}
          tableLayout={{ columnsResizable: true, columnsPinnable: true, columnsMovable: true, columnsVisibility: true }}
          tableClassNames={{ edgeCell: 'px-5' }}>
          <Card>
            <CardHeader className="flex-col sm:flex-row items-stretch sm:items-center py-5 gap-2.5">
              <ListToolbar
                search={search}
                onSearch={setSearch}
                searchPlaceholder="جستجو در عنوان یا رسید..."
                searchClassName="ps-9 w-full sm:w-64"
                filters={[
                  { key: 'category', label: 'دسته‌بندی', options: Object.entries(expenseCategoryLabels).map(([k, v]) => ({ value: k, label: v })) },
                  { key: 'status', label: 'وضعیت', options: Object.entries(expenseStatusLabels).map(([k, v]) => ({ value: k, label: v })) },
                ]}
                activeFilters={{
                  category: selectedCategory !== 'all' ? [selectedCategory] : [],
                  status: selectedStatus !== 'all' ? [selectedStatus] : [],
                }}
                onFilterChange={(key, values) => {
                  if (key === 'category') setSelectedCategory(values[0] ?? 'all')
                  if (key === 'status') setSelectedStatus(values[0] ?? 'all')
                  setPagination({ ...pagination, pageIndex: 0 })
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
                        variant={s === 'REJECTED' ? 'destructive' : 'primary'}
                        disabled={bulkChangeStatus.isPending}
                        onClick={() => {
                          bulkChangeStatus.mutate({ ids: selectedIds, status: s })
                          setRowSelection({})
                        }}
                      >
                        {bulkStatusLabels[s] ?? s} ({selectedIds.length})
                      </Button>
                    ))
                  )}
                </div>
              )}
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
      )}
    </>
  )
}
