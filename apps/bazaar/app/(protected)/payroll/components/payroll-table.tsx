'use client'

// جدا از page.tsx (سرور) چون ستون‌های DataGrid تابع cell دارند — نگاه کن به
// accounting/chart-of-accounts/components/chart-of-accounts-table.tsx برای دلیل کامل.
import { SampleDataNotice, SampleDataTable } from '@atlas/ui'
import type { ColumnDef } from '@tanstack/react-table'
import { formatToman } from '@/app/(protected)/products/lib/format'
import { samplePayroll, type SamplePayslip } from '@/lib/sample-data'

interface PayrollRow extends SamplePayslip {
  netPay: number
}

const rows: PayrollRow[] = samplePayroll.map((p) => ({
  ...p,
  netPay: p.base + p.bonus - p.insuranceDeduction - p.taxDeduction,
}))

const columns: ColumnDef<PayrollRow>[] = [
  { accessorKey: 'name', header: 'نام', cell: ({ row }) => <span className="text-sm">{row.original.name}</span> },
  { accessorKey: 'role', header: 'سمت', cell: ({ row }) => <span className="text-xs text-muted-foreground">{row.original.role}</span> },
  { accessorKey: 'base', header: 'حقوق پایه', cell: ({ row }) => <span className="font-mono text-sm">{formatToman(row.original.base)}</span> },
  { accessorKey: 'bonus', header: 'مزایا', cell: ({ row }) => <span className="font-mono text-sm">{formatToman(row.original.bonus)}</span> },
  { accessorKey: 'insuranceDeduction', header: 'کسر بیمه', cell: ({ row }) => <span className="font-mono text-sm">{formatToman(row.original.insuranceDeduction)}</span> },
  { accessorKey: 'taxDeduction', header: 'کسر مالیات', cell: ({ row }) => <span className="font-mono text-sm">{formatToman(row.original.taxDeduction)}</span> },
  { accessorKey: 'netPay', header: 'خالص پرداختی', cell: ({ row }) => <span className="font-mono text-sm font-medium">{formatToman(row.original.netPay)}</span> },
]

export function PayrollTable() {
  return (
    <div className="space-y-3">
      <SampleDataNotice expectedSprint="۲۴" />
      <SampleDataTable title="فیش حقوقی شهریور ۱۴۰۵ (نمونه)" data={rows} columns={columns} />
    </div>
  )
}
