// فهرست مشتریان — تولبار (جست‌وجو + فیلتر گروه + فیلتر مانده) و جدول.
//
// Source: apps/bazaar/app/(protected)/suppliers/components/supplier-list.tsx
// (DataGrid + CardHeader/CardToolbar + ListToolbar + جدول دسکتاپ و کارت موبایل از یک
// منبع + DataGridPagination)، که خودش از purchases/components/purchase-list.tsx آمده
// و آن از فهرست کاربران مترونیک. تنها تفاوت ساختاری: صفحه‌بندی و مرتب‌سازی این‌جا
// سمت کلاینت است، چون دادهٔ دمو محلی و کامل در دست است (نه manualPagination).
'use client'

import { useMemo, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import {
  ColumnDef,
  PaginationState,
  SortingState,
  getCoreRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  useReactTable,
} from '@tanstack/react-table'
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
} from '@atlas/ui'
import { toJalali } from '@atlas/persian-date'
import { useMoney } from '@/hooks/use-money'
import { useCustomers, useFilteredCustomers } from '../hooks/use-customers'
import type {
  BalanceStateFilter,
  CustomerGroupFilter,
  DemoCustomer,
} from '../types'
import { BalanceBadge } from './balance-badge'
import {
  CUSTOMER_GROUP_LABEL,
  CUSTOMER_GROUP_VARIANT,
  CUSTOMER_KIND_LABEL,
} from './labels'

const GROUP_OPTIONS: Array<{ value: CustomerGroupFilter; label: string }> = [
  { value: 'ALL', label: 'همهٔ گروه‌ها' },
  { value: 'WHOLESALE', label: CUSTOMER_GROUP_LABEL.WHOLESALE },
  { value: 'RETAIL', label: CUSTOMER_GROUP_LABEL.RETAIL },
  { value: 'PARTNER', label: CUSTOMER_GROUP_LABEL.PARTNER },
]

const BALANCE_OPTIONS: Array<{ value: BalanceStateFilter; label: string }> = [
  { value: 'ALL', label: 'همهٔ مانده‌ها' },
  { value: 'DEBT', label: 'بدهکار' },
  { value: 'CREDIT', label: 'بستانکار' },
  { value: 'SETTLED', label: 'تسویه' },
]

export function CustomerList() {
  const router = useRouter()
  const [{ pageIndex, pageSize }, setPagination] = useState<PaginationState>({
    pageIndex: 0,
    pageSize: 10,
  })
  const [sorting, setSorting] = useState<SortingState>([])
  const [search, setSearch] = useState('')
  const [group, setGroup] = useState<CustomerGroupFilter>('ALL')
  const [balance, setBalance] = useState<BalanceStateFilter>('ALL')

  // کارت ۰۹ ریال: `columns` از قبل در بدنهٔ کامپوننت ساخته می‌شود، پس همین
  // `fmt` هم سلول جدول دسکتاپ و هم کارت موبایل را تغذیه می‌کند.
  const { formatMoney: fmt } = useMoney()
  const query = useCustomers()
  const customers = query.data?.customers ?? []
  const filters = useMemo(() => ({ search, group, balance }), [search, group, balance])
  const items = useFilteredCustomers(customers, filters)

  const columns: ColumnDef<DemoCustomer>[] = [
    {
      accessorKey: 'name',
      size: 220,
      header: ({ column }) => <DataGridColumnHeader column={column} title="مشتری" />,
      cell: ({ row }) => (
        <div className="flex flex-col gap-0.5 min-w-0">
          <Link
            href={`/customers/${row.original.id}`}
            className="font-medium text-sm text-foreground hover:text-primary truncate"
          >
            {row.original.name}
          </Link>
          <span className="text-xs text-muted-foreground truncate">
            {CUSTOMER_KIND_LABEL[row.original.kind]} · {row.original.city}
          </span>
        </div>
      ),
    },
    {
      accessorKey: 'group',
      size: 90,
      header: ({ column }) => <DataGridColumnHeader column={column} title="گروه" />,
      cell: ({ row }) => (
        <Badge
          variant={CUSTOMER_GROUP_VARIANT[row.original.group]}
          appearance="light"
          size="sm"
        >
          {CUSTOMER_GROUP_LABEL[row.original.group]}
        </Badge>
      ),
    },
    {
      accessorKey: 'phone',
      size: 130,
      header: ({ column }) => <DataGridColumnHeader column={column} title="تلفن" />,
      cell: ({ row }) => (
        <span dir="ltr" className="font-mono text-xs text-end block">
          {row.original.phone}
        </span>
      ),
    },
    {
      accessorKey: 'invoiceCount',
      size: 90,
      header: ({ column }) => <DataGridColumnHeader column={column} title="فاکتور" />,
      cell: ({ row }) => (
        <span className="font-mono text-sm">
          {row.original.invoiceCount.toLocaleString('fa-IR')}
        </span>
      ),
    },
    {
      accessorKey: 'totalPurchases',
      size: 150,
      header: ({ column }) => <DataGridColumnHeader column={column} title="جمع خرید" />,
      cell: ({ row }) => (
        <span className="font-mono text-sm">{fmt(row.original.totalPurchases)}</span>
      ),
    },
    {
      accessorKey: 'balance',
      size: 150,
      header: ({ column }) => <DataGridColumnHeader column={column} title="مانده حساب" />,
      cell: ({ row }) => <BalanceBadge balance={row.original.balance} />,
    },
    {
      accessorKey: 'lastPurchaseAt',
      size: 110,
      header: ({ column }) => <DataGridColumnHeader column={column} title="آخرین خرید" />,
      cell: ({ row }) => (
        <span className="text-xs text-muted-foreground">{toJalali(row.original.lastPurchaseAt)}</span>
      ),
    },
    {
      id: 'actions',
      // جدول table-fixed است — بدون size صریح، دکمه روی ستون کناری می‌ریزد
      size: 70,
      header: () => null,
      cell: ({ row }) => (
        <div className="flex items-center justify-end">
          <Link href={`/customers/${row.original.id}`}>
            <Button
              type="button"
              variant="outline"
              mode="icon"
              size="sm"
              aria-label="پروندهٔ مشتری"
              title="پروندهٔ مشتری"
            >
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
    state: { pagination: { pageIndex, pageSize }, sorting },
    onPaginationChange: setPagination,
    onSortingChange: setSorting,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    getRowId: (row) => row.id,
  })

  const rows = table.getRowModel().rows
  const hasActiveFilter = search.trim() !== '' || group !== 'ALL' || balance !== 'ALL'

  return (
    <DataGrid
      table={table}
      recordCount={items.length}
      isLoading={query.isFetching && customers.length === 0}
      onRowClick={(row) => router.push(`/customers/${row.id}`)}
      tableLayout={{ cellBorder: true }}
    >
      <Card>
        <CardHeader className="py-3.5 flex-nowrap">
          <CardToolbar>
            <div className="flex flex-wrap items-center gap-2">
              <Select
                value={group}
                onValueChange={(value) => {
                  setGroup(value as CustomerGroupFilter)
                  setPagination((p) => ({ ...p, pageIndex: 0 }))
                }}
              >
                <SelectTrigger className="w-32">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {GROUP_OPTIONS.map((opt) => (
                    <SelectItem key={opt.value} value={opt.value}>
                      {opt.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Select
                value={balance}
                onValueChange={(value) => {
                  setBalance(value as BalanceStateFilter)
                  setPagination((p) => ({ ...p, pageIndex: 0 }))
                }}
              >
                <SelectTrigger className="w-32">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {BALANCE_OPTIONS.map((opt) => (
                    <SelectItem key={opt.value} value={opt.value}>
                      {opt.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <ListToolbar
                search={search}
                onSearch={(value) => {
                  setSearch(value)
                  setPagination((p) => ({ ...p, pageIndex: 0 }))
                }}
                searchPlaceholder="جست‌وجو در نام یا تلفن مشتری"
                searchClassName="ps-9 w-full sm:w-72"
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
              title="مشتری‌ای یافت نشد"
              description={
                hasActiveFilter
                  ? 'با این جست‌وجو و فیلترها چیزی پیدا نشد.'
                  : 'فهرست مشتریان خالی است.'
              }
              // طرح درون‌خطی، نه مسیر /media/illustrations — آن مسیر در بعضی
              // ماشین‌ها symlink به اپ دیگری است و تصویر شکسته می‌دهد
              art={hasActiveFilter ? 'search' : 'clients'}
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

            {/* موبایل — کارت */}
            <div className="lg:hidden grid grid-cols-1 sm:grid-cols-2 gap-4 p-4">
              {rows.map((row) => {
                const customer = row.original
                return (
                  <Link key={customer.id} href={`/customers/${customer.id}`} className="block">
                    <Card className="p-4 h-full hover:border-primary/40 transition-colors">
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex flex-col gap-0.5 min-w-0">
                          <span className="font-medium text-sm text-foreground truncate">
                            {customer.name}
                          </span>
                          <span className="text-xs text-muted-foreground truncate">
                            {CUSTOMER_KIND_LABEL[customer.kind]} · {customer.city}
                          </span>
                          <span dir="ltr" className="text-xs text-muted-foreground font-mono">
                            {customer.phone}
                          </span>
                        </div>
                        <Badge
                          variant={CUSTOMER_GROUP_VARIANT[customer.group]}
                          appearance="light"
                          size="sm"
                        >
                          {CUSTOMER_GROUP_LABEL[customer.group]}
                        </Badge>
                      </div>
                      <div className="mt-3 pt-3 border-t border-border flex items-center justify-between gap-2 text-xs text-muted-foreground">
                        <span>
                          {customer.invoiceCount.toLocaleString('fa-IR')} فاکتور ·{' '}
                          {fmt(customer.totalPurchases)}
                        </span>
                        <BalanceBadge balance={customer.balance} />
                      </div>
                      <div className="mt-2 text-[11px] text-muted-foreground">
                        آخرین خرید: {toJalali(customer.lastPurchaseAt)}
                      </div>
                    </Card>
                  </Link>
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
