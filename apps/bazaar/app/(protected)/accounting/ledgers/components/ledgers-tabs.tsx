'use client'

// سه دفتر جدا (بخش ۲-۲ سند) روی یک نمونه‌داده مشترک — روزنامه خام است، کل/معین تجمیع‌شده.
import { Tabs, TabsList, TabsTrigger, TabsContent, SampleDataTable, SampleDataNotice } from '@atlas/ui'
import { toJalali } from '@atlas/persian-date'
import type { ColumnDef } from '@tanstack/react-table'
import { formatToman } from '@/app/(protected)/products/lib/format'
import { sampleJournalBook, buildLedger, type SampleJournalRow, type SampleLedgerRow } from '@/lib/sample-data'

const journalColumns: ColumnDef<SampleJournalRow>[] = [
  { accessorKey: 'entryNumber', header: 'شمارهٔ سند', cell: ({ row }) => <span className="font-mono text-sm">{row.original.entryNumber.toLocaleString('fa-IR')}</span> },
  { accessorKey: 'date', header: 'تاریخ', cell: ({ row }) => <span className="text-xs">{toJalali(row.original.date)}</span> },
  { accessorKey: 'accountCode', header: 'کد حساب', cell: ({ row }) => <span className="font-mono text-xs">{row.original.accountCode}</span> },
  { accessorKey: 'accountName', header: 'نام حساب', cell: ({ row }) => <span className="text-sm">{row.original.accountName}</span> },
  { accessorKey: 'debit', header: 'بدهکار', cell: ({ row }) => <span className="font-mono text-sm">{row.original.debit ? formatToman(row.original.debit) : '—'}</span> },
  { accessorKey: 'credit', header: 'بستانکار', cell: ({ row }) => <span className="font-mono text-sm">{row.original.credit ? formatToman(row.original.credit) : '—'}</span> },
]

const ledgerColumns: ColumnDef<SampleLedgerRow>[] = [
  { accessorKey: 'accountCode', header: 'کد حساب', cell: ({ row }) => <span className="font-mono text-sm">{row.original.accountCode}</span> },
  { accessorKey: 'accountName', header: 'نام حساب', cell: ({ row }) => <span className="text-sm">{row.original.accountName}</span> },
  { accessorKey: 'debit', header: 'جمع بدهکار', cell: ({ row }) => <span className="font-mono text-sm">{formatToman(row.original.debit)}</span> },
  { accessorKey: 'credit', header: 'جمع بستانکار', cell: ({ row }) => <span className="font-mono text-sm">{formatToman(row.original.credit)}</span> },
  {
    accessorKey: 'balance',
    header: 'مانده',
    cell: ({ row }) => (
      <span className="font-mono text-sm">{formatToman(Math.abs(row.original.balance))} {row.original.balance >= 0 ? '(بد)' : '(بس)'}</span>
    ),
  },
]

export function LedgersTabs() {
  const kolRows = buildLedger('kol')
  const moinRows = buildLedger('moin')

  return (
    <div className="space-y-3">
      <SampleDataNotice expectedSprint="۲۴" />
      <Tabs defaultValue="journal">
        <TabsList>
          <TabsTrigger value="journal">دفتر روزنامه</TabsTrigger>
          <TabsTrigger value="kol">دفتر کل</TabsTrigger>
          <TabsTrigger value="moin">دفتر معین</TabsTrigger>
        </TabsList>
        <TabsContent value="journal" className="pt-3">
          <SampleDataTable title="دفتر روزنامه (نمونه)" data={sampleJournalBook} columns={journalColumns} />
        </TabsContent>
        <TabsContent value="kol" className="pt-3">
          <SampleDataTable title="دفتر کل (نمونه)" data={kolRows} columns={ledgerColumns} />
        </TabsContent>
        <TabsContent value="moin" className="pt-3">
          <SampleDataTable title="دفتر معین (نمونه)" data={moinRows} columns={ledgerColumns} />
        </TabsContent>
      </Tabs>
    </div>
  )
}
