'use client'

// جدا از page.tsx (سرور) چون ستون‌های DataGrid تابع cell دارند — نگاه کن به
// accounting/chart-of-accounts/components/chart-of-accounts-table.tsx برای دلیل کامل.
import { SampleDataNotice, SampleDataTable, Badge } from '@atlas/ui'
import { toJalali } from '@atlas/persian-date'
import type { ColumnDef } from '@tanstack/react-table'
import { formatMoney, RIAL_LABEL } from '@/lib/money/display'
import { sampleTaxQueue, TAX_INVOICE_STATUS_LABEL, type SampleTaxInvoice, type TaxInvoiceStatus } from '@/lib/sample-data'

const STATUS_VARIANT: Record<TaxInvoiceStatus, 'info' | 'success' | 'destructive'> = {
  SENT: 'info',
  CONFIRMED: 'success',
  ERROR: 'destructive',
}

const columns: ColumnDef<SampleTaxInvoice>[] = [
  { accessorKey: 'invoiceNumber', header: 'شمارهٔ فاکتور', cell: ({ row }) => <span className="font-mono text-sm">{row.original.invoiceNumber}</span> },
  { accessorKey: 'uniqueTaxId', header: 'شناسهٔ یکتای مالیاتی', cell: ({ row }) => <span className="font-mono text-xs">{row.original.uniqueTaxId}</span> },
  { accessorKey: 'buyer', header: 'خریدار', cell: ({ row }) => <span className="text-sm">{row.original.buyer}</span> },
  { accessorKey: 'amount', header: 'مبلغ', cell: ({ row }) => <span className="font-mono text-sm">{formatMoney(row.original.amount, { unit: 'RIAL', unitLabel: RIAL_LABEL })}</span> },
  { accessorKey: 'submittedAt', header: 'زمان ارسال', cell: ({ row }) => <span className="text-xs">{toJalali(row.original.submittedAt)}</span> },
  {
    accessorKey: 'status',
    header: 'وضعیت',
    cell: ({ row }) => (
      <div className="flex flex-col gap-1">
        <Badge variant={STATUS_VARIANT[row.original.status]} appearance="light" size="sm">
          {TAX_INVOICE_STATUS_LABEL[row.original.status]}
        </Badge>
        {row.original.errorMessage && <span className="text-[11px] text-destructive">{row.original.errorMessage}</span>}
      </div>
    ),
  },
]

export function MoadianTable() {
  return (
    <div className="space-y-3">
      <SampleDataNotice expectedSprint="۲۴" />
      <SampleDataTable title="صف ارسال مؤدیان (نمونه)" data={sampleTaxQueue} columns={columns} />
    </div>
  )
}
