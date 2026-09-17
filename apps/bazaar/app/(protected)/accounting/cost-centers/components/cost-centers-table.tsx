'use client'

// جدا از page.tsx (سرور) چون ستون‌های DataGrid تابع cell دارند — نگاه کن به
// chart-of-accounts-table.tsx برای دلیل کامل.
import { SampleDataNotice, SampleDataTable } from '@atlas/ui'
import type { ColumnDef } from '@tanstack/react-table'
import { formatToman } from '@/app/(protected)/products/lib/format'
import { sampleCostCenters, type SampleCostCenter } from '@/lib/sample-data'

const columns: ColumnDef<SampleCostCenter>[] = [
  { accessorKey: 'code', header: 'کد', cell: ({ row }) => <span className="font-mono text-sm">{row.original.code}</span> },
  { accessorKey: 'name', header: 'نام مرکز هزینه', cell: ({ row }) => <span className="text-sm">{row.original.name}</span> },
  { accessorKey: 'periodCost', header: 'هزینهٔ دورهٔ جاری', cell: ({ row }) => <span className="font-mono text-sm">{formatToman(row.original.periodCost)}</span> },
]

export function CostCentersTable() {
  return (
    <div className="space-y-3">
      <SampleDataNotice expectedSprint="۲۴" />
      <SampleDataTable title="مراکز هزینه (نمونه)" data={sampleCostCenters} columns={columns} />
    </div>
  )
}
