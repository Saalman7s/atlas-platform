'use client'

// Source: apps/etebar/app/dashboard/notifications/_components/notifications-table.tsx
// (the `@atlas/ui` DataGrid shell) + waybills-table.tsx (barname URL-driven pagination pattern).
//
// Differences from the reference:
//  ۱. Data is passed as props from the server (RSC pattern used throughout barname), not fetched
//     client-side — `outbox` is append-only and revalidates on every page load.
//  ۲. `useUrlDebouncedSearch` / `useUrlFilterUpdater` imported directly from `@atlas/ui` (card 18
//     promoted them to core; no local copy per the override instruction).
//  ۳. Read-only: no retry/re-send button of any kind — the outbox is strictly read-only (§ت۱۰).
//  ۴. A body-preview Dialog shows the full SMS body without navigating away.
import { useMemo, useState, useTransition } from 'react'
import { usePathname, useRouter, useSearchParams } from 'next/navigation'
import Link from 'next/link'
import {
  ColumnDef,
  OnChangeFn,
  PaginationState,
  getCoreRowModel,
  useReactTable,
} from '@tanstack/react-table'
import { toJalali } from '@atlas/persian-date'
import type { SmsStatus } from '@prisma/barname-client'
import {
  Badge,
  Button,
  Card,
  CardFooter,
  CardHeader,
  CardTable,
  DataGrid,
  DataGridColumnHeader,
  DataGridPagination,
  DataGridTable,
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  EmptyState,
  ScrollArea,
  ScrollBar,
  useUrlDebouncedSearch,
  useUrlFilterUpdater,
} from '@atlas/ui'

export interface SmsRow {
  id: string
  to: string
  template: string
  status: SmsStatus
  body: string
  /** ISO string */
  sentAt: string | null
  waybillId: string | null
  waybillNumber: string | null
}

interface SmsTableProps {
  rows: SmsRow[]
  total: number
  page: number
  pageSize: number
}

const STATUS_LABELS: Record<SmsStatus, string> = {
  QUEUED: 'در صف',
  SENT: 'ارسال‌شده',
  FAILED: 'ناموفق',
}

const STATUS_VARIANTS: Record<SmsStatus, 'secondary' | 'success' | 'destructive'> = {
  QUEUED: 'secondary',
  SENT: 'success',
  FAILED: 'destructive',
}

function StatusBadge({ status }: { status: SmsStatus }) {
  return <Badge variant={STATUS_VARIANTS[status]}>{STATUS_LABELS[status]}</Badge>
}

export function SmsTable({ rows, total, page, pageSize }: SmsTableProps) {
  const router = useRouter()
  const pathname = usePathname()
  const searchParams = useSearchParams()
  const [isPending, startTransition] = useTransition()
  const [dialogBody, setDialogBody] = useState<string | null>(null)

  const { search, setSearch } = useUrlDebouncedSearch()
  const update = useUrlFilterUpdater()

  const pushQuery = (patch: Record<string, string | number | null>) => {
    const params = new URLSearchParams(searchParams.toString())
    for (const [key, value] of Object.entries(patch)) {
      if (value === null || value === '') params.delete(key)
      else params.set(key, String(value))
    }
    startTransition(() => router.push(`${pathname}?${params.toString()}`))
  }

  const pagination: PaginationState = { pageIndex: page - 1, pageSize }

  const onPaginationChange: OnChangeFn<PaginationState> = (updater) => {
    const next = typeof updater === 'function' ? updater(pagination) : updater
    pushQuery({
      page: next.pageSize === pageSize ? next.pageIndex + 1 : 1,
      pageSize: next.pageSize,
    })
  }

  const columns = useMemo<ColumnDef<SmsRow>[]>(
    () => [
      {
        accessorKey: 'to',
        id: 'to',
        header: ({ column }) => <DataGridColumnHeader column={column} title="گیرنده" />,
        cell: ({ row }) => (
          <span className="font-mono text-sm">{row.original.to}</span>
        ),
        meta: { headerTitle: 'گیرنده' },
      },
      {
        accessorKey: 'template',
        id: 'template',
        header: ({ column }) => <DataGridColumnHeader column={column} title="قالب" />,
        cell: ({ row }) => (
          <span className="text-sm text-muted-foreground">{row.original.template}</span>
        ),
        meta: { headerTitle: 'قالب' },
      },
      {
        accessorKey: 'status',
        id: 'status',
        header: ({ column }) => <DataGridColumnHeader column={column} title="وضعیت" />,
        cell: ({ row }) => <StatusBadge status={row.original.status} />,
        meta: { headerTitle: 'وضعیت' },
      },
      {
        accessorKey: 'waybillNumber',
        id: 'waybillNumber',
        enableSorting: false,
        header: ({ column }) => <DataGridColumnHeader column={column} title="بارنامه" />,
        cell: ({ row }) =>
          row.original.waybillId && row.original.waybillNumber ? (
            <Link
              href={`/dashboard/waybills/${row.original.waybillId}`}
              className="font-mono text-xs font-semibold text-primary hover:underline"
              onClick={(e) => e.stopPropagation()}
            >
              {row.original.waybillNumber}
            </Link>
          ) : (
            <span className="text-muted-foreground">—</span>
          ),
        meta: { headerTitle: 'بارنامه' },
      },
      {
        accessorKey: 'sentAt',
        id: 'sentAt',
        header: ({ column }) => <DataGridColumnHeader column={column} title="زمان ارسال" />,
        cell: ({ row }) => (
          <span className="text-sm text-muted-foreground">
            {row.original.sentAt ? toJalali(row.original.sentAt) : '—'}
          </span>
        ),
        meta: { headerTitle: 'زمان ارسال' },
      },
      {
        accessorKey: 'body',
        id: 'body',
        enableSorting: false,
        header: ({ column }) => <DataGridColumnHeader column={column} title="متن پیامک" />,
        cell: ({ row }) => (
          <button
            type="button"
            className="max-w-xs truncate text-right text-sm text-muted-foreground hover:text-foreground hover:underline"
            onClick={(e) => {
              e.stopPropagation()
              setDialogBody(row.original.body)
            }}
            title="کلیک برای مشاهده‌ی متن کامل"
          >
            {row.original.body}
          </button>
        ),
        meta: { headerTitle: 'متن پیامک' },
      },
    ],
    [],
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
    state: { pagination },
  })

  return (
    <>
      {/* Full-body dialog — read-only display, no actions */}
      <Dialog open={dialogBody !== null} onOpenChange={(open) => { if (!open) setDialogBody(null) }}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>متن کامل پیامک</DialogTitle>
          </DialogHeader>
          <p className="whitespace-pre-wrap text-sm leading-relaxed">{dialogBody}</p>
        </DialogContent>
      </Dialog>

      <div className="mb-4 bg-card rounded-xl border border-border p-4 shadow-sm">
        <div className="flex flex-col sm:flex-row gap-3">
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="جست‌وجو در شماره یا متن پیامک..."
            className="flex h-9 w-full sm:w-72 rounded-md border border-input bg-background px-3 py-1 text-sm shadow-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
            dir="rtl"
          />
          <select
            value={searchParams.get('status') ?? ''}
            onChange={(e) => update('status', e.target.value)}
            className="flex h-9 rounded-md border border-input bg-background px-3 py-1 text-sm shadow-sm focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
          >
            <option value="">همه وضعیت‌ها</option>
            {(['QUEUED', 'SENT', 'FAILED'] as SmsStatus[]).map((s) => (
              <option key={s} value={s}>{STATUS_LABELS[s]}</option>
            ))}
          </select>
        </div>
      </div>

      <DataGrid
        table={table}
        recordCount={total}
        isLoading={isPending}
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
              {total.toLocaleString('fa-IR')} پیامک
            </h3>
            {/* صندوق پیامک کاملاً خواندنی است — بدون اقدام نوشتاری (§ت۱۰) */}
          </CardHeader>
          <CardTable>
            <ScrollArea>
              {!isPending && rows.length === 0 ? (
                <EmptyState
                  title="پیامکی یافت نشد"
                  description="هنوز پیامکی از طریق سامانه ارسال نشده است."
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
    </>
  )
}
