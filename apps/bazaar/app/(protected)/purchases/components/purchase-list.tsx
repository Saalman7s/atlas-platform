// Source: apps/bazaar/app/(protected)/invoices/components/invoice-list.tsx
// (کارت واحد Metronic: CardHeader با تب و ListToolbar، CardTable، CardFooter)
'use client'

import { useState } from 'react'
import Link from 'next/link'
import {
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
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Skeleton,
  Tabs,
  TabsList,
  TabsTrigger,
} from '@atlas/ui'
import { ColumnDef, PaginationState, getCoreRowModel, useReactTable } from '@tanstack/react-table'
import { toJalali } from '@atlas/persian-date'
import { useMoney } from '@/hooks/use-money'
import { usePurchaseList, useSuppliers } from '../hooks/use-purchases'
import { paidOutAmount, type PurchaseInvoiceRow, type PurchaseInvoiceStatus } from '../types'

const STATUS_LABEL: Record<PurchaseInvoiceStatus, string> = {
  DRAFT: 'پیش‌نویس',
  CONFIRMED: 'تأییدشده',
  CANCELLED: 'ابطال‌شده',
}
const STATUS_VARIANT: Record<PurchaseInvoiceStatus, 'warning' | 'success' | 'destructive'> = {
  DRAFT: 'warning',
  CONFIRMED: 'success',
  CANCELLED: 'destructive',
}

const STATUS_TABS: Array<{ key: PurchaseInvoiceStatus | null; label: string }> = [
  { key: null, label: 'همه' },
  { key: 'DRAFT', label: 'پیش‌نویس' },
  { key: 'CONFIRMED', label: 'تأییدشده' },
]

/**
 * مانده بدهی — همان چیزی که مدیر واقعاً دنبالش است، نه فقط مبلغ فاکتور.
 * مانده مشتق است (total − Σ پرداخت‌ها)، نه یک ستون وضعیتِ ذخیره‌شده.
 */
function DebtBadge({ row }: { row: PurchaseInvoiceRow }) {
  const { formatMoney: fmt } = useMoney()
  if (row.status !== 'CONFIRMED') return <span className="text-muted-foreground">—</span>
  const remaining = row.total - paidOutAmount(row)
  if (remaining <= 0) {
    return <Badge variant="success" appearance="light" size="sm">تسویه‌شده</Badge>
  }
  return (
    <Badge variant="destructive" appearance="light" size="sm">
      {fmt(remaining)}
    </Badge>
  )
}

export function PurchaseList() {
  const { formatMoney: fmt } = useMoney()
  const [{ pageIndex, pageSize }, setPagination] = useState<PaginationState>({ pageIndex: 0, pageSize: 20 })
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState<PurchaseInvoiceStatus | null>(null)
  const [unpaidOnly, setUnpaidOnly] = useState(false)
  const [supplierId, setSupplierId] = useState<string | null>(null)

  const suppliersQuery = useSuppliers()
  const suppliers = suppliersQuery.data?.data ?? []

  const query = usePurchaseList({
    page: pageIndex + 1,
    limit: pageSize,
    q: search,
    status,
    unpaidOnly,
    supplierId,
  })

  const items = query.data?.data?.items ?? []
  const total = query.data?.data?.pagination?.total ?? 0
  const pageCount = query.data?.data?.pagination?.totalPages ?? 1

  const columns: ColumnDef<PurchaseInvoiceRow>[] = [
    {
      accessorKey: 'number',
      size: 90,
      header: ({ column }) => <DataGridColumnHeader column={column} title="شماره" />,
      cell: ({ row }) => <span className="font-mono font-semibold">#{row.original.number}</span>,
    },
    {
      accessorKey: 'invoiceDate',
      size: 110,
      header: ({ column }) => <DataGridColumnHeader column={column} title="تاریخ" />,
      cell: ({ row }) => <span className="text-xs">{toJalali(row.original.invoiceDate)}</span>,
    },
    {
      id: 'supplier',
      size: 160,
      header: ({ column }) => <DataGridColumnHeader column={column} title="تأمین‌کننده" />,
      cell: ({ row }) => (
        <div className="flex flex-col gap-0.5 min-w-0">
          <span className="truncate">{row.original.supplier?.name ?? '—'}</span>
          {row.original.supplierNumber && (
            <span className="text-xs text-muted-foreground font-mono" dir="ltr">
              {row.original.supplierNumber}
            </span>
          )}
        </div>
      ),
    },
    {
      id: 'items',
      size: 90,
      header: ({ column }) => <DataGridColumnHeader column={column} title="اقلام" />,
      cell: ({ row }) => (
        <span className="text-xs text-muted-foreground">{row.original.items.length} قلم</span>
      ),
    },
    {
      accessorKey: 'total',
      size: 130,
      header: ({ column }) => <DataGridColumnHeader column={column} title="مبلغ" />,
      cell: ({ row }) => <span className="font-mono">{fmt(row.original.total)}</span>,
    },
    {
      id: 'paid',
      size: 120,
      header: ({ column }) => <DataGridColumnHeader column={column} title="پرداخت‌شده" />,
      cell: ({ row }) => (
        <span className="font-mono text-xs">{fmt(paidOutAmount(row.original))}</span>
      ),
    },
    {
      id: 'debt',
      size: 120,
      header: ({ column }) => <DataGridColumnHeader column={column} title="مانده بدهی" />,
      cell: ({ row }) => <DebtBadge row={row.original} />,
    },
    {
      accessorKey: 'status',
      size: 100,
      header: ({ column }) => <DataGridColumnHeader column={column} title="وضعیت" />,
      cell: ({ row }) => (
        <Badge variant={STATUS_VARIANT[row.original.status]} appearance="light" size="sm">
          {STATUS_LABEL[row.original.status]}
        </Badge>
      ),
    },
    {
      id: 'actions',
      // جدول table-fixed است — بدون size صریح، دکمه روی ستون کناری می‌ریزد
      size: 80,
      header: () => null,
      cell: ({ row }) => (
        <div className="flex items-center justify-end">
          <Link href={`/purchases/${row.original.id}`}>
            <Button type="button" variant="outline" mode="icon" size="sm" aria-label="مشاهده" title="مشاهده">
              <KeenIcon icon="eye" className="size-3.5" />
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

  const rows = table.getRowModel().rows

  return (
    <DataGrid table={table} recordCount={total} isLoading={query.isFetching} tableLayout={{ cellBorder: true }}>
      <Card>
        <CardHeader className="py-3.5 flex-nowrap">
          <Tabs
            value={status ?? 'all'}
            onValueChange={(value) => {
              setStatus(value === 'all' ? null : (value as PurchaseInvoiceStatus))
              setPagination((p) => ({ ...p, pageIndex: 0 }))
            }}
            className="m-0 p-0 w-full"
          >
            <TabsList className="h-auto p-0 bg-transparent border-b-0 border-border rounded-none -ms-[3px] w-full">
              <div className="flex items-center gap-1 min-w-max">
                {STATUS_TABS.map((tab) => {
                  const value = tab.key ?? 'all'
                  const isActive = (status ?? 'all') === value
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
            <div className="flex flex-wrap items-center gap-2">
              <Select
                value={unpaidOnly ? 'unpaid' : 'all'}
                onValueChange={(v) => {
                  setUnpaidOnly(v === 'unpaid')
                  setPagination((p) => ({ ...p, pageIndex: 0 }))
                }}
              >
                <SelectTrigger className="w-32"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">همه</SelectItem>
                  <SelectItem value="unpaid">فقط مانده‌دار</SelectItem>
                </SelectContent>
              </Select>
              <Select
                value={supplierId ?? 'all'}
                onValueChange={(v) => {
                  setSupplierId(v === 'all' ? null : v)
                  setPagination((p) => ({ ...p, pageIndex: 0 }))
                }}
              >
                <SelectTrigger className="w-40"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">همهٔ تأمین‌کننده‌ها</SelectItem>
                  {suppliers.map((s) => (
                    <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <ListToolbar
                search={search}
                onSearch={(value) => {
                  setSearch(value)
                  setPagination((p) => ({ ...p, pageIndex: 0 }))
                }}
                searchPlaceholder="شمارهٔ فاکتور یا تأمین‌کننده"
              />
            </div>
          </CardToolbar>
        </CardHeader>

        {query.isLoading ? (
          <div className="p-4 space-y-3">
            {Array.from({ length: 5 }).map((_, i) => (
              <Skeleton key={i} className="h-10 w-full" />
            ))}
          </div>
        ) : items.length === 0 ? (
          <div className="p-4">
            <EmptyState
              title="فاکتور خریدی یافت نشد"
              description={
                search.trim()
                  ? 'با این جست‌وجو چیزی پیدا نشد.'
                  : 'اولین فاکتور خرید را ثبت کنید تا موجودی و بهای تمام‌شده از همان‌جا ساخته شود.'
              }
              illustration="1"
            />
          </div>
        ) : (
          <>
            {/* دسکتاپ — جدول */}
            <CardTable className="hidden lg:grid">
              <ScrollArea>
                <DataGridTable />
                <ScrollBar orientation="horizontal" />
              </ScrollArea>
            </CardTable>

            {/* موبایل — گرید کارت (PROJECT_CONTEXT: جدول در دسکتاپ، کارت در موبایل) */}
            <div className="lg:hidden grid grid-cols-1 sm:grid-cols-2 gap-4 p-4">
              {rows.map((row) => {
                const invoice = row.original
                return (
                  <Card key={invoice.id} className="p-4">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex flex-col gap-1 min-w-0">
                        <span className="font-medium text-sm text-foreground">
                          #{invoice.number} · {invoice.supplier?.name ?? '—'}
                        </span>
                        <span className="text-xs text-muted-foreground">
                          {toJalali(invoice.invoiceDate)} · {invoice.items.length} قلم
                        </span>
                      </div>
                      <Link href={`/purchases/${invoice.id}`}>
                        <Button variant="outline" mode="icon" size="icon" aria-label="مشاهده">
                          <KeenIcon icon="eye" className="size-3.5" />
                        </Button>
                      </Link>
                    </div>
                    <div className="flex flex-wrap items-center justify-between gap-2 mt-3 pt-3 border-t border-border">
                      <span className="text-sm font-mono">{fmt(invoice.total)}</span>
                      <div className="flex items-center gap-1.5">
                        <DebtBadge row={invoice} />
                        <Badge variant={STATUS_VARIANT[invoice.status]} appearance="light" size="sm">
                          {STATUS_LABEL[invoice.status]}
                        </Badge>
                      </div>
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
  )
}
