'use client'

import { useMemo, useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import {
  ColumnDef,
  getCoreRowModel,
  getFilteredRowModel,
  getPaginationRowModel,
  PaginationState,
  SortingState,
  useReactTable,
} from '@tanstack/react-table'
import { Search, X } from 'lucide-react'
import { useInstallmentList, useUpdateInstallmentStatus } from '@/hooks/use-installments'
import { Button } from '@/components/ui/button'
import { Card, CardFooter, CardHeader, CardTable } from '@/components/ui/card'
import { DataGrid } from '@/components/ui/data-grid'
import { DataGridColumnHeader } from '@/components/ui/data-grid-column-header'
import { DataGridPagination } from '@/components/ui/data-grid-pagination'
import { DataGridTable } from '@/components/ui/data-grid-table'
import { ScrollArea, ScrollBar } from '@/components/ui/scroll-area'
import { EmptyState } from '@/components/common/empty-state'
import { InstallmentStatusBadge } from './installment-status-badge'
import { formatNumber } from '@/lib/utils/format'
import { KeenIcon } from '@/components/ui/keenicons'

interface InstallmentRow {
  id: string
  invoiceNumber: string
  invoiceDate: string
  installmentValue: string
  paidAmount: string
  installmentCount: number
  currentMonth: number
  status: string
  personnel: { id: string; firstName: string; lastName: string; personnelCode: string } | null
  supplier: { id: string; name: string; code: string } | null
}

function PayDialog({ item, onClose }: { item: InstallmentRow; onClose: () => void }) {
  const updateStatus = useUpdateInstallmentStatus()
  async function handlePay() {
    await updateStatus.mutateAsync({ id: item.id, status: 'PAID', paidAmount: Number(item.installmentValue), paidDate: new Date().toISOString() })
    onClose()
  }
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
      <div className="bg-card rounded-xl border border-border p-6 shadow-xl max-w-sm w-full mx-4">
        <div className="flex items-center gap-3 mb-4">
          <div className="w-10 h-10 rounded-full bg-success/10 text-success flex items-center justify-center">
            <KeenIcon icon="check-circle" className="text-lg" />
          </div>
          <div>
            <h3 className="font-semibold">تایید پرداخت قسط</h3>
            <p className="text-muted-foreground text-sm">قسط {item.currentMonth} - {formatNumber(Number(item.installmentValue))} ریال</p>
          </div>
        </div>
        <p className="text-sm mb-5">آیا پرداخت این قسط را تایید می‌کنید؟</p>
        <div className="flex gap-3 justify-end">
          <Button variant="outline" size="sm" onClick={onClose} disabled={updateStatus.isPending}>انصراف</Button>
          <Button variant="primary" size="sm" onClick={handlePay} disabled={updateStatus.isPending}>
            {updateStatus.isPending ? 'در حال ثبت...' : 'تایید پرداخت'}
          </Button>
        </div>
      </div>
    </div>
  )
}

export function InstallmentsTable({ overdueOnly }: { overdueOnly?: boolean }) {
  const router = useRouter()
  const [payItem, setPayItem] = useState<InstallmentRow | null>(null)
  const [pagination, setPagination] = useState<PaginationState>({ pageIndex: 0, pageSize: 10 })
  const [sorting, setSorting] = useState<SortingState>([{ id: 'invoiceDate', desc: true }])
  const [search, setSearch] = useState('')
  const [searchQuery, setSearchQuery] = useState('')

  const { data, isLoading } = useInstallmentList({
    page: pagination.pageIndex + 1,
    limit: pagination.pageSize,
    search: searchQuery,
    overdue: overdueOnly,
  })
  const items: InstallmentRow[] = data?.data?.items ?? []
  const total = data?.data?.pagination?.total ?? 0

  const columns = useMemo<ColumnDef<InstallmentRow>[]>(() => [
    {
      accessorKey: 'personnel',
      header: ({ column }) => <DataGridColumnHeader column={column} title="پرسنل" />,
      cell: ({ row }) => {
        const p = row.original.personnel
        return p ? (
          <Link href={`/dashboard/personnel/${p.id}`} className="font-medium hover:text-primary" onClick={e => e.stopPropagation()}>
            {p.firstName} {p.lastName}
          </Link>
        ) : <span className="text-muted-foreground">-</span>
      },
    },
    {
      accessorKey: 'supplier',
      header: ({ column }) => <DataGridColumnHeader column={column} title="تامین‌کننده" />,
      cell: ({ row }) => row.original.supplier?.name ?? <span className="text-muted-foreground">-</span>,
    },
    {
      accessorKey: 'invoiceNumber',
      header: ({ column }) => <DataGridColumnHeader column={column} title="شماره فاکتور" />,
      cell: ({ row }) => <span className="font-mono text-xs">{row.original.invoiceNumber}</span>,
    },
    {
      accessorKey: 'installmentValue',
      header: ({ column }) => <DataGridColumnHeader column={column} title="مبلغ قسط (ریال)" />,
      cell: ({ row }) => <span className="font-mono">{formatNumber(Number(row.original.installmentValue))}</span>,
    },
    {
      accessorKey: 'currentMonth',
      header: ({ column }) => <DataGridColumnHeader column={column} title="پیشرفت" />,
      cell: ({ row }) => (
        <span className="text-sm text-muted-foreground">{row.original.currentMonth}/{row.original.installmentCount}</span>
      ),
    },
    {
      accessorKey: 'status',
      header: ({ column }) => <DataGridColumnHeader column={column} title="وضعیت" />,
      cell: ({ row }) => <InstallmentStatusBadge status={row.original.status} />,
    },
    {
      id: 'actions',
      header: '',
      cell: ({ row }) => {
        const item = row.original
        if (item.status !== 'PENDING' && item.status !== 'OVERDUE') return null
        return (
          <Button size="sm" variant="outline" onClick={e => { e.stopPropagation(); setPayItem(item) }}>
            <KeenIcon icon="check" className="me-1" />
            پرداخت
          </Button>
        )
      },
    },
  ], [])

  const table = useReactTable({
    data: items,
    columns,
    getCoreRowModel: getCoreRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    onPaginationChange: setPagination,
    onSortingChange: setSorting,
    manualPagination: true,
    manualSorting: true,
    manualFiltering: true,
    pageCount: Math.ceil(total / pagination.pageSize),
    state: { pagination, sorting },
  })

  return (
    <>
      {payItem && <PayDialog item={payItem} onClose={() => setPayItem(null)} />}
      <DataGrid
        table={table}
        recordCount={total}
        isLoading={isLoading}
        onRowClick={row => router.push(`/dashboard/installments/${row.id}`)}
        tableLayout={{ columnsResizable: true, columnsPinnable: true, columnsMovable: true, columnsVisibility: true }}
        tableClassNames={{ edgeCell: 'px-5' }}
      >
        <Card>
          <CardHeader className="py-4 px-5 flex flex-wrap gap-3 items-center justify-between">
            <div className="relative">
              <Search className="absolute start-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <input
                className="ps-9 pe-9 h-9 w-64 rounded-md border border-input bg-background text-sm placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-ring"
                placeholder="جستجو در اقساط..."
                value={search}
                onChange={e => setSearch(e.target.value)}
                onKeyDown={e => { if (e.key === 'Enter') { setSearchQuery(search); setPagination(p => ({ ...p, pageIndex: 0 })) } }}
              />
              {search && (
                <button className="absolute end-3 top-1/2 -translate-y-1/2" onClick={() => { setSearch(''); setSearchQuery('') }}>
                  <X className="h-4 w-4 text-muted-foreground" />
                </button>
              )}
            </div>
          </CardHeader>
          <CardTable>
            <ScrollArea>
              {!isLoading && items.length === 0 ? (
                <EmptyState title="هیچ قسطی یافت نشد" description="پس از ثبت معرفی‌نامه، اقساط به صورت خودکار ایجاد می‌شوند" illustration="1" />
              ) : (
                <DataGridTable />
              )}
              <ScrollBar orientation="horizontal" />
            </ScrollArea>
          </CardTable>
          <CardFooter><DataGridPagination /></CardFooter>
        </Card>
      </DataGrid>
    </>
  )
}
