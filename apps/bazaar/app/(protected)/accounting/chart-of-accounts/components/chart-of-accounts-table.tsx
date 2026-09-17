'use client'

// جدا از page.tsx (سرور) چون ستون‌های DataGrid تابع cell دارند — تابع از سرور به
// کلاینت به‌عنوان prop سریالایز نمی‌شود (خطای Next.js: «Functions cannot be passed…»).
import { SampleDataNotice, SampleDataTable, Badge } from '@atlas/ui'
import type { ColumnDef } from '@tanstack/react-table'
import { sampleChartOfAccounts, type SampleAccount, type AccountLevel } from '@/lib/sample-data'

const LEVEL_LABEL: Record<AccountLevel, string> = {
  group: 'گروه',
  kol: 'کل',
  moin: 'معین',
  tafsili: 'تفصیلی',
}

const columns: ColumnDef<SampleAccount>[] = [
  { accessorKey: 'code', header: 'کد', cell: ({ row }) => <span className="font-mono text-sm">{row.original.code}</span> },
  {
    accessorKey: 'name',
    header: 'نام حساب',
    cell: ({ row }) => (
      <span className="text-sm" style={{ paddingInlineStart: `${(row.original.level === 'kol' ? 1 : row.original.level === 'moin' ? 2 : row.original.level === 'tafsili' ? 3 : 0) * 16}px` }}>
        {row.original.name}
      </span>
    ),
  },
  {
    accessorKey: 'level',
    header: 'سطح',
    cell: ({ row }) => <Badge variant="secondary" appearance="light" size="sm">{LEVEL_LABEL[row.original.level]}</Badge>,
  },
  {
    accessorKey: 'nature',
    header: 'ماهیت',
    cell: ({ row }) => (
      <Badge variant={row.original.nature === 'debit' ? 'primary' : 'warning'} appearance="light" size="sm">
        {row.original.nature === 'debit' ? 'بدهکار' : 'بستانکار'}
      </Badge>
    ),
  },
]

export function ChartOfAccountsTable() {
  return (
    <div className="space-y-3">
      <SampleDataNotice expectedSprint="۲۴" />
      <SampleDataTable title="درخت سرفصل حساب‌ها (نمونه)" data={sampleChartOfAccounts} columns={columns} />
    </div>
  )
}
