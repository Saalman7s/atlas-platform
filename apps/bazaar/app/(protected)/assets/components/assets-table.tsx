'use client'

// جدا از page.tsx (سرور) چون ستون‌های DataGrid تابع cell دارند — نگاه کن به
// accounting/chart-of-accounts/components/chart-of-accounts-table.tsx برای دلیل کامل.
import { SampleDataNotice, SampleDataTable, Badge } from '@atlas/ui'
import { toJalali } from '@atlas/persian-date'
import type { ColumnDef } from '@tanstack/react-table'
import { formatToman } from '@/app/(protected)/products/lib/format'
import { sampleFixedAssets, type SampleFixedAsset } from '@/lib/sample-data'

const columns: ColumnDef<SampleFixedAsset>[] = [
  { accessorKey: 'name', header: 'نام دارایی', cell: ({ row }) => <span className="text-sm">{row.original.name}</span> },
  { accessorKey: 'group', header: 'گروه', cell: ({ row }) => <Badge variant="secondary" appearance="light" size="sm">{row.original.group}</Badge> },
  { accessorKey: 'purchaseDate', header: 'تاریخ خرید', cell: ({ row }) => <span className="text-xs">{toJalali(row.original.purchaseDate)}</span> },
  { accessorKey: 'cost', header: 'بهای تمام‌شده', cell: ({ row }) => <span className="font-mono text-sm">{formatToman(row.original.cost)}</span> },
  { accessorKey: 'method', header: 'روش استهلاک', cell: ({ row }) => <span className="text-xs">{row.original.method}</span> },
  { accessorKey: 'monthlyDepreciation', header: 'استهلاک ماهانه', cell: ({ row }) => <span className="font-mono text-sm">{formatToman(row.original.monthlyDepreciation)}</span> },
  { accessorKey: 'bookValue', header: 'ارزش دفتری فعلی', cell: ({ row }) => <span className="font-mono text-sm font-medium">{formatToman(row.original.bookValue)}</span> },
]

export function AssetsTable() {
  return (
    <div className="space-y-3">
      <SampleDataNotice expectedSprint="۲۴" />
      <SampleDataTable title="کارت دارایی ثابت (نمونه)" data={sampleFixedAssets} columns={columns} />
    </div>
  )
}
