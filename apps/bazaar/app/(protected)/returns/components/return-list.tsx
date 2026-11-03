'use client'

import { useMemo, useState } from 'react'
import { Badge, Card, CardFooter, CardHeader, CardTable, DataGrid, DataGridPagination, DataGridTable, EmptyState, ListToolbar, ScrollArea, ScrollBar, Skeleton } from '@atlas/ui'
import { ColumnDef, PaginationState, getCoreRowModel, useReactTable } from '@tanstack/react-table'
import { DataGridColumnHeader } from '@atlas/ui'
import { toJalali } from '@atlas/persian-date'
import { useMoney } from '@/hooks/use-money'
import { useReturnList, type SalesReturnRow } from '../hooks/use-returns'

const STATUS_LABEL: Record<string, string> = {
  CONFIRMED: 'تأییدشده',
  DRAFT: 'پیش‌نویس',
  CANCELLED: 'ابطال‌شده',
}
const STATUS_VARIANT: Record<string, 'success' | 'warning' | 'destructive'> = {
  CONFIRMED: 'success',
  DRAFT: 'warning',
  CANCELLED: 'destructive',
}

export function ReturnList() {
  const { formatMoney: fmt } = useMoney()
  const [{ pageIndex, pageSize }, setPagination] = useState<PaginationState>({ pageIndex: 0, pageSize: 20 })
  const [search, setSearch] = useState('')

  // قرارداد جاروب بند ۳ — این آرایه تا امروز در سطح ماژول بود و یک سلول مبلغ دارد، پس
  // نمی‌تواند hook صدا بزند. به useMemo داخل کامپوننت منتقل شد (گزینهٔ ترجیحی بند ۳؛
  // الگوی درون‌مخزن: periods/components/period-list.tsx:۴۷ و products/components/product-list.tsx).
  const columns = useMemo<ColumnDef<SalesReturnRow>[]>(
    () => [
      {
        accessorKey: 'number',
        header: ({ column }) => <DataGridColumnHeader column={column} title="شمارهٔ برگشتی" />,
        cell: ({ row }) => <span className="font-mono font-semibold">#{row.original.number}</span>,
      },
      {
        id: 'invoice',
        header: ({ column }) => <DataGridColumnHeader column={column} title="فاکتور" />,
        cell: ({ row }) => (
          <span className="font-mono">#{row.original.invoice?.number ?? '—'}</span>
        ),
      },
      {
        id: 'customer',
        header: ({ column }) => <DataGridColumnHeader column={column} title="مشتری" />,
        cell: ({ row }) => row.original.invoice?.customerName ?? '—',
      },
      {
        accessorKey: 'totalAmount',
        header: ({ column }) => <DataGridColumnHeader column={column} title="مبلغ برگشتی" />,
        cell: ({ row }) => <span className="font-mono">{fmt(row.original.totalAmount)}</span>,
      },
      {
        accessorKey: 'status',
        header: ({ column }) => <DataGridColumnHeader column={column} title="وضعیت" />,
        cell: ({ row }) => (
          <Badge variant={STATUS_VARIANT[row.original.status] ?? 'warning'} appearance="light" size="sm">
            {STATUS_LABEL[row.original.status] ?? row.original.status}
          </Badge>
        ),
      },
      {
        accessorKey: 'confirmedAt',
        header: ({ column }) => <DataGridColumnHeader column={column} title="تاریخ" />,
        cell: ({ row }) =>
          row.original.confirmedAt
            ? toJalali(new Date(row.original.confirmedAt))
            : '—',
      },
    ],
    [fmt],
  )

  const query = useReturnList({ page: pageIndex + 1, limit: pageSize })

  const items = query.data?.data?.items ?? []
  const filteredItems = search.trim()
    ? items.filter((r) => r.number.includes(search) || (r.invoice?.customerName ?? '').includes(search) || (r.invoice?.number ?? '').includes(search))
    : items

  const total = query.data?.data?.pagination?.total ?? 0
  const pageCount = query.data?.data?.pagination?.totalPages ?? 1

  const table = useReactTable({
    data: filteredItems,
    columns,
    pageCount,
    state: { pagination: { pageIndex, pageSize } },
    onPaginationChange: setPagination,
    getCoreRowModel: getCoreRowModel(),
    manualPagination: true,
  })

  if (query.isLoading) {
    return (
      <Card>
        <div className="p-4 space-y-3">
          {Array.from({ length: 5 }).map((_, i) => <Skeleton key={i} className="h-10 w-full" />)}
        </div>
      </Card>
    )
  }

  return (
    <DataGrid table={table} recordCount={total} isLoading={query.isFetching}>
      {/* Source: vendor/metronic/metronic-tailwind-react-concepts/app/store-inventory/tables/order-list.tsx
          یک کارت واحد: CardHeader (نوار ابزار) + CardTable + CardFooter — نه نوار جدا بالای کارت */}
      <Card>
        <CardHeader className="py-3.5 flex-nowrap">
          <ListToolbar
            search={search}
            onSearch={setSearch}
            searchPlaceholder="جستجو: شماره یا نام مشتری"
            searchClassName="ps-9 w-full sm:w-72"
          />
        </CardHeader>
        {filteredItems.length === 0 ? (
          <div className="p-4">
            <EmptyState title="مرجوعی‌ای یافت نشد" description="با دکمهٔ «مرجوعی جدید» اولین مرجوعی را ثبت کنید." illustration="1" />
          </div>
        ) : (
          <>
            <CardTable>
              <ScrollArea>
                <DataGridTable />
                <ScrollBar orientation="horizontal" />
              </ScrollArea>
            </CardTable>
            <CardFooter>
              <DataGridPagination />
            </CardFooter>
          </>
        )}
      </Card>
    </DataGrid>
  )
}
