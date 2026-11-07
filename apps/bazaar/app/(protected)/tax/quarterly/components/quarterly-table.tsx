'use client'

// جدا از page.tsx (سرور) چون ستون‌های DataGrid تابع cell دارند — نگاه کن به
// accounting/chart-of-accounts/components/chart-of-accounts-table.tsx برای دلیل کامل.
import { SampleDataNotice, SampleDataTable, Badge } from '@atlas/ui'
import { toJalali } from '@atlas/persian-date'
import type { ColumnDef } from '@tanstack/react-table'
import { formatMoney, RIAL_LABEL } from '@/lib/money/display'
import { sampleQuarterlyTransactions, type SampleQuarterlyRow } from '@/lib/sample-data'

const columns: ColumnDef<SampleQuarterlyRow>[] = [
  { accessorKey: 'party', header: 'طرف معامله', cell: ({ row }) => <span className="text-sm">{row.original.party}</span> },
  { accessorKey: 'economicCode', header: 'کد اقتصادی', cell: ({ row }) => <span className="font-mono text-xs">{row.original.economicCode}</span> },
  {
    accessorKey: 'type',
    header: 'نوع',
    cell: ({ row }) => (
      <Badge variant={row.original.type === 'خرید' ? 'secondary' : 'primary'} appearance="light" size="sm">
        {row.original.type}
      </Badge>
    ),
  },
  { accessorKey: 'amount', header: 'مبلغ', cell: ({ row }) => <span className="font-mono text-sm">{formatMoney(row.original.amount, { unit: 'RIAL', unitLabel: RIAL_LABEL })}</span> },
  { accessorKey: 'date', header: 'تاریخ', cell: ({ row }) => <span className="text-xs">{toJalali(row.original.date)}</span> },
]

export function QuarterlyTable() {
  return (
    <div className="space-y-3">
      <SampleDataNotice expectedSprint="۲۴" />
      <SampleDataTable title="معاملات فصلی (نمونه)" data={sampleQuarterlyTransactions} columns={columns} />
    </div>
  )
}
