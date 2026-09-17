'use client'

// جدا از page.tsx (سرور) چون ستون‌های DataGrid تابع cell دارند — نگاه کن به
// accounting/chart-of-accounts/components/chart-of-accounts-table.tsx برای دلیل کامل.
import { SampleDataNotice, SampleDataTable, Badge } from '@atlas/ui'
import { toJalali } from '@atlas/persian-date'
import type { ColumnDef } from '@tanstack/react-table'
import { formatToman } from '@/app/(protected)/products/lib/format'
import { sampleCustomers, type SampleCustomer } from '@/lib/sample-data'

const columns: ColumnDef<SampleCustomer>[] = [
  { accessorKey: 'name', header: 'نام مشتری', cell: ({ row }) => <span className="text-sm font-medium">{row.original.name}</span> },
  { accessorKey: 'phone', header: 'تلفن', cell: ({ row }) => <span className="font-mono text-xs">{row.original.phone}</span> },
  { accessorKey: 'totalPurchases', header: 'جمع خرید', cell: ({ row }) => <span className="font-mono text-sm">{formatToman(row.original.totalPurchases)}</span> },
  {
    accessorKey: 'openBalance',
    header: 'مانده حساب',
    cell: ({ row }) =>
      row.original.openBalance > 0 ? (
        <Badge variant="warning" appearance="light" size="sm">{formatToman(row.original.openBalance)}</Badge>
      ) : (
        <Badge variant="success" appearance="light" size="sm">تسویه</Badge>
      ),
  },
  { accessorKey: 'lastPurchaseAt', header: 'آخرین خرید', cell: ({ row }) => <span className="text-xs">{toJalali(row.original.lastPurchaseAt)}</span> },
]

export function CustomersTable() {
  return (
    <div className="space-y-3">
      <SampleDataNotice expectedSprint="۲۴" />
      <SampleDataTable title="مشتریان (نمونه)" data={sampleCustomers} columns={columns} />
    </div>
  )
}
