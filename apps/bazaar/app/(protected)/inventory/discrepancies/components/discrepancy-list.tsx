// Source: apps/bazaar/app/(protected)/assets/components/asset-list.tsx
//   (که خودش // Source: .../expenses/components/expense-list.tsx است)
// فاز ۱۹ کارت ۱۵ — جدول دفتر مغایرت انبار.
//
// ستون‌های متن کارت، به همان ترتیب:
//   کالا / منبع / مقدار مغایرت / موجودی سیستمی لحظهٔ کشف / وضعیت / نوع نتیجه /
//   بررسی‌کننده / تاریخ
// + یک ستون کنش («بررسی» برای ردیف باز، «مشاهده» برای ردیف بسته) که Sheet را باز
// می‌کند.
//
// 🔴 نمای پیش‌فرض `OPEN` است (متن کارت: «این صفحه برای بستن یک حلقه است، نه مرور
// تاریخ»). خودِ مسیر کارت ۰۵ هم `orderBy: [{status:'asc'},{createdAt:'desc'}]` دارد،
// یعنی وقتی کاربر چیپ «همه» را بزند باز هم باز‌ها بالا می‌آیند.
//
// 🔴 مقدار: `qty` علامت‌دار است (schema.prisma:2443 — مثبت = کسری، منفی = اضافهٔ
// کشف‌شده، هرگز صفر). عدد با قدر مطلق نمایش داده می‌شود و علامتش با یک برچسب
// («کسری»/«اضافه») گفته می‌شود، نه با یک منفیِ خاموش که در RTL هم بدخوان است.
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
} from '@atlas/ui'
import { ColumnDef, PaginationState, getCoreRowModel, useReactTable } from '@tanstack/react-table'
import { toJalali } from '@atlas/persian-date'
import { formatItemQty } from '@/lib/units/format-item-qty'
import { useDiscrepancies } from '../hooks/use-discrepancies'
import {
  DISCREPANCY_SOURCE_LABEL,
  DISCREPANCY_STATUS_LABEL,
  RESOLUTION_KINDS,
  RESOLUTION_KIND_LABEL,
  type DiscrepancyResolutionKind,
  type DiscrepancyRow,
  type DiscrepancySource,
  type DiscrepancyStatus,
} from '../types'
import { ResolutionSheet } from './resolution-sheet'

/** مقدار مغایرت — قدر مطلق با واحد، به‌علاوهٔ جهت. */
function qtyText(row: DiscrepancyRow): string {
  return formatItemQty(Math.abs(row.qty), row.product.unitCode ?? null, row.product.unit)
}

/** یک چیپ فیلتر — `null` همیشه «همه» است و همان نبودِ query parameter کارت ۰۵ است. */
function FilterChips<T extends string>({
  label,
  value,
  options,
  optionLabel,
  onChange,
}: {
  label: string
  value: T | null
  options: readonly T[]
  optionLabel: (option: T) => string
  onChange: (next: T | null) => void
}) {
  return (
    <div className="flex items-center gap-1.5 flex-wrap">
      <span className="text-xs text-muted-foreground me-1">{label}</span>
      <Button variant={value === null ? 'primary' : 'outline'} size="sm" onClick={() => onChange(null)}>
        همه
      </Button>
      {options.map((option) => (
        <Button
          key={option}
          variant={value === option ? 'primary' : 'outline'}
          size="sm"
          onClick={() => onChange(option)}
        >
          {optionLabel(option)}
        </Button>
      ))}
    </div>
  )
}

const SOURCES: readonly DiscrepancySource[] = ['PRODUCTION_SHORTAGE', 'STOCK_COUNT']
const STATUSES: readonly DiscrepancyStatus[] = ['OPEN', 'RESOLVED']

export function DiscrepancyList() {
  const [{ pageIndex, pageSize }, setPagination] = useState<PaginationState>({
    pageIndex: 0,
    pageSize: 20,
  })
  const [search, setSearch] = useState('')
  // 🔴 پیش‌فرض OPEN — متن کارت ۱۵ must.
  const [status, setStatus] = useState<DiscrepancyStatus | null>('OPEN')
  const [source, setSource] = useState<DiscrepancySource | null>(null)
  const [resolutionKind, setResolutionKind] = useState<DiscrepancyResolutionKind | null>(null)
  const [activeId, setActiveId] = useState<string | null>(null)

  /** هر تغییر فیلتر صفحه را به اول برمی‌گرداند — وگرنه کاربر در صفحهٔ ۳ یک فهرست
   *  یک‌صفحه‌ای را خالی می‌بیند (همان الگوی asset-list.tsx). */
  function resetPage() {
    setPagination((p) => ({ ...p, pageIndex: 0 }))
  }

  const query = useDiscrepancies({
    page: pageIndex + 1,
    limit: pageSize,
    search,
    status,
    source,
    resolutionKind,
  })

  const items = query.data?.data?.items ?? []
  const total = query.data?.data?.pagination?.total ?? 0
  const pageCount = query.data?.data?.pagination?.totalPages ?? 1

  const columns: ColumnDef<DiscrepancyRow>[] = [
    {
      accessorKey: 'product',
      size: 180,
      header: ({ column }) => <DataGridColumnHeader column={column} title="کالا" />,
      cell: ({ row }) => (
        <div className="flex flex-col gap-0.5 min-w-0">
          <Link
            href={`/inventory/${row.original.product.id}`}
            className="truncate text-sm font-medium text-primary hover:underline"
          >
            {row.original.product.name}
          </Link>
          {/* لینک بازگشت به سند تولیدِ منبع — متن کارت ۱۵ must (در Sheet هم هست) */}
          {row.original.productionOrderId && (
            <Link
              href={`/production/${row.original.productionOrderId}`}
              className="text-xs text-muted-foreground hover:underline"
            >
              سند تولید
            </Link>
          )}
        </div>
      ),
    },
    {
      accessorKey: 'source',
      size: 120,
      header: ({ column }) => <DataGridColumnHeader column={column} title="منبع" />,
      cell: ({ row }) => (
        <Badge variant="secondary" appearance="light" size="sm">
          {DISCREPANCY_SOURCE_LABEL[row.original.source]}
        </Badge>
      ),
    },
    {
      accessorKey: 'qty',
      size: 140,
      header: ({ column }) => <DataGridColumnHeader column={column} title="مقدار مغایرت" />,
      cell: ({ row }) => (
        <div className="flex flex-col gap-0.5">
          <span className="font-mono text-sm font-medium">{qtyText(row.original)}</span>
          <span className="text-xs text-muted-foreground">
            {row.original.qty > 0 ? 'کسری' : 'اضافه'}
          </span>
        </div>
      ),
    },
    {
      accessorKey: 'systemQtyAtDiscovery',
      size: 140,
      header: ({ column }) => <DataGridColumnHeader column={column} title="موجودی سیستمی لحظهٔ کشف" />,
      cell: ({ row }) =>
        // null یعنی trackInventory=false، نه صفر (schema.prisma:2446) — «—» درست است،
        // «۰» غلط.
        row.original.systemQtyAtDiscovery === null ? (
          <span className="text-muted-foreground text-xs">بدون کنترل موجودی</span>
        ) : (
          <span className="font-mono text-sm">
            {formatItemQty(
              row.original.systemQtyAtDiscovery,
              row.original.product.unitCode ?? null,
              row.original.product.unit,
            )}
          </span>
        ),
    },
    {
      accessorKey: 'status',
      size: 100,
      header: ({ column }) => <DataGridColumnHeader column={column} title="وضعیت" />,
      cell: ({ row }) => (
        <Badge
          variant={row.original.status === 'OPEN' ? 'warning' : 'success'}
          appearance="light"
          size="sm"
        >
          {DISCREPANCY_STATUS_LABEL[row.original.status]}
        </Badge>
      ),
    },
    {
      accessorKey: 'resolutionKind',
      size: 150,
      header: ({ column }) => <DataGridColumnHeader column={column} title="نوع نتیجه" />,
      cell: ({ row }) =>
        row.original.resolutionKind ? (
          <span className="text-xs">{RESOLUTION_KIND_LABEL[row.original.resolutionKind]}</span>
        ) : (
          <span className="text-muted-foreground text-xs">—</span>
        ),
    },
    {
      id: 'resolver',
      size: 120,
      header: ({ column }) => <DataGridColumnHeader column={column} title="بررسی‌کننده" />,
      // 🔴 پاسخ **فهرست** کارت ۰۵ نام بررسی‌کننده را برنمی‌گرداند (فقط پاسخ جزئیات
      // `resolvedBy` را select می‌کند). ستون سر جایش می‌ماند و به محض اضافه شدن
      // `resolvedBy` به select فهرست پر می‌شود؛ تا آن موقع نام در Sheet دیده می‌شود.
      // گزارش کارت ۱۵ این را به مالک کارت ۰۵ رسانده.
      cell: ({ row }) =>
        row.original.resolverName ? (
          <span className="text-xs">{row.original.resolverName}</span>
        ) : (
          <span className="text-muted-foreground text-xs">—</span>
        ),
    },
    {
      accessorKey: 'createdAt',
      size: 110,
      header: ({ column }) => <DataGridColumnHeader column={column} title="تاریخ" />,
      cell: ({ row }) => (
        <div className="flex flex-col gap-0.5">
          <span className="text-xs">{toJalali(row.original.createdAt)}</span>
          {row.original.resolvedAt && (
            <span className="text-xs text-muted-foreground">
              نتیجه: {toJalali(row.original.resolvedAt)}
            </span>
          )}
        </div>
      ),
    },
    {
      id: 'actions',
      size: 110,
      header: () => null,
      cell: ({ row }) => (
        <div className="flex items-center justify-end">
          <Button
            type="button"
            variant={row.original.status === 'OPEN' ? 'mono' : 'outline'}
            size="sm"
            onClick={() => setActiveId(row.original.id)}
          >
            <KeenIcon
              icon={row.original.status === 'OPEN' ? 'check-circle' : 'eye'}
              className="size-3.5"
            />
            {row.original.status === 'OPEN' ? 'ثبت نتیجه' : 'مشاهده'}
          </Button>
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
    <>
      <ResolutionSheet
        discrepancyId={activeId}
        open={Boolean(activeId)}
        onOpenChange={(o) => !o && setActiveId(null)}
      />

      <DataGrid
        table={table}
        recordCount={total}
        isLoading={query.isFetching}
        tableLayout={{ cellBorder: true }}
      >
        <Card>
          <CardHeader className="py-3.5 flex-nowrap">
            <div className="flex items-center gap-4 min-w-0 flex-wrap">
              <FilterChips
                label="وضعیت"
                value={status}
                options={STATUSES}
                optionLabel={(s) => DISCREPANCY_STATUS_LABEL[s]}
                onChange={(next) => {
                  setStatus(next)
                  resetPage()
                }}
              />
              <FilterChips
                label="منبع"
                value={source}
                options={SOURCES}
                optionLabel={(s) => DISCREPANCY_SOURCE_LABEL[s]}
                onChange={(next) => {
                  setSource(next)
                  resetPage()
                }}
              />
              <FilterChips
                label="نوع نتیجه"
                value={resolutionKind}
                options={RESOLUTION_KINDS}
                optionLabel={(k) => RESOLUTION_KIND_LABEL[k]}
                onChange={(next) => {
                  setResolutionKind(next)
                  resetPage()
                }}
              />
            </div>

            <CardToolbar>
              <ListToolbar
                search={search}
                onSearch={(value) => {
                  setSearch(value)
                  resetPage()
                }}
                searchPlaceholder="نام کالا"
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
                title={status === 'OPEN' ? 'مغایرت بازی نیست' : 'مغایرتی با این فیلترها نیست'}
                description="کسری تولید (تأیید سند تولید) و اختلاف شمارش انبار خودشان ردیف این دفتر را می‌سازند — این‌جا چیزی دستی ثبت نمی‌شود."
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

              {/* موبایل — کارت‌های مختصر (همان الگوی asset-list.tsx) */}
              <div className="lg:hidden grid grid-cols-1 sm:grid-cols-2 gap-4 p-4">
                {rows.map((row) => {
                  const item = row.original
                  return (
                    <Card key={item.id} className="p-4">
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex flex-col gap-1 min-w-0">
                          <Link
                            href={`/inventory/${item.product.id}`}
                            className="font-medium text-sm text-primary hover:underline truncate"
                          >
                            {item.product.name}
                          </Link>
                          <span className="text-xs text-muted-foreground">
                            {toJalali(item.createdAt)} · {DISCREPANCY_SOURCE_LABEL[item.source]}
                          </span>
                        </div>
                        <Badge
                          variant={item.status === 'OPEN' ? 'warning' : 'success'}
                          appearance="light"
                          size="sm"
                        >
                          {DISCREPANCY_STATUS_LABEL[item.status]}
                        </Badge>
                      </div>
                      <div className="flex flex-wrap items-center justify-between gap-2 mt-3 pt-3 border-t border-border">
                        <div className="flex flex-col gap-0.5">
                          <span className="text-xs text-muted-foreground">
                            {item.qty > 0 ? 'کسری' : 'اضافه'}
                          </span>
                          <span className="text-sm font-mono">{qtyText(item)}</span>
                        </div>
                        <Button variant={item.status === 'OPEN' ? 'mono' : 'outline'} size="sm" onClick={() => setActiveId(item.id)}>
                          {item.status === 'OPEN' ? 'ثبت نتیجه' : 'مشاهده'}
                        </Button>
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
