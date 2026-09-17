'use client'

import { Tabs, TabsList, TabsTrigger, TabsContent, SampleDataTable, SampleDataNotice } from '@atlas/ui'
import type { ColumnDef } from '@tanstack/react-table'
import { formatToman } from '@/app/(protected)/products/lib/format'
import {
  sampleTrialBalance4Col,
  sampleTrialBalance6Col,
  type TrialBalanceRow4,
  type TrialBalanceRow6,
} from '@/lib/sample-data'

const columns4: ColumnDef<TrialBalanceRow4>[] = [
  { accessorKey: 'accountCode', header: 'کد حساب', cell: ({ row }) => <span className="font-mono text-sm">{row.original.accountCode}</span> },
  { accessorKey: 'accountName', header: 'نام حساب', cell: ({ row }) => <span className="text-sm">{row.original.accountName}</span> },
  { accessorKey: 'debit', header: 'جمع بدهکار', cell: ({ row }) => <span className="font-mono text-sm">{formatToman(row.original.debit)}</span> },
  { accessorKey: 'credit', header: 'جمع بستانکار', cell: ({ row }) => <span className="font-mono text-sm">{formatToman(row.original.credit)}</span> },
]

const columns6: ColumnDef<TrialBalanceRow6>[] = [
  { accessorKey: 'accountCode', header: 'کد حساب', cell: ({ row }) => <span className="font-mono text-sm">{row.original.accountCode}</span> },
  { accessorKey: 'accountName', header: 'نام حساب', cell: ({ row }) => <span className="text-sm">{row.original.accountName}</span> },
  { accessorKey: 'openingDebit', header: 'مانده اول — بد', cell: ({ row }) => <span className="font-mono text-xs">{row.original.openingDebit ? formatToman(row.original.openingDebit) : '—'}</span> },
  { accessorKey: 'openingCredit', header: 'مانده اول — بس', cell: ({ row }) => <span className="font-mono text-xs">{row.original.openingCredit ? formatToman(row.original.openingCredit) : '—'}</span> },
  { accessorKey: 'debit', header: 'گردش — بد', cell: ({ row }) => <span className="font-mono text-xs">{formatToman(row.original.debit)}</span> },
  { accessorKey: 'credit', header: 'گردش — بس', cell: ({ row }) => <span className="font-mono text-xs">{formatToman(row.original.credit)}</span> },
  { accessorKey: 'closingDebit', header: 'مانده آخر — بد', cell: ({ row }) => <span className="font-mono text-xs">{row.original.closingDebit ? formatToman(row.original.closingDebit) : '—'}</span> },
  { accessorKey: 'closingCredit', header: 'مانده آخر — بس', cell: ({ row }) => <span className="font-mono text-xs">{row.original.closingCredit ? formatToman(row.original.closingCredit) : '—'}</span> },
]

export function TrialBalanceTabs() {
  return (
    <div className="space-y-3">
      <SampleDataNotice expectedSprint="۲۴" />
      <Tabs defaultValue="four">
        <TabsList>
          <TabsTrigger value="four">تراز ۴ ستونی</TabsTrigger>
          <TabsTrigger value="six">تراز ۶ ستونی</TabsTrigger>
        </TabsList>
        <TabsContent value="four" className="pt-3">
          <SampleDataTable title="تراز آزمایشی ۴ ستونی — سطح کل (نمونه)" data={sampleTrialBalance4Col} columns={columns4} />
        </TabsContent>
        <TabsContent value="six" className="pt-3">
          <SampleDataTable title="تراز آزمایشی ۶ ستونی — سطح کل (نمونه)" data={sampleTrialBalance6Col} columns={columns6} />
        </TabsContent>
      </Tabs>
    </div>
  )
}
