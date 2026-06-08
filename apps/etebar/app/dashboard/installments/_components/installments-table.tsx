'use client'

import { useMemo, useState, useEffect } from 'react'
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
import { ListToolbar } from '@/components/common/list-toolbar'
import { useInstallmentList, useUpdateInstallmentStatus } from '@/hooks/use-installments'
import { useDebouncedSearch } from '@/hooks/use-debounced-search'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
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
import { Input } from '@/components/ui/input'
import { getCurrentMonthPayment } from '@/lib/utils/purchase-calc'

interface InstallmentRow {
  id: string
  invoiceNumber: string
  invoiceDate: string
  installmentValue: string
  monthAmount: string
  paidAmount: string
  installmentCount: number
  currentMonth: number
  status: string
  personnel: { id: string; firstName: string; lastName: string; personnelCode: string } | null
  supplier: { id: string; name: string; code: string } | null
}


export function InstallmentsTable({ overdueOnly }: { overdueOnly?: boolean }) {
  const router = useRouter()
  const updateStatus = useUpdateInstallmentStatus()
  const [payItem, setPayItem] = useState<InstallmentRow | null>(null)
  const [pagination, setPagination] = useState<PaginationState>({ pageIndex: 0, pageSize: 10 })
  const [sorting, setSorting] = useState<SortingState>([{ id: 'invoiceDate', desc: true }])
  const { search, debouncedSearch, setSearch } = useDebouncedSearch()

  useEffect(() => {
    setPagination((p) => ({ ...p, pageIndex: 0 }))
  }, [debouncedSearch])

  const { data, isLoading } = useInstallmentList({
    page: pagination.pageIndex + 1,
    limit: pagination.pageSize,
    search: debouncedSearch,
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
      meta: { headerTitle: 'پرسنل' },
    },
    {
      accessorKey: 'supplier',
      header: ({ column }) => <DataGridColumnHeader column={column} title="تامین‌کننده" />,
      cell: ({ row }) => row.original.supplier?.name ?? <span className="text-muted-foreground">-</span>,
      meta: { headerTitle: 'تامین‌کننده' },
    },
    {
      accessorKey: 'invoiceNumber',
      header: ({ column }) => <DataGridColumnHeader column={column} title="شماره فاکتور" />,
      cell: ({ row }) => <span className="font-mono text-xs">{row.original.invoiceNumber}</span>,
      meta: { headerTitle: 'شماره فاکتور' },
    },
    {
      accessorKey: 'installmentValue',
      header: ({ column }) => <DataGridColumnHeader column={column} title="مبلغ این ماه (ریال)" />,
      cell: ({ row }) => {
        const { status, currentMonth, installmentCount } = row.original
        // اگر قسط تمام شده، مبلغ این ماه صفر است
        if (status === 'PAID' && currentMonth > installmentCount) {
          return <span className="font-mono">0</span>
        }
        const payment = getCurrentMonthPayment(
          Number(row.original.installmentValue),
          Number(row.original.monthAmount),
          currentMonth
        )
        return <span className="font-mono">{formatNumber(payment)}</span>
      },
      meta: { headerTitle: 'مبلغ این ماه' },
    },
    {
      accessorKey: 'currentMonth',
      header: ({ column }) => <DataGridColumnHeader column={column} title="پیشرفت" />,
      cell: ({ row }) => {
        const { currentMonth, installmentCount, status } = row.original
        if (status === 'PAID' && currentMonth > installmentCount) {
          return <span className="text-sm font-medium text-success">اتمام پرداخت</span>
        }
        return (
          <span className="text-sm text-muted-foreground">{Math.min(currentMonth, installmentCount)}/{installmentCount}</span>
        )
      },
      meta: { headerTitle: 'پیشرفت' },
    },
    {
      accessorKey: 'status',
      header: ({ column }) => <DataGridColumnHeader column={column} title="وضعیت" />,
      cell: ({ row }) => <InstallmentStatusBadge status={row.original.status} />,
      meta: { headerTitle: 'وضعیت' },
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

  // محاسبه مبلغ قابل پرداخت برای dialog
  const paymentAmount = payItem ? getCurrentMonthPayment(
    Number(payItem.installmentValue),
    Number(payItem.monthAmount),
    payItem.currentMonth
  ) : 0

  return (
    <>
      <AlertDialog open={!!payItem} onOpenChange={(open) => { if (!open) setPayItem(null) }}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>تایید پرداخت قسط</AlertDialogTitle>
            <AlertDialogDescription>
              قسط {payItem?.currentMonth} — {formatNumber(paymentAmount)} ریال پرداخت شود؟
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={updateStatus.isPending}>انصراف</AlertDialogCancel>
            <AlertDialogAction
              disabled={updateStatus.isPending}
              onClick={async () => {
                if (payItem) await updateStatus.mutateAsync({ id: payItem.id, paidAmount: paymentAmount })
                setPayItem(null)
              }}
            >
              {updateStatus.isPending ? 'در حال ثبت...' : 'تایید پرداخت'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <DataGrid
        table={table}
        recordCount={total}
        isLoading={isLoading}
        onRowClick={row => router.push(`/dashboard/installments/${row.id}`)}
        tableLayout={{ columnsResizable: true, columnsPinnable: true, columnsMovable: true, columnsVisibility: true }}
        tableClassNames={{ edgeCell: 'px-5' }}
      >
        <Card>
          <CardHeader className="flex-col sm:flex-row items-stretch sm:items-center py-5 gap-2.5">
            <ListToolbar
              search={search}
              onSearch={setSearch}
              searchPlaceholder="جستجو: نام پرسنل، شماره فاکتور، کد PXD..."
              searchClassName="ps-9 w-full sm:w-64"
            />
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
