'use client'

// جدا از page.tsx (سرور) چون ستون‌های DataGrid تابع cell دارند — نگاه کن به
// chart-of-accounts-table.tsx برای دلیل کامل.
import { SampleDataNotice, SampleDataTable, Badge } from '@atlas/ui'
import { toJalali } from '@atlas/persian-date'
import type { ColumnDef } from '@tanstack/react-table'
import { formatToman } from '@/app/(protected)/products/lib/format'
import {
  sampleJournalEntries,
  journalEntryTotals,
  JOURNAL_STATUS_LABEL,
  type SampleJournalEntry,
  type JournalEntryStatus,
} from '@/lib/sample-data'

const STATUS_VARIANT: Record<JournalEntryStatus, 'secondary' | 'info' | 'warning' | 'success'> = {
  DRAFT: 'secondary',
  REVIEWED: 'info',
  APPROVED: 'warning',
  FINAL: 'success',
}

const columns: ColumnDef<SampleJournalEntry>[] = [
  { accessorKey: 'number', header: 'شمارهٔ سند', cell: ({ row }) => <span className="font-mono text-sm">{row.original.number.toLocaleString('fa-IR')}</span> },
  { accessorKey: 'date', header: 'تاریخ', cell: ({ row }) => <span className="text-xs">{toJalali(row.original.date)}</span> },
  { accessorKey: 'description', header: 'شرح', cell: ({ row }) => <span className="text-sm">{row.original.description}</span> },
  {
    accessorKey: 'status',
    header: 'وضعیت',
    cell: ({ row }) => (
      <Badge variant={STATUS_VARIANT[row.original.status]} appearance="light" size="sm">
        {JOURNAL_STATUS_LABEL[row.original.status]}
      </Badge>
    ),
  },
  {
    id: 'debit',
    header: 'جمع بدهکار',
    cell: ({ row }) => <span className="font-mono text-sm">{formatToman(journalEntryTotals(row.original).debit)}</span>,
  },
  {
    id: 'credit',
    header: 'جمع بستانکار',
    cell: ({ row }) => <span className="font-mono text-sm">{formatToman(journalEntryTotals(row.original).credit)}</span>,
  },
]

export function JournalEntriesTable() {
  return (
    <div className="space-y-3">
      <SampleDataNotice expectedSprint="۲۴" />
      <SampleDataTable title="اسناد حسابداری (نمونه)" data={sampleJournalEntries} columns={columns} />
    </div>
  )
}
