// فاز ۲۴ گام ۲ / کارت ۱۶ — فهرست اسناد حسابداری دفتر فعال.
// Source: apps/bazaar/app/(protected)/accounting/fiscal-year/components/fiscal-year-list.tsx
//   و apps/bazaar/app/(protected)/accounting/chart-of-accounts/components/account-table.tsx
'use client'

import { useMemo, useState } from 'react'
import Link from 'next/link'
import { ColumnDef, getCoreRowModel, useReactTable } from '@tanstack/react-table'
import { toJalali } from '@atlas/persian-date'
import {
  Card,
  CardHeader,
  CardTable,
  DataGrid,
  DataGridColumnHeader,
  DataGridTable,
  EmptyState,
  ListToolbar,
  ScrollArea,
  ScrollBar,
  Skeleton,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@atlas/ui'
import { JOURNAL_ENTRY_STATUS_LABELS } from '@/lib/accounting/journal/status'
import { useJournalEntryList, type JournalEntryListParams } from '../hooks/use-journal-entries'
import { formatRial, type JournalEntryRow, type JournalEntryStatus } from '../types'
import { JournalEntryStatusBadge } from './journal-entry-status-badge'

const STATUS_OPTIONS: Array<{ value: JournalEntryStatus | ''; label: string }> = [
  { value: '', label: 'همهٔ وضعیت‌ها' },
  { value: 'DRAFT', label: JOURNAL_ENTRY_STATUS_LABELS.DRAFT },
  { value: 'REVIEWED', label: JOURNAL_ENTRY_STATUS_LABELS.REVIEWED },
  { value: 'APPROVED', label: JOURNAL_ENTRY_STATUS_LABELS.APPROVED },
  { value: 'FINALIZED', label: JOURNAL_ENTRY_STATUS_LABELS.FINALIZED },
]

export function JournalEntriesList() {
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState<JournalEntryStatus | ''>('')

  const params: JournalEntryListParams = useMemo(
    () => ({ status: statusFilter || undefined, q: search.trim() || undefined }),
    [statusFilter, search],
  )

  const { data, isLoading } = useJournalEntryList(params)
  const items = useMemo(() => data?.data?.items ?? [], [data])

  const columns = useMemo<ColumnDef<JournalEntryRow>[]>(
    () => [
      {
        accessorKey: 'number',
        id: 'number',
        header: ({ column }) => <DataGridColumnHeader title="شمارهٔ سند" visibility column={column} />,
        cell: ({ row }) => (
          <Link
            href={`/accounting/journal-entries/${row.original.id}`}
            className="font-mono text-sm text-primary hover:underline"
          >
            {row.original.number}
          </Link>
        ),
        size: 120,
        meta: { headerTitle: 'شمارهٔ سند', skeleton: <Skeleton className="h-4 w-16" /> },
        enableSorting: false,
      },
      {
        accessorKey: 'entryDate',
        id: 'entryDate',
        header: ({ column }) => <DataGridColumnHeader title="تاریخ" visibility column={column} />,
        cell: ({ row }) => (
          <span className="text-sm font-mono text-muted-foreground">
            {toJalali(row.original.entryDate)}
          </span>
        ),
        size: 120,
        meta: { headerTitle: 'تاریخ', skeleton: <Skeleton className="h-4 w-24" /> },
        enableSorting: false,
      },
      {
        accessorKey: 'description',
        id: 'description',
        header: ({ column }) => <DataGridColumnHeader title="شرح" visibility column={column} />,
        cell: ({ row }) => (
          <span className="text-sm text-foreground line-clamp-1">{row.original.description}</span>
        ),
        size: 260,
        meta: { headerTitle: 'شرح', skeleton: <Skeleton className="h-4 w-48" /> },
        enableSorting: false,
      },
      {
        accessorKey: 'status',
        id: 'status',
        header: ({ column }) => <DataGridColumnHeader title="وضعیت" visibility column={column} />,
        cell: ({ row }) => <JournalEntryStatusBadge status={row.original.status} />,
        size: 120,
        meta: { headerTitle: 'وضعیت', skeleton: <Skeleton className="h-5 w-20" /> },
        enableSorting: false,
      },
      {
        id: 'totalDebit',
        header: ({ column }) => <DataGridColumnHeader title="جمع بدهکار" visibility column={column} />,
        cell: ({ row }) => (
          <span className="font-mono text-sm tabular-nums">{formatRial(row.original.totalDebit)}</span>
        ),
        size: 140,
        meta: { headerTitle: 'جمع بدهکار', skeleton: <Skeleton className="h-4 w-24" /> },
        enableSorting: false,
      },
      {
        id: 'totalCredit',
        header: ({ column }) => <DataGridColumnHeader title="جمع بستانکار" visibility column={column} />,
        cell: ({ row }) => (
          <span className="font-mono text-sm tabular-nums">{formatRial(row.original.totalCredit)}</span>
        ),
        size: 140,
        meta: { headerTitle: 'جمع بستانکار', skeleton: <Skeleton className="h-4 w-24" /> },
        enableSorting: false,
      },
    ],
    [],
  )

  const table = useReactTable({
    columns,
    data: items,
    getRowId: (row: JournalEntryRow) => row.id,
    getCoreRowModel: getCoreRowModel(),
  })

  if (!isLoading && items.length === 0 && !statusFilter && !search.trim()) {
    return (
      <EmptyState
        title="هنوز سندی در این دفتر ثبت نشده"
        description="اولین سند دوطرفه را ثبت کنید — هر سند باید متوازن باشد (جمع بدهکار = جمع بستانکار)."
        actionLabel="سند جدید"
        actionHref="/accounting/journal-entries/new"
      />
    )
  }

  return (
    <DataGrid table={table} recordCount={items.length} isLoading={isLoading} tableLayout={{ cellBorder: true }}>
      <Card>
        <CardHeader className="py-3.5 flex-nowrap gap-2">
          <ListToolbar
            search={search}
            onSearch={setSearch}
            searchPlaceholder="جستجو در شرح، شماره، عطف"
            searchClassName="ps-9 w-full sm:w-80"
          />
          <Select value={statusFilter} onValueChange={(v) => setStatusFilter(v as JournalEntryStatus | '')}>
            <SelectTrigger className="w-40 shrink-0">
              <SelectValue placeholder="وضعیت" />
            </SelectTrigger>
            <SelectContent>
              {STATUS_OPTIONS.map((opt) => (
                <SelectItem key={opt.value} value={opt.value}>
                  {opt.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </CardHeader>

        {/* دسکتاپ — جدول */}
        <CardTable className="hidden lg:grid">
          <ScrollArea>
            <DataGridTable />
            <ScrollBar orientation="horizontal" />
          </ScrollArea>
        </CardTable>

        {/* موبایل — فهرست کارتی */}
        <div className="lg:hidden grid grid-cols-1 gap-3 p-4">
          {items.map((entry) => (
            <Link key={entry.id} href={`/accounting/journal-entries/${entry.id}`}>
              <Card className="p-4 hover:bg-muted/40 transition-colors">
                <div className="flex items-start justify-between gap-2 mb-2">
                  <span className="font-mono text-sm text-primary">{entry.number}</span>
                  <JournalEntryStatusBadge status={entry.status} />
                </div>
                <p className="text-sm text-foreground line-clamp-1 mb-1">{entry.description}</p>
                <div className="text-xs text-muted-foreground font-mono">{toJalali(entry.entryDate)}</div>
                <div className="mt-2 pt-2 border-t border-border flex justify-between text-xs font-mono">
                  <span>بد: {formatRial(entry.totalDebit)}</span>
                  <span>بس: {formatRial(entry.totalCredit)}</span>
                </div>
              </Card>
            </Link>
          ))}
          {!isLoading && items.length === 0 && (
            <p className="text-center text-sm text-muted-foreground py-8">سندی یافت نشد</p>
          )}
        </div>
      </Card>
    </DataGrid>
  )
}
