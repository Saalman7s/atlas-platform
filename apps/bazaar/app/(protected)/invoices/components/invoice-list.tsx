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
import { toJalaliDateTime } from '@atlas/persian-date'
import { formatToman } from '../../products/lib/format'
import { useConfirmInvoice, useInvoiceList } from '../hooks/use-invoices'
import { PaymentDialog } from '../../pos/components/payment-dialog'
import { paidAmount, type InvoiceListRow, type InvoiceStatus } from '../types'
import type { InvoiceRow } from '../../pos/types'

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
  // فاکتوری که دیالوگ پرداختش باز است — همان دیالوگ صفحهٔ فروش، بدون نسخهٔ دوم
  const [paymentInvoice, setPaymentInvoice] = useState<InvoiceRow | null>(null)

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
      size: 110,
      header: ({ column }) => <DataGridColumnHeader column={column} title="شماره" />,
      cell: ({ row }) => <span className="font-mono font-semibold">#{row.original.number}</span>,
    },
    {
      accessorKey: 'createdAt',
      size: 140,
      header: ({ column }) => <DataGridColumnHeader column={column} title="تاریخ" />,
      cell: ({ row }) => (
        <span className="text-xs">
          {toJalaliDateTime(row.original.confirmedAt ?? row.original.createdAt)}
        </span>
      ),
    },
    {
      id: 'items',
      size: 150,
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
      size: 110,
      header: ({ column }) => <DataGridColumnHeader column={column} title="مشتری" />,
      cell: ({ row }) => row.original.customerName ?? <span className="text-muted-foreground">—</span>,
    },
    {
      accessorKey: 'customerAmount',
      size: 130,
      header: ({ column }) => <DataGridColumnHeader column={column} title="قابل پرداخت" />,
      cell: ({ row }) => <span className="font-mono">{formatToman(row.original.customerAmount)}</span>,
    },
    {
      id: 'paid',
      size: 130,
      header: ({ column }) => <DataGridColumnHeader column={column} title="پرداخت" />,
      cell: ({ row }) => <PaymentBadge row={row.original} />,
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
      // ⚠️ جدول table-fixed است و پهنای پیش‌فرض هر ستون ۱۵۰px بود؛ سه دکمهٔ پیش‌فاکتور
      // در آن جا نمی‌شدند و چون سلول overflow: visible دارد، روی ستون‌های «وضعیت» و
      // «پرداخت» می‌افتادند. اندازه‌ها این‌جا صریح شدند تا هر ستون جای خودش را بگیرد.
      // ۳۴۰ = مجموع سه دکمه (۲۹۶px) + گپ‌ها + padding افقی خودِ سلول
      size: 340,
      header: () => null,
      cell: ({ row }) => (
        <div className="flex items-center justify-end gap-1.5 whitespace-nowrap">
          {/* پیش‌فاکتور دو راه دارد (۱۴۰۵/۰۶/۱۲، به درخواست سعید): یا همین‌جا پول
              گرفته می‌شود، یا برمی‌گردد به صفحهٔ فروش تا اقلامش اصلاح/تکمیل شود.
              دکمهٔ تک‌کاره‌ی «تأیید» قبلی هیچ‌کدام را کامل انجام نمی‌داد. */}
          {row.original.status === 'DRAFT' && (
            <>
              <Button
                variant="primary"
                size="sm"
                disabled={confirm.isPending}
                onClick={async () => {
                  // پرداخت روی فاکتور تأییدشده ثبت می‌شود، پس اول تبدیل، بعد دیالوگ
                  const res = await confirm.mutateAsync(row.original.id)
                  setPaymentInvoice(res.data)
                }}
              >
                <KeenIcon icon="dollar" className="me-1.5 size-3.5" />
                پرداخت
              </Button>
              <Link href={`/pos?resume=${row.original.id}`}>
                <Button variant="outline" size="sm">
                  <KeenIcon icon="pencil" className="me-1.5 size-3.5" />
                  اصلاح/ادامه خرید
                </Button>
              </Link>
            </>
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
    <>
    <PaymentDialog
      invoice={paymentInvoice}
      open={Boolean(paymentInvoice)}
      onClose={() => setPaymentInvoice(null)}
    />
    <DataGrid table={table} recordCount={total} isLoading={query.isFetching}>
      {/* Source: vendor/metronic/metronic-tailwind-react-concepts/app/store-inventory/tables/order-list.tsx
          تب‌های وضعیت و جست‌وجو داخل همان کارتِ جدول‌اند (CardHeader + CardToolbar)، نه
          یک کارت جدا بالای آن — کارت جدا الگوی Metronic نبود و به‌هم‌ریخته دیده می‌شد. */}
      <Card>
        <CardHeader className="py-3.5 flex-nowrap">
          <Tabs
            value={status ?? 'all'}
            onValueChange={(value) => {
              setStatus(value === 'all' ? null : (value as InvoiceStatus))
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
                        {/* TODO: Metronic روی هر تب تعداد همان وضعیت را نشان می‌دهد؛
                            API فهرست فقط تعداد فیلترِ جاری را برمی‌گرداند، پس فعلاً
                            نشان فقط روی تب فعال است — نه عدد ساختگی روی بقیه. */}
                        {isActive && (
                          <Badge size="sm" variant="primary" appearance="outline" className="rounded-full">
                            {total.toLocaleString('fa-IR')}
                          </Badge>
                        )}
                      </div>
                      {isActive && (
                        <div className="absolute bottom-0 left-0 right-0 h-px bg-primary -mb-[14px]" />
                      )}
                    </TabsTrigger>
                  )
                })}
              </div>
            </TabsList>
          </Tabs>

          {/* ⚠️ جست‌وجو دستی ساخته نمی‌شود: `ListToolbar` مشترکِ `@atlas/ui` — همان که
              اعتبار و میزبان استفاده می‌کنند — آیکون داخل فیلد و دکمهٔ پاک‌کردن را
              درست جانمایی می‌کند. نسخهٔ دست‌ساز قبلی ذره‌بین را بیرون فیلد می‌انداخت. */}
          <CardToolbar>
            <ListToolbar
              search={search}
              onSearch={(value) => {
                setSearch(value)
                setPagination((p) => ({ ...p, pageIndex: 0 }))
              }}
              searchPlaceholder="شمارهٔ فاکتور، نام یا موبایل"
            />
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
              title="فاکتوری یافت نشد"
              description={
                search.trim()
                  ? 'با این جست‌وجو چیزی پیدا نشد — شمارهٔ فاکتور را بررسی کنید.'
                  : 'هنوز فاکتوری ثبت نشده. از صفحهٔ «فروش» شروع کنید.'
              }
              illustration="1"
            />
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
    </>
  )
}
