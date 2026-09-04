// Source: apps/bazaar/app/(protected)/purchases/components/purchase-list.tsx (کارت واحد Metronic)
'use client'

import { useState } from 'react'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  Badge,
  Button,
  Card,
  CardFooter,
  CardHeader,
  CardTable,
  CardToolbar,
  DataGrid,
  DataGridColumnHeader,
  DataGridPagination,
  DataGridTable,
  EmptyState,
  KeenIcon,
  ListToolbar,
  ScrollArea,
  ScrollBar,
  Skeleton,
  Tabs,
  TabsList,
  TabsTrigger,
} from '@atlas/ui'
import { ColumnDef, PaginationState, getCoreRowModel, useReactTable } from '@tanstack/react-table'
import { toJalali } from '@atlas/persian-date'
import { formatToman } from '../../products/lib/format'
import { PaymentOutDialog } from '../../purchases/components/payment-out-dialog'
import { useDeleteExpense, useExpenseList } from '../hooks/use-expenses'
import { EXPENSE_KIND_LABEL, expensePaidAmount, type ExpenseDocRow, type ExpenseKind } from '../types'

const KIND_TABS: Array<{ key: ExpenseKind | null; label: string }> = [
  { key: null, label: 'همه' },
  { key: 'PRODUCT_COST', label: 'هزینهٔ محصول' },
  { key: 'PERIOD_COST', label: 'هزینهٔ دوره' },
]

export function ExpenseList() {
  const [{ pageIndex, pageSize }, setPagination] = useState<PaginationState>({ pageIndex: 0, pageSize: 20 })
  const [search, setSearch] = useState('')
  const [kind, setKind] = useState<ExpenseKind | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<ExpenseDocRow | null>(null)
  const [payTarget, setPayTarget] = useState<ExpenseDocRow | null>(null)

  const deleteExpense = useDeleteExpense()
  const query = useExpenseList({ page: pageIndex + 1, limit: pageSize, q: search, kind })

  const items = query.data?.data?.items ?? []
  const total = query.data?.data?.pagination?.total ?? 0
  const pageCount = query.data?.data?.pagination?.totalPages ?? 1

  const columns: ColumnDef<ExpenseDocRow>[] = [
    {
      accessorKey: 'title',
      size: 200,
      header: ({ column }) => <DataGridColumnHeader column={column} title="عنوان" />,
      cell: ({ row }) => (
        <div className="flex flex-col gap-0.5 min-w-0">
          <span className="truncate">{row.original.title}</span>
          <span className="text-xs text-muted-foreground truncate">
            {row.original.expenseCategory?.name}
          </span>
        </div>
      ),
    },
    {
      id: 'kind',
      size: 120,
      header: ({ column }) => <DataGridColumnHeader column={column} title="نوع" />,
      cell: ({ row }) => {
        const k = row.original.expenseCategory?.kind
        if (!k) return <span className="text-muted-foreground">—</span>
        return (
          <Badge variant={k === 'PRODUCT_COST' ? 'primary' : 'secondary'} appearance="light" size="sm">
            {EXPENSE_KIND_LABEL[k]}
          </Badge>
        )
      },
    },
    {
      accessorKey: 'occurredAt',
      size: 110,
      header: ({ column }) => <DataGridColumnHeader column={column} title="تاریخ" />,
      cell: ({ row }) => <span className="text-xs">{toJalali(row.original.occurredAt)}</span>,
    },
    {
      accessorKey: 'amount',
      size: 130,
      header: ({ column }) => <DataGridColumnHeader column={column} title="مبلغ" />,
      cell: ({ row }) => <span className="font-mono">{formatToman(row.original.amount)}</span>,
    },
    {
      id: 'allocations',
      size: 120,
      header: ({ column }) => <DataGridColumnHeader column={column} title="سرشکن" />,
      cell: ({ row }) => {
        const count = row.original._count?.allocations ?? 0
        if (count === 0) return <span className="text-muted-foreground text-xs">—</span>
        return (
          <span className="text-xs text-muted-foreground">
            روی {count.toLocaleString('fa-IR')} قلم
          </span>
        )
      },
    },
    {
      id: 'paid',
      size: 130,
      header: ({ column }) => <DataGridColumnHeader column={column} title="پرداخت" />,
      cell: ({ row }) => {
        const paid = expensePaidAmount(row.original)
        const remaining = row.original.amount - paid
        if (remaining <= 0) {
          return <Badge variant="success" appearance="light" size="sm">پرداخت‌شده</Badge>
        }
        return (
          <Badge variant="warning" appearance="light" size="sm">
            مانده {formatToman(remaining)}
          </Badge>
        )
      },
    },
    {
      id: 'actions',
      size: 110,
      header: () => null,
      cell: ({ row }) => {
        const remaining = row.original.amount - expensePaidAmount(row.original)
        return (
          <div className="flex items-center justify-end gap-1.5">
            {remaining > 0 && (
              <Button
                type="button"
                variant="primary"
                mode="icon"
                size="sm"
                aria-label="ثبت پرداخت"
                title="ثبت پرداخت"
                onClick={() => setPayTarget(row.original)}
              >
                <KeenIcon icon="dollar" className="size-3.5" />
              </Button>
            )}
            <Button
              type="button"
              variant="outline"
              mode="icon"
              size="sm"
              aria-label="حذف"
              title="حذف"
              onClick={() => setDeleteTarget(row.original)}
            >
              <KeenIcon icon="trash" className="size-3.5" />
            </Button>
          </div>
        )
      },
    },
  ]

  const table = useReactTable({
    data: items,
    columns,
    pageCount,
    state: { pagination: { pageIndex, pageSize } },
    onPaginationChange: setPagination,
    getCoreRowModel: getCoreRowModel(),
    manualPagination: true,
  })

  const rows = table.getRowModel().rows

  return (
    <>
      <PaymentOutDialog
        open={Boolean(payTarget)}
        onOpenChange={(o) => !o && setPayTarget(null)}
        expenseDocId={payTarget?.id}
        remaining={payTarget ? payTarget.amount - expensePaidAmount(payTarget) : 0}
        title={`پرداخت بابت «${payTarget?.title ?? ''}»`}
      />

      <AlertDialog open={Boolean(deleteTarget)} onOpenChange={(o) => !o && setDeleteTarget(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>حذف هزینه</AlertDialogTitle>
            <AlertDialogDescription>
              «{deleteTarget?.title}» حذف می‌شود.
              {(deleteTarget?._count?.allocations ?? 0) > 0
                ? ' سرشکن آن هم برداشته و بهای تمام‌شدهٔ اقلام هدف بلافاصله بازمحاسبه می‌شود.'
                : ''}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>انصراف</AlertDialogCancel>
            <AlertDialogAction
              onClick={async () => {
                if (deleteTarget) await deleteExpense.mutateAsync(deleteTarget.id)
                setDeleteTarget(null)
              }}
            >
              حذف هزینه
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <DataGrid table={table} recordCount={total} isLoading={query.isFetching} tableLayout={{ cellBorder: true }}>
        <Card>
          <CardHeader className="py-3.5 flex-nowrap">
            <Tabs
              value={kind ?? 'all'}
              onValueChange={(value) => {
                setKind(value === 'all' ? null : (value as ExpenseKind))
                setPagination((p) => ({ ...p, pageIndex: 0 }))
              }}
              className="m-0 p-0 w-full"
            >
              <TabsList className="h-auto p-0 bg-transparent border-b-0 border-border rounded-none -ms-[3px] w-full">
                <div className="flex items-center gap-1 min-w-max">
                  {KIND_TABS.map((tab) => {
                    const value = tab.key ?? 'all'
                    const isActive = (kind ?? 'all') === value
                    return (
                      <TabsTrigger
                        key={value}
                        value={value}
                        className={`relative text-foreground px-2 hover:text-primary data-[state=active]:text-primary data-[state=active]:shadow-none ${
                          isActive ? 'font-medium' : 'font-normal'
                        }`}
                      >
                        <div className="flex items-center gap-2">
                          {tab.label}
                          {isActive && (
                            <Badge size="sm" variant="primary" appearance="outline" className="rounded-full">
                              {total.toLocaleString('fa-IR')}
                            </Badge>
                          )}
                        </div>
                        {isActive && <div className="absolute bottom-0 left-0 right-0 h-px bg-primary -mb-[14px]" />}
                      </TabsTrigger>
                    )
                  })}
                </div>
              </TabsList>
            </Tabs>

            <CardToolbar>
              <ListToolbar
                search={search}
                onSearch={(value) => {
                  setSearch(value)
                  setPagination((p) => ({ ...p, pageIndex: 0 }))
                }}
                searchPlaceholder="عنوان هزینه"
              />
            </CardToolbar>
          </CardHeader>

          {query.isLoading ? (
            <div className="p-4 space-y-3">
              {Array.from({ length: 5 }).map((_, i) => <Skeleton key={i} className="h-10 w-full" />)}
            </div>
          ) : items.length === 0 ? (
            <div className="p-4">
              <EmptyState
                title="هزینه‌ای ثبت نشده"
                description="هزینهٔ حمل و بسته‌بندی را روی فاکتور خرید سرشکن کنید تا بهای تمام‌شده واقعی شود."
                illustration="1"
              />
            </div>
          ) : (
            <>
              <CardTable className="hidden lg:grid">
                <ScrollArea>
                  <DataGridTable />
                  <ScrollBar orientation="horizontal" />
                </ScrollArea>
              </CardTable>

              {/* موبایل — گرید کارت */}
              <div className="lg:hidden grid grid-cols-1 sm:grid-cols-2 gap-4 p-4">
                {rows.map((row) => {
                  const expense = row.original
                  const remaining = expense.amount - expensePaidAmount(expense)
                  return (
                    <Card key={expense.id} className="p-4">
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex flex-col gap-1 min-w-0">
                          <span className="font-medium text-sm text-foreground truncate">
                            {expense.title}
                          </span>
                          <span className="text-xs text-muted-foreground">
                            {expense.expenseCategory?.name} · {toJalali(expense.occurredAt)}
                          </span>
                        </div>
                        <Button
                          variant="outline"
                          mode="icon"
                          size="icon"
                          aria-label="حذف"
                          onClick={() => setDeleteTarget(expense)}
                        >
                          <KeenIcon icon="trash" className="size-3.5" />
                        </Button>
                      </div>
                      <div className="flex flex-wrap items-center justify-between gap-2 mt-3 pt-3 border-t border-border">
                        <span className="text-sm font-mono">{formatToman(expense.amount)}</span>
                        {remaining > 0 ? (
                          <Badge variant="warning" appearance="light" size="sm">
                            مانده {formatToman(remaining)}
                          </Badge>
                        ) : (
                          <Badge variant="success" appearance="light" size="sm">پرداخت‌شده</Badge>
                        )}
                      </div>
                    </Card>
                  )
                })}
              </div>

              <CardFooter>
                <DataGridPagination />
              </CardFooter>
            </>
          )}
        </Card>
      </DataGrid>
    </>
  )
}
