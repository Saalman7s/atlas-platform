'use client'

// جدا از page.tsx (سرور) چون ستون‌های DataGrid تابع cell دارند — نگاه کن به
// accounting/chart-of-accounts/components/chart-of-accounts-table.tsx برای دلیل کامل.
import { SampleDataNotice, SampleDataTable } from '@atlas/ui'
import type { ColumnDef } from '@tanstack/react-table'
import { formatMoney, RIAL_LABEL } from '@/lib/money/display'
import { buildLedger, type SampleLedgerRow } from '@/lib/sample-data'

const columns: ColumnDef<SampleLedgerRow>[] = [
  { accessorKey: 'accountName', header: 'حساب', cell: ({ row }) => <span className="text-sm">{row.original.accountName}</span> },
  { accessorKey: 'debit', header: 'جمع واریز', cell: ({ row }) => <span className="font-mono text-sm">{formatMoney(row.original.debit, { unit: 'RIAL', unitLabel: RIAL_LABEL })}</span> },
  { accessorKey: 'credit', header: 'جمع برداشت', cell: ({ row }) => <span className="font-mono text-sm">{formatMoney(row.original.credit, { unit: 'RIAL', unitLabel: RIAL_LABEL })}</span> },
  { accessorKey: 'balance', header: 'مانده', cell: ({ row }) => <span className="font-mono text-sm font-medium">{formatMoney(row.original.balance, { unit: 'RIAL', unitLabel: RIAL_LABEL })}</span> },
]

export function CashBankTable() {
  const rows = buildLedger('tafsili').filter((r) => r.accountCode.startsWith('۱۱'))
  return (
    <div className="space-y-3">
      <SampleDataNotice expectedSprint="۲۴" />
      <SampleDataTable title="مانده صندوق و بانک (نمونه)" data={rows} columns={columns} />
    </div>
  )
}
