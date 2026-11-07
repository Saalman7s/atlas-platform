'use client'

// جدا از page.tsx (سرور) چون ستون‌های DataGrid تابع cell دارند — نگاه کن به
// accounting/chart-of-accounts/components/chart-of-accounts-table.tsx برای دلیل کامل.
import { SampleDataNotice, SampleDataTable, StatTile } from '@atlas/ui'
import type { ColumnDef } from '@tanstack/react-table'
import { formatMoney, RIAL_LABEL } from '@/lib/money/display'
import { sampleTaxQueue, type SampleTaxInvoice } from '@/lib/sample-data'

const VAT_RATE = 0.09

interface VatRow extends SampleTaxInvoice {
  vatAmount: number
}

const rows: VatRow[] = sampleTaxQueue.map((inv) => ({ ...inv, vatAmount: Math.round(inv.amount * VAT_RATE) }))

const columns: ColumnDef<VatRow>[] = [
  { accessorKey: 'invoiceNumber', header: 'شمارهٔ فاکتور', cell: ({ row }) => <span className="font-mono text-sm">{row.original.invoiceNumber}</span> },
  { accessorKey: 'buyer', header: 'خریدار', cell: ({ row }) => <span className="text-sm">{row.original.buyer}</span> },
  { accessorKey: 'amount', header: 'مبلغ کالا', cell: ({ row }) => <span className="font-mono text-sm">{formatMoney(row.original.amount, { unit: 'RIAL', unitLabel: RIAL_LABEL })}</span> },
  { accessorKey: 'vatAmount', header: 'ارزش افزوده (٪۹)', cell: ({ row }) => <span className="font-mono text-sm">{formatMoney(row.original.vatAmount, { unit: 'RIAL', unitLabel: RIAL_LABEL })}</span> },
]

export function VatTable() {
  const totalVat = rows.reduce((sum, r) => sum + r.vatAmount, 0)

  return (
    <div className="space-y-3">
      <SampleDataNotice expectedSprint="۲۴" />
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <StatTile label="جمع ارزش افزودهٔ دوره" value={formatMoney(totalVat, { unit: 'RIAL', unitLabel: RIAL_LABEL })} tone="warning" />
        <StatTile label="نرخ استاندارد" value="٪۹" />
        <StatTile label="وضعیت اظهارنامهٔ فصلی" value="ارسال‌نشده" />
      </div>
      <SampleDataTable title="ارزش افزودهٔ فاکتورها (نمونه)" data={rows} columns={columns} />
    </div>
  )
}
