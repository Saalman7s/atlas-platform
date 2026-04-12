'use client'

import { useMemo, useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import {
  ColumnDef, getCoreRowModel, getFilteredRowModel,
  getPaginationRowModel, PaginationState, SortingState, useReactTable,
} from '@tanstack/react-table'
import { Search, X, Plus, EllipsisVertical } from 'lucide-react'
import { useExpenseList, useDeleteExpense, useChangeExpenseStatus } from '@/hooks/use-expenses'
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
  const [deleteTarget, setDeleteTarget] = useState<ExpenseRow | null>(null)
  const [pagination, setPagination] = useState<PaginationState>({ pageIndex: 0, pageSize: 10 })
  const [sorting, setSorting] = useState<SortingState>([{ id: 'createdAt', desc: true }])
  const [search, setSearch] = useState('')
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedCategory, setSelectedCategory] = useState('all')
  const [selectedStatus, setSelectedStatus] = useState('all')

  const { data, isLoading } = useExpenseList({
    page: pagination.pageIndex + 1,
    limit: pagination.pageSize,
    search: searchQuery,
    category: selectedCategory !== 'all' ? selectedCategory : '',
    status: selectedStatus !== 'all' ? selectedStatus : '',
    sortBy: sorting[0]?.id ?? 'createdAt',
    sortOrder: sorting[0]?.desc ? 'desc' : 'asc',
  })

  const items: ExpenseRow[] = data?.data?.items ?? []

  if (!isLoading && items.length === 0) return (
    <EmptyState
      title="هنوز هزینه‌ای ثبت نشده"
      description="اولین هزینه سازمان را ثبت کنید"
      illustration="2"
      actionLabel="ثبت هزینه جدید"
      actionHref="/dashboard/expenses/new"
    />
  )

  const columns = useMemo<ColumnDef<ExpenseRow>[]>(() => [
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
      meta: { skeleton: <Skeleton className="h-8 w-36" /> },
      size: 220,
      enableSorting: true,
    },
    {
      accessorKey: 'amount',
      id: 'amount',
      header: ({ column }) => <DataGridColumnHeader title="مبلغ (ریال)" visibility column={column} />,
      cell: ({ row }) => <span className="font-mono text-sm font-semibold">{formatNumber(Number(row.original.amount))}</span>,
      meta: { skeleton: <Skeleton className="h-4 w-28" /> },
      size: 150,
      enableSorting: true,
    },
    {
      accessorKey: 'category',
      id: 'category',
      header: ({ column }) => <DataGridColumnHeader title="دسته‌بندی" visibility column={column} />,
      cell: ({ row }) => <ExpenseCategoryBadge category={row.original.category} />,
      meta: { skeleton: <Skeleton className="h-6 w-20" /> },
      size: 130,
      enableSorting: false,
    },
    {
      accessorKey: 'expenseDate',
      id: 'expenseDate',
      header: ({ column }) => <DataGridColumnHeader title="تاریخ هزینه" visibility column={column} />,
      cell: ({ row }) => <span className="text-sm text-muted-foreground">{toJalali(row.original.expenseDate)}</span>,
      meta: { skeleton: <Skeleton className="h-4 w-24" /> },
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
      meta: { skeleton: <Skeleton className="h-4 w-24" /> },
      size: 130,
      enableSorting: false,
    },
    {
      accessorKey: 'status',
      id: 'status',
      header: ({ column }) => <DataGridColumnHeader title="وضعیت" visibility column={column} />,
      cell: ({ row }) => <ExpenseStatusBadge status={row.original.status} />,
      meta: { skeleton: <Skeleton className="h-6 w-24" /> },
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
            <Input placeholder="جستجو در عنوان یا رسید..." value={inputVal} onChange={(e) => setInputVal(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && doSearch()} className="ps-9 w-full sm:w-56" />
            {searchQuery && <Button mode="icon" variant="dim" className="absolute end-1.5 top-1/2 -translate-y-1/2 h-6 w-6" onClick={() => { setSearchQuery(''); setInputVal('') }}><X className="size-3" /></Button>}
          </div>
          <Select value={selectedCategory} onValueChange={(v) => { setSelectedCategory(v); setPagination({ ...pagination, pageIndex: 0 }) }}>
            <SelectTrigger className="w-full sm:w-40"><SelectValue placeholder="همه دسته‌بندی‌ها" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">همه دسته‌بندی‌ها</SelectItem>
              {Object.entries(expenseCategoryLabels).map(([k, v]) => <SelectItem key={k} value={k}>{v}</SelectItem>)}
            </SelectContent>
          </Select>
          <Select value={selectedStatus} onValueChange={(v) => { setSelectedStatus(v); setPagination({ ...pagination, pageIndex: 0 }) }}>
            <SelectTrigger className="w-full sm:w-36"><SelectValue placeholder="همه وضعیت‌ها" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">همه وضعیت‌ها</SelectItem>
              {Object.entries(expenseStatusLabels).map(([k, v]) => <SelectItem key={k} value={k}>{v}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>
        <div className="flex items-center justify-end">
          <Link href="/dashboard/expenses/new">
            <Button><Plus className="size-4 me-1" />هزینه جدید</Button>
          </Link>
        </div>
      </CardHeader>
    )
  }

  return (
    <>
      {deleteTarget && <DeleteDialog expense={deleteTarget} onClose={() => setDeleteTarget(null)} />}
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
