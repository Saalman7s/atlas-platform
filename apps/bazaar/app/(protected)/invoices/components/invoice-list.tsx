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
import { toJalaliDateTime } from '@atlas/persian-date'
import { useMoney } from '@/hooks/use-money'
import { useCancelDraftInvoice, useConfirmInvoice, useInvoiceList } from '../hooks/use-invoices'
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
  const { formatMoney: fmt } = useMoney()
  if (row.status !== 'CONFIRMED') return <span className="text-muted-foreground">—</span>
  const paid = paidAmount(row)
  if (paid === 0) {
    return <Badge variant="destructive" appearance="light" size="sm">بدون پرداخت</Badge>
  }
  if (paid < row.customerAmount) {
    return (
      <Badge variant="warning" appearance="light" size="sm">
        ناقص — {fmt(row.customerAmount - paid)} مانده
      </Badge>
    )
  }
  return <Badge variant="success" appearance="light" size="sm">پرداخت‌شده</Badge>
}

export function InvoiceList() {
  // `columns` از قبل داخل خودِ کامپوننت ساخته می‌شود (نه در module scope)، پس hook
  // بی‌هیچ factory یا useMemo تازه‌ای به سلول‌ها می‌رسد — بند ۳ قرارداد جاروب
  const { formatMoney: fmt } = useMoney()
  const [{ pageIndex, pageSize }, setPagination] = useState<PaginationState>({ pageIndex: 0, pageSize: 20 })
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState<InvoiceStatus | null>(null)

  const confirm = useConfirmInvoice()
  const cancelDraft = useCancelDraftInvoice()
  // فاکتوری که دیالوگ پرداختش باز است — همان دیالوگ صفحهٔ فروش، بدون نسخهٔ دوم
  const [paymentInvoice, setPaymentInvoice] = useState<InvoiceRow | null>(null)
  // پیش‌فاکتوری که دیالوگ تأیید لغوش باز است
  const [cancelTarget, setCancelTarget] = useState<InvoiceListRow | null>(null)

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
      cell: ({ row }) => {
        const freebieCount = row.original.items.filter((i) => i.isFreebie).length
        return (
          <span className="text-xs text-muted-foreground flex items-center gap-1.5 flex-wrap">
            <span>
              {row.original.items.length} قلم
              {row.original.items[0] ? ` · ${row.original.items[0].productName}` : ''}
              {row.original.items.length > 1 ? ' …' : ''}
            </span>
            {/* فاز ۱۹: شمارهٔ اقلام اشانتیون — فقط وقتی وجود دارد */}
            {freebieCount > 0 && (
              <Badge size="sm" variant="info" appearance="light">
                <KeenIcon icon="gift" className="size-3" />
                {freebieCount}
              </Badge>
            )}
          </span>
        )
      },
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
      cell: ({ row }) => <span className="font-mono">{fmt(row.original.customerAmount)}</span>,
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
      // ⚠️ جدول table-fixed است و پهنای پیش‌فرض هر ستون ۱۵۰px بود و چون سلول overflow:
      // visible دارد، دکمه‌ها روی ستون‌های «وضعیت» و «پرداخت» می‌افتادند. اندازه این‌جا
      // صریح شد. به درخواست سعید (۱۴۰۵/۰۶/۱۴) دکمه‌ها آیکونی‌اند، بدون متن — پس عرض لازم
      // خیلی کمتر از حالت متنیِ قبلی است.
      // ۱۷۰ = چهار دکمهٔ آیکونی (۱۱۲px) + گپ‌ها + padding افقی خودِ سلول
      size: 170,
      header: () => null,
      cell: ({ row }) => (
        <div className="flex items-center justify-end gap-1.5 whitespace-nowrap">
          {/* پیش‌فاکتور دو راه دارد (۱۴۰۵/۰۶/۱۲، به درخواست سعید): یا همین‌جا پول
              گرفته می‌شود، یا برمی‌گردد به صفحهٔ فروش تا اقلامش اصلاح/تکمیل شود.
              دکمهٔ تک‌کاره‌ی «تأیید» قبلی هیچ‌کدام را کامل انجام نمی‌داد. */}
          {row.original.status === 'DRAFT' && (
            <>
              <Button
                type="button"
                variant="primary"
                mode="icon"
                size="sm"
                aria-label="پرداخت"
                title="پرداخت"
                disabled={confirm.isPending}
                onClick={async () => {
                  // پرداخت روی فاکتور تأییدشده ثبت می‌شود، پس اول تبدیل، بعد دیالوگ
                  const res = await confirm.mutateAsync(row.original.id)
                  setPaymentInvoice(res.data)
                }}
              >
                <KeenIcon icon="dollar" className="size-3.5" />
              </Button>
              <Link href={`/pos?resume=${row.original.id}`}>
                <Button type="button" variant="outline" mode="icon" size="sm" aria-label="اصلاح/ادامه خرید" title="اصلاح/ادامه خرید">
                  <KeenIcon icon="pencil" className="size-3.5" />
                </Button>
              </Link>
              {/* ۱۴۰۵/۰۶/۱۴ به تصمیم سعید: لغو پیش‌فاکتور برای اپراتور هم باز شد —
                  همان مسیر امن discard که «ادامهٔ خرید» هم استفاده می‌کند (DRAFT بدون
                  پرداخت/عارضه، پس حذف واقعی است، نه ابطال) */}
              <Button
                type="button"
                variant="outline"
                mode="icon"
                size="sm"
                aria-label="لغو پیش‌فاکتور"
                title="لغو پیش‌فاکتور"
                onClick={() => setCancelTarget(row.original)}
              >
                <KeenIcon icon="trash" className="size-3.5" />
              </Button>
            </>
          )}
          <Link href={`/invoices/${row.original.id}/receipt`} target="_blank">
            <Button type="button" variant="outline" mode="icon" size="sm" aria-label="فیش" title="فیش">
              <KeenIcon icon="printer" className="size-3.5" />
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
    <AlertDialog open={!!cancelTarget} onOpenChange={(open) => { if (!open) setCancelTarget(null) }}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>لغو پیش‌فاکتور</AlertDialogTitle>
          <AlertDialogDescription>
            آیا از لغو پیش‌فاکتور شمارهٔ «{cancelTarget?.number}» مطمئن هستید؟ این پیش‌فاکتور
            کامل حذف می‌شود و قابل بازگشت نیست.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>انصراف</AlertDialogCancel>
          <AlertDialogAction
            onClick={async () => {
              if (cancelTarget) await cancelDraft.mutateAsync(cancelTarget.id)
              setCancelTarget(null)
            }}
          >
            لغو پیش‌فاکتور
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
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
