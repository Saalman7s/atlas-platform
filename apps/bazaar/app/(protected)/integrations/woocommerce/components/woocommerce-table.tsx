'use client'

// جدا از page.tsx (سرور) چون ستون‌های DataGrid تابع cell دارند — نگاه کن به
// accounting/chart-of-accounts/components/chart-of-accounts-table.tsx برای دلیل کامل.
import { SampleDataNotice, SampleDataTable, Badge } from '@atlas/ui'
import { toJalali } from '@atlas/persian-date'
import type { ColumnDef } from '@tanstack/react-table'
import { sampleWooCommerceSyncLog, type SampleSyncLogRow } from '@/lib/sample-data'

const columns: ColumnDef<SampleSyncLogRow>[] = [
  { accessorKey: 'at', header: 'زمان', cell: ({ row }) => <span className="text-xs">{toJalali(row.original.at)}</span> },
  { accessorKey: 'direction', header: 'جهت همگام‌سازی', cell: ({ row }) => <span className="text-sm">{row.original.direction}</span> },
  { accessorKey: 'entity', header: 'مورد', cell: ({ row }) => <span className="text-sm">{row.original.entity}</span> },
  {
    accessorKey: 'status',
    header: 'وضعیت',
    cell: ({ row }) => (
      <Badge variant={row.original.status === 'OK' ? 'success' : 'destructive'} appearance="light" size="sm">
        {row.original.status === 'OK' ? 'موفق' : 'خطا'}
      </Badge>
    ),
  },
  { accessorKey: 'message', header: 'پیام', cell: ({ row }) => <span className="text-xs text-muted-foreground">{row.original.message}</span> },
]

export function WooCommerceTable() {
  return (
    <div className="space-y-3">
      <SampleDataNotice expectedSprint="۲۴" />
      <SampleDataTable title="لاگ همگام‌سازی (نمونه)" data={sampleWooCommerceSyncLog} columns={columns} />
    </div>
  )
}
