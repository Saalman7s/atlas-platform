'use client'

// Source: vendor/metronic/metronic-tailwind-react-demos/app/(protected)/user-management/users/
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
import { toJalali } from '@atlas/persian-date'
import { ListToolbar } from '@/components/common/list-toolbar'
import { useDeleteIntroduction, useIntroductionList, useUpdateIntroductionStatus } from '@/hooks/use-introductions'
import { useDebouncedSearch } from '@/hooks/use-debounced-search'
import { introductionStatusLabels, introductionStatusVariants, INTRODUCTION_STATUS_TRANSITIONS } from '@/lib/constants/introduction'
import { formatNumber } from '@/lib/utils/format'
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
import { EmptyState } from '@/components/common/empty-state'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardFooter, CardHeader, CardTable } from '@/components/ui/card'
import { DataGrid } from '@/components/ui/data-grid'
import { DataGridColumnHeader } from '@/components/ui/data-grid-column-header'
import { DataGridPagination } from '@/components/ui/data-grid-pagination'
import { DataGridTable } from '@/components/ui/data-grid-table'
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from '@/components/ui/dropdown-menu'
import { KeenIcon } from '@/components/ui/keenicons'
import { Input } from '@/components/ui/input'
import { ScrollArea, ScrollBar } from '@/components/ui/scroll-area'

interface IntroductionRow {
  id: string
  introNumber: string
  monthlyLimit: string
  usedAmount: string
  issueDate: string
  expiryDate: string
  status: string
  personnel: { id: string; firstName: string; lastName: string; personnelCode: string } | null
  supplier: { id: string; name: string; code: string } | null
  contract: { id: string; contractNumber: string; title: string } | null
  purchaseRequest: { id: string; status: string } | null
  _count: { installments: number }
}

function StatusBadge({ status }: { status: string }) {
  return <Badge variant={introductionStatusVariants[status] ?? 'secondary'}>{introductionStatusLabels[status] ?? status}</Badge>
}

export function IntroductionsTable() {
  const router = useRouter()
  const changeStatus = useUpdateIntroductionStatus()
  const deleteIntro = useDeleteIntroduction()
  const [deleteTarget, setDeleteTarget] = useState<IntroductionRow | null>(null)
  const [pagination, setPagination] = useState<PaginationState>({ pageIndex: 0, pageSize: 10 })
  const [sorting, setSorting] = useState<SortingState>([{ id: 'createdAt', desc: true }])
  const { search, debouncedSearch, setSearch } = useDebouncedSearch()
  const [status, setStatus] = useState('all')

  useEffect(() => {
    setPagination((p) => ({ ...p, pageIndex: 0 }))
  }, [debouncedSearch])

  const { data, isLoading } = useIntroductionList({
    page: pagination.pageIndex + 1,
    limit: pagination.pageSize,
    search: debouncedSearch,
    status: status !== 'all' ? status : '',
    sortBy: sorting[0]?.id ?? 'createdAt',
    sortOrder: sorting[0]?.desc ? 'desc' : 'asc',
  })

  const items: IntroductionRow[] = data?.data?.items ?? []
  const total = data?.data?.pagination?.total ?? 0

  const updateStatus = async (id: string, nextStatus: string) => {
    await changeStatus.mutateAsync({ id, status: nextStatus as 'ACTIVE' | 'USED' | 'EXPIRED' | 'CANCELLED' })
  }

  const columns = useMemo<ColumnDef<IntroductionRow>[]>(() => [
    {
      accessorKey: 'introNumber',
      id: 'introNumber',
      header: ({ column }) => <DataGridColumnHeader column={column} title="شماره معرفی‌نامه" />,
      cell: ({ row }) => (
        <Link 
          href={row.original.purchaseRequest 
            ? `/dashboard/purchase-requests/${row.original.purchaseRequest.id}` 
            : `/dashboard/introductions/${row.original.id}`
          } 
          className="font-mono text-xs font-semibold text-primary hover:underline">
          {row.original.introNumber}
        </Link>
      ),
      meta: { headerTitle: 'شماره معرفی‌نامه' },
    },
    {
      accessorKey: 'personnel',
      id: 'personnel',
      header: ({ column }) => <DataGridColumnHeader column={column} title="پرسنل" />,
      cell: ({ row }) => {
        const item = row.original.personnel
        return item ? (
          <div className="space-y-1">
            <Link href={`/dashboard/personnel/${item.id}`} className="block text-sm font-medium hover:text-primary" onClick={(e) => e.stopPropagation()}>
              {item.firstName} {item.lastName}
            </Link>
            <div className="text-xs text-muted-foreground">{item.personnelCode}</div>
          </div>
        ) : <span className="text-muted-foreground">—</span>
      },
      meta: { headerTitle: 'پرسنل' },
    },
    {
      accessorKey: 'supplier',
      id: 'supplier',
      header: ({ column }) => <DataGridColumnHeader column={column} title="تأمین‌کننده" />,
      cell: ({ row }) => row.original.supplier?.name ?? <span className="text-muted-foreground">—</span>,
      meta: { headerTitle: 'تأمین‌کننده' },
    },
    {
      accessorKey: 'monthlyLimit',
      id: 'monthlyLimit',
      header: ({ column }) => <DataGridColumnHeader column={column} title="سقف ماهانه" />,
      cell: ({ row }) => <span className="font-mono text-sm">{formatNumber(row.original.monthlyLimit)} ریال</span>,
      meta: { headerTitle: 'سقف ماهانه' },
    },
    {
      accessorKey: 'issueDate',
      id: 'issueDate',
      header: ({ column }) => <DataGridColumnHeader column={column} title="صدور" />,
      cell: ({ row }) => <span className="text-sm text-muted-foreground">{toJalali(row.original.issueDate)}</span>,
      meta: { headerTitle: 'صدور' },
    },
    {
      accessorKey: 'expiryDate',
      id: 'expiryDate',
      header: ({ column }) => <DataGridColumnHeader column={column} title="انقضا" />,
      cell: ({ row }) => <span className="text-sm text-muted-foreground">{toJalali(row.original.expiryDate)}</span>,
      meta: { headerTitle: 'انقضا' },
    },
    {
      accessorKey: 'status',
      id: 'status',
      header: ({ column }) => <DataGridColumnHeader column={column} title="وضعیت" />,
      cell: ({ row }) => <StatusBadge status={row.original.status} />,
      meta: { headerTitle: 'وضعیت' },
    },
    {
      id: 'actions',
      header: '',
      cell: ({ row }) => {
        const item = row.original
        const transitions = INTRODUCTION_STATUS_TRANSITIONS[item.status] ?? []
        return (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" mode="icon" size="sm" onClick={(e) => e.stopPropagation()} aria-label="عملیات">
                <KeenIcon icon="dots-vertical" className="text-base" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem onClick={() => {
                if (item.purchaseRequest) {
                  router.push(`/dashboard/purchase-requests/${item.purchaseRequest.id}`)
                } else {
                  router.push(`/dashboard/introductions/${item.id}`)
                }
              }}>مشاهده</DropdownMenuItem>
              {transitions.length > 0 && <DropdownMenuSeparator />}
              {transitions.map((nextStatus) => (
                <DropdownMenuItem key={nextStatus} onClick={() => updateStatus(item.id, nextStatus)}>
                  {introductionStatusLabels[nextStatus]}
                </DropdownMenuItem>
              ))}
              {item.status === 'ACTIVE' && item._count.installments === 0 && (
                <>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem className="text-destructive" onClick={() => setDeleteTarget(item)}>حذف</DropdownMenuItem>
                </>
              )}
            </DropdownMenuContent>
          </DropdownMenu>
        )
      },
    },
  ], [router])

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
      <AlertDialog open={!!deleteTarget} onOpenChange={(open) => { if (!open) setDeleteTarget(null) }}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>حذف معرفی‌نامه</AlertDialogTitle>
            <AlertDialogDescription>
              «{deleteTarget?.introNumber}» حذف شود؟ فقط معرفی‌نامه بدون خرید قابل حذف است.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deleteIntro.isPending}>انصراف</AlertDialogCancel>
            <AlertDialogAction
              disabled={deleteIntro.isPending}
              onClick={async () => {
                if (deleteTarget) await deleteIntro.mutateAsync(deleteTarget.id)
                setDeleteTarget(null)
              }}
            >
              {deleteIntro.isPending ? 'در حال حذف...' : 'حذف'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <DataGrid
        table={table}
        recordCount={total}
        isLoading={isLoading}
        onRowClick={(row) => {
          const item = items.find(i => i.id === row.id)
          if (item?.purchaseRequest) {
            router.push(`/dashboard/purchase-requests/${item.purchaseRequest.id}`)
          } else {
            router.push(`/dashboard/introductions/${row.id}`)
          }
        }}
        tableLayout={{ columnsResizable: true, columnsPinnable: true, columnsMovable: true, columnsVisibility: true }}
        tableClassNames={{ edgeCell: 'px-5' }}
      >
        <Card>
          <CardHeader className="flex-col sm:flex-row items-stretch sm:items-center py-5 gap-2.5">
            <ListToolbar
              search={search}
              onSearch={setSearch}
              searchPlaceholder="جستجو: شماره، پرسنل، کد پرسنلی، تأمین‌کننده"
              searchClassName="ps-9 w-full sm:w-72"
              filters={[
                { key: 'status', label: 'وضعیت', options: [
                  { value: 'ACTIVE', label: introductionStatusLabels['ACTIVE'] },
                  { value: 'USED', label: introductionStatusLabels['USED'] },
                  { value: 'EXPIRED', label: introductionStatusLabels['EXPIRED'] },
                  { value: 'CANCELLED', label: introductionStatusLabels['CANCELLED'] },
                ]},
              ]}
              activeFilters={{ status: status !== 'all' ? [status] : [] }}
              onFilterChange={(key, values) => {
                if (key === 'status') setStatus(values[0] ?? 'all')
                setPagination((p) => ({ ...p, pageIndex: 0 }))
              }}
            />
          </CardHeader>
          <CardTable>
            <ScrollArea>
              {!isLoading && items.length === 0 ? (
                <EmptyState title="هیچ معرفی‌نامه‌ای یافت نشد" description="اولین معرفی‌نامه را از روی درخواست تاییدشده ثبت کنید." illustration="11" actionLabel="معرفی‌نامه جدید" actionHref="/dashboard/introductions/new" />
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
