// فهرست فاکتورها — فاز ۱۵.
//
// چرا اضافه شد: تا ۱۴۰۵/۰۶/۰۹ اپ هیچ صفحه‌ای برای دیدن فاکتورهای ثبت‌شده نداشت. فیش
// فقط بلافاصله پس از پرداخت و از دیالوگ پرداخت قابل چاپ بود؛ اگر آن پنجره بسته می‌شد،
// چاپ دوباره فقط با داشتن UUID فاکتور در URL ممکن بود. برای یک صندوق واقعی (مشتری
// برمی‌گردد، فیش گم می‌شود، پیش‌فاکتور باید بعداً تأیید شود) این یعنی بن‌بست.
'use client'

import { useState } from 'react'
import Link from 'next/link'
import {
  Badge,
  Button,
  Card,
  CardFooter,
  CardTable,
  DataGrid,
  DataGridColumnHeader,
  DataGridPagination,
  DataGridTable,
  EmptyState,
  KeenIcon,
  ScrollArea,
  ScrollBar,
  Skeleton,
} from '@atlas/ui'
import { ColumnDef, PaginationState, getCoreRowModel, useReactTable } from '@tanstack/react-table'
import { toJalaliDateTime } from '@atlas/persian-date'
import { formatToman } from '../../products/lib/format'
import { useConfirmInvoice, useInvoiceList } from '../hooks/use-invoices'
import { paidAmount, type InvoiceListRow, type InvoiceStatus } from '../types'

const STATUS_LABEL: Record<InvoiceStatus, string> = {
  CONFIRMED: 'فاکتور',
  DRAFT: 'پیش‌فاکتور',
  CANCELLED: 'ابطال‌شده',
}
const STATUS_VARIANT: Record<InvoiceStatus, 'success' | 'warning' | 'destructive'> = {
  CONFIRMED: 'success',
  DRAFT: 'warning',
  CANCELLED: 'destructive',
}

const STATUS_TABS: Array<{ key: InvoiceStatus | null; label: string }> = [
  { key: null, label: 'همه' },
  { key: 'CONFIRMED', label: 'فاکتورها' },
  { key: 'DRAFT', label: 'پیش‌فاکتورها' },
  { key: 'CANCELLED', label: 'ابطال‌شده' },
]

function PaymentBadge({ row }: { row: InvoiceListRow }) {
  if (row.status !== 'CONFIRMED') return <span className="text-muted-foreground">—</span>
  const paid = paidAmount(row)
  if (paid === 0) {
    return <Badge variant="destructive" appearance="light" size="sm">بدون پرداخت</Badge>
  }
  if (paid < row.customerAmount) {
    return (
      <Badge variant="warning" appearance="light" size="sm">
        ناقص — {formatToman(row.customerAmount - paid)} مانده
      </Badge>
    )
  }
  return <Badge variant="success" appearance="light" size="sm">پرداخت‌شده</Badge>
}

export function InvoiceList() {
  const [{ pageIndex, pageSize }, setPagination] = useState<PaginationState>({ pageIndex: 0, pageSize: 20 })
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState<InvoiceStatus | null>(null)

  const confirm = useConfirmInvoice()

  const query = useInvoiceList({
    page: pageIndex + 1,
    limit: pageSize,
    status,
    q: search,
    from: null,
    to: null,
  })

  const items = query.data?.data?.items ?? []
  const total = query.data?.data?.pagination?.total ?? 0
  const pageCount = query.data?.data?.pagination?.totalPages ?? 1

  const columns: ColumnDef<InvoiceListRow>[] = [
    {
      accessorKey: 'number',
      header: ({ column }) => <DataGridColumnHeader column={column} title="شماره" />,
      cell: ({ row }) => <span className="font-mono font-semibold">#{row.original.number}</span>,
    },
    {
      accessorKey: 'createdAt',
      header: ({ column }) => <DataGridColumnHeader column={column} title="تاریخ" />,
      cell: ({ row }) => (
        <span className="text-xs">
          {toJalaliDateTime(row.original.confirmedAt ?? row.original.createdAt)}
        </span>
      ),
    },
    {
      id: 'items',
      header: ({ column }) => <DataGridColumnHeader column={column} title="اقلام" />,
      cell: ({ row }) => (
        <span className="text-xs text-muted-foreground">
          {row.original.items.length} قلم
          {row.original.items[0] ? ` · ${row.original.items[0].productName}` : ''}
          {row.original.items.length > 1 ? ' …' : ''}
        </span>
      ),
    },
    {
      id: 'customer',
      header: ({ column }) => <DataGridColumnHeader column={column} title="مشتری" />,
      cell: ({ row }) => row.original.customerName ?? <span className="text-muted-foreground">—</span>,
    },
    {
      accessorKey: 'customerAmount',
      header: ({ column }) => <DataGridColumnHeader column={column} title="قابل پرداخت" />,
      cell: ({ row }) => <span className="font-mono">{formatToman(row.original.customerAmount)}</span>,
    },
    {
      id: 'paid',
      header: ({ column }) => <DataGridColumnHeader column={column} title="پرداخت" />,
      cell: ({ row }) => <PaymentBadge row={row.original} />,
    },
    {
      accessorKey: 'status',
      header: ({ column }) => <DataGridColumnHeader column={column} title="وضعیت" />,
      cell: ({ row }) => (
        <Badge variant={STATUS_VARIANT[row.original.status]} appearance="light" size="sm">
          {STATUS_LABEL[row.original.status]}
        </Badge>
      ),
    },
    {
      id: 'actions',
      header: () => null,
      cell: ({ row }) => (
        <div className="flex items-center justify-end gap-1.5">
          {row.original.status === 'DRAFT' && (
            <Button
              variant="primary"
              size="sm"
              disabled={confirm.isPending}
              onClick={() => confirm.mutate(row.original.id)}
            >
              تأیید
            </Button>
          )}
          <Link href={`/invoices/${row.original.id}/receipt`} target="_blank">
            <Button variant="outline" size="sm">
              <KeenIcon icon="printer" className="me-1.5 size-3.5" />
              فیش
            </Button>
          </Link>
        </div>
      ),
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

  return (
    <DataGrid table={table} recordCount={total} isLoading={query.isFetching}>
      <div className="space-y-4">
        <Card className="p-3 flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-1 rounded-md border border-border p-1">
            {STATUS_TABS.map((tab) => (
              <button
                key={tab.label}
                type="button"
                onClick={() => {
                  setStatus(tab.key)
                  setPagination((p) => ({ ...p, pageIndex: 0 }))
                }}
                className={`rounded px-3 py-1.5 text-sm transition-colors ${
                  status === tab.key
                    ? 'bg-primary text-primary-foreground'
                    : 'text-muted-foreground hover:bg-accent'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
          <div className="relative min-w-56 flex-1">
            <KeenIcon
              icon="magnifier"
              className="pointer-events-none absolute top-1/2 -translate-y-1/2 start-3 size-4 text-muted-foreground"
            />
            <input
              className="border-input bg-background h-9 w-full rounded-md border ps-9 pe-3 text-sm"
              placeholder="جست‌وجو: شمارهٔ فاکتور، نام یا موبایل مشتری"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value)
                setPagination((p) => ({ ...p, pageIndex: 0 }))
              }}
            />
          </div>
        </Card>

        {query.isLoading ? (
          <Card>
            <div className="p-4 space-y-3">
              {Array.from({ length: 5 }).map((_, i) => (
                <Skeleton key={i} className="h-10 w-full" />
              ))}
            </div>
          </Card>
        ) : items.length === 0 ? (
          <EmptyState
            title="فاکتوری یافت نشد"
            description={
              search.trim()
                ? 'با این جست‌وجو چیزی پیدا نشد — شمارهٔ فاکتور را بررسی کنید.'
                : 'هنوز فاکتوری ثبت نشده. از صفحهٔ «فروش» شروع کنید.'
            }
            illustration="1"
          />
        ) : (
          <Card>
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
        )}
      </div>
    </DataGrid>
  )
}
