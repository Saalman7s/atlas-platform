'use client'

// Source: apps/etebar/app/dashboard/introductions/_components/introductions-table.tsx:1-70
// (the `@atlas/ui` import block, `ColumnDef`, `PaginationState`, `SortingState`) — which itself
// copies vendor/metronic/metronic-tailwind-react-demos/app/(protected)/user-management/users/.
//
// Two deliberate differences from that reference:
//  ۱. Paging/sorting are driven by the **URL**, not by client state over a client fetch:
//     `manualPagination` + `manualSorting` + `rowCount` from the server's own `count()`. The demo
//     holds ~۱۶k waybills (ا۴) and `getPaginationRowModel()` would need all of them in the browser.
//     The reference's `getFilteredRowModel()`/`getPaginationRowModel()` are therefore not wired —
//     with `manual*` they would silently re-page the ۲۵ rows already paged by Postgres.
//  ۲. No `AlertDialog`, no status-transition menu, no delete: this page has **no** waybill-editing
//     surface for any role — not a disabled one (پیوست۱ بند۲). The row menu keeps the Metronic
//     shape with the one action that exists here, «مشاهده».
import { useMemo, useTransition } from 'react'
import { usePathname, useRouter, useSearchParams } from 'next/navigation'
import Link from 'next/link'
import {
  ColumnDef,
  OnChangeFn,
  PaginationState,
  SortingState,
  getCoreRowModel,
  useReactTable,
} from '@tanstack/react-table'
import { toJalali } from '@atlas/persian-date'
import type { FreightMode, WaybillStatus } from '@prisma/barname-client'
import { Badge } from '@atlas/ui'
import { Button } from '@atlas/ui'
import { Card, CardFooter, CardHeader, CardTable } from '@atlas/ui'
import { DataGrid } from '@atlas/ui'
import { DataGridColumnHeader } from '@atlas/ui'
import { DataGridPagination } from '@atlas/ui'
import { DataGridTable } from '@atlas/ui'
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@atlas/ui'
import { EmptyState } from '@atlas/ui'
import { KeenIcon } from '@atlas/ui'
import { ScrollArea, ScrollBar } from '@atlas/ui'
import { formatCurrency } from '@/lib/utils'
import {
  freightModeLabels,
  waybillStatusLabels,
  waybillStatusVariants,
} from '../_lib/waybill-labels'
import type { WaybillSortKey } from '../_lib/waybill-query'

export interface WaybillRow {
  id: string
  number: string
  status: WaybillStatus
  freightMode: FreightMode
  senderName: string
  receiverName: string
  receiverPhone: string
  pieces: number
  amount: number
  /** ISO string — a `Date` cannot cross the server/client boundary as a table cell value */
  issuedAt: string
  originCity: string
  destCity: string
}

interface WaybillsTableProps {
  rows: WaybillRow[]
  total: number
  page: number
  pageSize: number
  sort: WaybillSortKey
  dir: 'asc' | 'desc'
}

function StatusBadge({ status }: { status: WaybillStatus }) {
  return <Badge variant={waybillStatusVariants[status]}>{waybillStatusLabels[status]}</Badge>
}

export function WaybillsTable({ rows, total, page, pageSize, sort, dir }: WaybillsTableProps) {
  const router = useRouter()
  const pathname = usePathname()
  const searchParams = useSearchParams()
  const [isPending, startTransition] = useTransition()

  /** One push per interaction — paging changes `page` and `pageSize` together. */
  const pushQuery = (patch: Record<string, string | number | null>) => {
    const params = new URLSearchParams(searchParams.toString())
    for (const [key, value] of Object.entries(patch)) {
      if (value === null || value === '') params.delete(key)
      else params.set(key, String(value))
    }
    startTransition(() => router.push(`${pathname}?${params.toString()}`))
  }

  const pagination: PaginationState = { pageIndex: page - 1, pageSize }
  const sorting: SortingState = [{ id: sort, desc: dir === 'desc' }]

  const onPaginationChange: OnChangeFn<PaginationState> = (updater) => {
    const next = typeof updater === 'function' ? updater(pagination) : updater
    pushQuery({
      page: next.pageSize === pageSize ? next.pageIndex + 1 : 1,
      pageSize: next.pageSize,
    })
  }

  const onSortingChange: OnChangeFn<SortingState> = (updater) => {
    const next = typeof updater === 'function' ? updater(sorting) : updater
    const first = next[0]
    // Sorting a different column re-orders the whole result set, so the viewer goes back to page ۱
    // instead of landing on a page ۷ that now holds unrelated rows.
    pushQuery({
      sort: first?.id ?? 'issuedAt',
      dir: first ? (first.desc ? 'desc' : 'asc') : 'desc',
      page: null,
    })
  }

  const columns = useMemo<ColumnDef<WaybillRow>[]>(
    () => [
      {
        accessorKey: 'number',
        id: 'number',
        header: ({ column }) => <DataGridColumnHeader column={column} title="شماره بارنامه" />,
        cell: ({ row }) => (
          <Link
            href={`/dashboard/waybills/${row.original.id}`}
            className="font-mono text-xs font-semibold text-primary hover:underline"
            onClick={(e) => e.stopPropagation()}
          >
            {row.original.number}
          </Link>
        ),
        meta: { headerTitle: 'شماره بارنامه' },
      },
      {
        id: 'route',
        accessorKey: 'originCity',
        enableSorting: false,
        header: ({ column }) => <DataGridColumnHeader column={column} title="مسیر" />,
        cell: ({ row }) => (
          <div className="flex items-center gap-1.5 text-sm">
            <span className="font-medium">{row.original.originCity}</span>
            <KeenIcon icon="arrow-left" className="text-xs text-muted-foreground" />
            <span className="font-medium">{row.original.destCity}</span>
          </div>
        ),
        meta: { headerTitle: 'مسیر' },
      },
      {
        id: 'parties',
        accessorKey: 'senderName',
        enableSorting: false,
        header: ({ column }) => <DataGridColumnHeader column={column} title="فرستنده / گیرنده" />,
        cell: ({ row }) => (
          <div className="space-y-1">
            <div className="text-sm font-medium">{row.original.senderName}</div>
            <div className="text-xs text-muted-foreground">
              {row.original.receiverName} — {row.original.receiverPhone}
            </div>
          </div>
        ),
        meta: { headerTitle: 'فرستنده / گیرنده' },
      },
      {
        accessorKey: 'pieces',
        id: 'pieces',
        header: ({ column }) => <DataGridColumnHeader column={column} title="تعداد" />,
        cell: ({ row }) => <span className="text-sm">{row.original.pieces.toLocaleString('fa-IR')}</span>,
        meta: { headerTitle: 'تعداد' },
      },
      {
        accessorKey: 'amount',
        id: 'amount',
        header: ({ column }) => <DataGridColumnHeader column={column} title="کرایه" />,
        cell: ({ row }) => (
          <div className="space-y-1">
            <div className="font-mono text-sm">{formatCurrency(row.original.amount)}</div>
            <div className="text-xs text-muted-foreground">
              {freightModeLabels[row.original.freightMode]}
            </div>
          </div>
        ),
        meta: { headerTitle: 'کرایه' },
      },
      {
        accessorKey: 'issuedAt',
        id: 'issuedAt',
        header: ({ column }) => <DataGridColumnHeader column={column} title="تاریخ صدور" />,
        cell: ({ row }) => (
          <span className="text-sm text-muted-foreground">{toJalali(row.original.issuedAt)}</span>
        ),
        meta: { headerTitle: 'تاریخ صدور' },
      },
      {
        accessorKey: 'status',
        id: 'status',
        header: ({ column }) => <DataGridColumnHeader column={column} title="وضعیت" />,
        cell: ({ row }) => <StatusBadge status={row.original.status} />,
        meta: { headerTitle: 'وضعیت' },
      },
      {
        id: 'actions',
        header: '',
        enableSorting: false,
        cell: ({ row }) => (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                variant="ghost"
                mode="icon"
                size="sm"
                onClick={(e) => e.stopPropagation()}
                aria-label="عملیات"
              >
                <KeenIcon icon="dots-vertical" className="text-base" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem onClick={() => router.push(`/dashboard/waybills/${row.original.id}`)}>
                مشاهده
              </DropdownMenuItem>
              {/* TODO: مرجع مترونیک این‌جا «ویرایش»/«حذف» و تغییر وضعیت دارد. در این سامانه
                  عامدانه وجود ندارد — نه فعال و نه غیرفعال: بارنامه‌ی بسته بی کنترل ویرایش است و
                  این صفحه برای هیچ نقشی سطح نوشتن ندارد (پیوست۱ بند۲، DECISIONS.md §ت۹). */}
            </DropdownMenuContent>
          </DropdownMenu>
        ),
      },
    ],
    [router],
  )

  const table = useReactTable({
    data: rows,
    columns,
    getRowId: (row) => row.id,
    getCoreRowModel: getCoreRowModel(),
    manualPagination: true,
    manualSorting: true,
    manualFiltering: true,
    rowCount: total,
    onPaginationChange,
    onSortingChange,
    state: { pagination, sorting },
  })

  return (
    <DataGrid
      table={table}
      recordCount={total}
      isLoading={isPending}
      onRowClick={(row) => router.push(`/dashboard/waybills/${row.id}`)}
      tableLayout={{
        columnsResizable: true,
        columnsPinnable: true,
        columnsMovable: true,
        columnsVisibility: true,
      }}
      tableClassNames={{ edgeCell: 'px-5' }}
    >
      <Card>
        <CardHeader className="flex-col sm:flex-row items-stretch sm:items-center py-5 gap-2.5">
          <h3 className="text-base font-semibold">
            {total.toLocaleString('fa-IR')} بارنامه
          </h3>
          {/* جست‌وجو و فیلترها بالای جدول در `waybills-filters.tsx` هستند تا با URL یکی باشند
              (مرجع introductions جست‌وجو را داخل CardHeader دارد، ولی آن نسخه state کلاینتی
              دارد نه URL). */}
        </CardHeader>
        <CardTable>
          <ScrollArea>
            {!isPending && rows.length === 0 ? (
              <EmptyState
                title="بارنامه‌ای یافت نشد"
                description="با این فیلترها بارنامه‌ای ثبت نشده است. بازه‌ی تاریخ یا شهر را تغییر دهید."
                illustration="11"
              />
            ) : (
              <DataGridTable />
            )}
            <ScrollBar orientation="horizontal" />
          </ScrollArea>
        </CardTable>
        <CardFooter>
          <DataGridPagination />
        </CardFooter>
      </Card>
    </DataGrid>
  )
}
