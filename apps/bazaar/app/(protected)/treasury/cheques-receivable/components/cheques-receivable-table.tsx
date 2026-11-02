'use client'

// جدا از page.tsx (سرور) چون ستون‌های DataGrid تابع cell دارند — نگاه کن به
// accounting/chart-of-accounts/components/chart-of-accounts-table.tsx برای دلیل کامل.
import { SampleDataNotice, SampleDataTable, Badge } from '@atlas/ui'
import { toJalali } from '@atlas/persian-date'
import type { ColumnDef } from '@tanstack/react-table'
import { formatMoney, RIAL_LABEL } from '@/lib/money/display'
import { sampleChequesReceivable, CHEQUE_STATUS_LABEL, type SampleCheque, type ChequeStatus } from '@/lib/sample-data'

const STATUS_VARIANT: Partial<Record<ChequeStatus, 'secondary' | 'info' | 'success' | 'destructive'>> = {
  ON_HAND: 'secondary',
  IN_COLLECTION: 'info',
  CLEARED: 'success',
  BOUNCED: 'destructive',
}

const columns: ColumnDef<SampleCheque>[] = [
  { accessorKey: 'number', header: 'شمارهٔ چک', cell: ({ row }) => <span className="font-mono text-sm">{row.original.number}</span> },
  { accessorKey: 'party', header: 'طرف حساب', cell: ({ row }) => <span className="text-sm">{row.original.party}</span> },
  { accessorKey: 'bank', header: 'بانک', cell: ({ row }) => <span className="text-sm">{row.original.bank}</span> },
  { accessorKey: 'amount', header: 'مبلغ', cell: ({ row }) => <span className="font-mono text-sm">{formatMoney(row.original.amount, { unit: 'RIAL', unitLabel: RIAL_LABEL })}</span> },
  { accessorKey: 'dueDate', header: 'سررسید', cell: ({ row }) => <span className="text-xs">{toJalali(row.original.dueDate)}</span> },
  {
    accessorKey: 'status',
    header: 'وضعیت',
    cell: ({ row }) => (
      <Badge variant={STATUS_VARIANT[row.original.status] ?? 'secondary'} appearance="light" size="sm">
        {CHEQUE_STATUS_LABEL[row.original.status]}
      </Badge>
    ),
  },
]

export function ChequesReceivableTable() {
  return (
    <div className="space-y-3">
      <SampleDataNotice expectedSprint="۲۴" />
      <SampleDataTable title="چک‌های دریافتنی (نمونه)" data={sampleChequesReceivable} columns={columns} />
    </div>
  )
}
