// Source: vendor/metronic/metronic-tailwind-react-demos/app/(protected)/user-management/users/components/user-list.tsx
'use client'

import { useMemo, useState } from 'react'
import { useRouter } from 'next/navigation'
import { useQuery } from '@tanstack/react-query'
import {
  ColumnDef,
  getCoreRowModel,
  getFilteredRowModel,
  getPaginationRowModel,
  PaginationState,
  SortingState,
  useReactTable,
} from '@tanstack/react-table'
import { Search, X, Plus, EllipsisVertical } from 'lucide-react'
import { Badge, Button, Card, CardFooter, CardHeader, CardHeading, CardTable, CardToolbar, DataGrid, DataGridColumnHeader, DataGridPagination, DataGridTable, DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger, Input, ScrollArea, ScrollBar, Select, SelectContent, SelectItem, SelectTrigger, SelectValue, Skeleton } from '@atlas/ui'
import { KeenIcon } from '@/components/ui/keen-icon'
import { ImportPayrollSheet } from './import-payroll-sheet'
import { toast } from 'sonner'

import type { BadgeProps } from '@atlas/ui'

interface MonthlyPayroll {
  id: string
  month: number
  year: number
  workDays: number
  status: string
  createdAt: string
  contract: {
    id: string
    name: string
    city: string
  }
  _count: {
    payrollItems: number
  }
}

const monthNames = [
  'فروردین', 'اردیبهشت', 'خرداد', 'تیر', 'مرداد', 'شهریور',
  'مهر', 'آبان', 'آذر', 'دی', 'بهمن', 'اسفند'
]

const statusConfig: Record<string, { label: string; variant: BadgeProps['variant'] }> = {
  draft: { label: 'پیش‌نویس', variant: 'warning' as const },
  finalized: { label: 'نهایی شده', variant: 'info' as const },
  paid: { label: 'پرداخت شده', variant: 'success' as const },
}

interface MonthlyPayrollListProps {
  contractId?: string
  hideImportButton?: boolean
}

const MonthlyPayrollList = ({ contractId, hideImportButton = false }: MonthlyPayrollListProps) => {
  const router = useRouter()
  const [pagination, setPagination] = useState<PaginationState>({
    pageIndex: 0,
    pageSize: 10,
  })
  const [sheetOpen, setSheetOpen] = useState(false)
  const [sorting, setSorting] = useState<SortingState>([
    { id: 'createdAt', desc: true },
  ])
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedStatus, setSelectedStatus] = useState<string | null>('all')

  // Fetch monthly payrolls from the server API
  const fetchPayrolls = async ({ pageIndex, pageSize, sorting, searchQuery, selectedStatus, contractId }: {
    pageIndex: number
    pageSize: number
    sorting: SortingState
    searchQuery: string
    selectedStatus: string | null
    contractId?: string
  }) => {
    const sortField = sorting?.[0]?.id || ''
    const sortDirection = sorting?.[0]?.desc ? 'desc' : 'asc'

    const params = new URLSearchParams({
      page: String(pageIndex + 1),
      limit: String(pageSize),
      ...(sortField ? { sort: sortField, dir: sortDirection } : {}),
      ...(searchQuery ? { query: searchQuery } : {}),
      ...(selectedStatus && selectedStatus !== 'all'
        ? { status: selectedStatus }
        : {}),
      ...(contractId ? { contractId } : {}),
    })

    const response = await fetch(`/api/monthly-payroll?${params.toString()}`)

    if (!response.ok) {
      throw new Error('خطا در دریافت اطلاعات')
    }

    return response.json()
  }

  // Payrolls query
  const { data, isLoading } = useQuery({
    queryKey: [
      'monthly-payrolls',
      pagination,
      sorting,
      searchQuery,
      selectedStatus,
      contractId,
    ],
    queryFn: () =>
      fetchPayrolls({
        pageIndex: pagination.pageIndex,
        pageSize: pagination.pageSize,
        sorting,
        searchQuery,
        selectedStatus,
        contractId,
      }),
    staleTime: Infinity,
    gcTime: 1000 * 60 * 60, // 60 minutes
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
    retry: 1,
  })

  const handleStatusSelection = (status: string) => {
    setSelectedStatus(status)
    setPagination({ ...pagination, pageIndex: 0 })
  }

  const handleRowClick = (row: MonthlyPayroll) => {
    router.push(`/dashboard/monthly-payroll/${row.id}`)
  }

  async function handleDelete(id: string) {
    try {
      const response = await fetch(`/api/monthly-payroll/${id}`, { method: 'DELETE' })
      if (!response.ok) throw new Error('خطا در حذف')
      toast.success('حقوق ماهانه با موفقیت حذف شد')
      setPagination({ ...pagination, pageIndex: 0 })
    } catch (error) {
      toast.error('خطا در حذف حقوق ماهانه')
    }
  }

  const columns = useMemo<ColumnDef<MonthlyPayroll>[]>(
    () => {
      const baseColumns: ColumnDef<MonthlyPayroll>[] = [
      {
        accessorKey: 'month',
        id: 'month',
        header: ({ column }) => (
          <DataGridColumnHeader
            title="ماه و سال"
            visibility={true}
            column={column}
          />
        ),
        cell: ({ row }) => {
          const payroll = row.original
          return (
            <div className="flex items-center gap-3">
              <div className="flex items-center justify-center size-10 rounded-lg bg-primary/10">
                <KeenIcon icon="calendar" className="size-5 text-primary" />
              </div>
              <div className="space-y-px">
                <div className="font-medium text-sm">
                  {monthNames[payroll.month - 1]} {payroll.year}
                </div>
                <div className="text-muted-foreground text-xs">
                  {payroll.workDays} روز کاری
                </div>
              </div>
            </div>
          )
        },
        size: 200,
        meta: {
          headerTitle: 'ماه و سال',
          skeleton: (
            <div className="flex items-center gap-3">
              <Skeleton className="size-10 rounded-lg" />
              <div className="space-y-1">
                <Skeleton className="h-4 w-32" />
                <Skeleton className="h-3 w-20" />
              </div>
            </div>
          ),
        },
        enableSorting: true,
        enableHiding: false,
      },
      ]
      
      if (!contractId) {
        baseColumns.push({
        accessorKey: 'contract',
        id: 'contract',
        header: ({ column }) => (
          <DataGridColumnHeader
            title="پیمان"
            visibility={true}
            column={column}
          />
        ),
        cell: ({ row }) => {
          const payroll = row.original
          return (
            <div className="space-y-px">
              <div className="font-medium text-sm">{payroll.contract.name}</div>
              <div className="text-muted-foreground text-xs flex items-center gap-1">
                <KeenIcon icon="geolocation" className="size-3" />
                {payroll.contract.city}
              </div>
            </div>
          )
        },
        size: 250,
        meta: {
          headerTitle: 'پیمان',
          skeleton: (
            <div className="space-y-1">
              <Skeleton className="h-4 w-40" />
              <Skeleton className="h-3 w-24" />
            </div>
          ),
        },
        enableSorting: false,
        enableHiding: true,
        })
      }
      
      baseColumns.push(
        {
        accessorKey: '_count',
        id: 'personnelCount',
        header: ({ column }) => (
          <DataGridColumnHeader
            title="تعداد پرسنل"
            visibility={true}
            column={column}
          />
        ),
        cell: ({ row }) => {
          const payroll = row.original
          return (
            <div className="flex items-center gap-1.5">
              <KeenIcon icon="people" className="size-4 text-muted-foreground" />
              <span className="font-medium">{payroll._count.payrollItems} نفر</span>
            </div>
          )
        },
        size: 150,
        meta: {
          headerTitle: 'تعداد پرسنل',
          skeleton: <Skeleton className="h-4 w-16" />,
        },
        enableSorting: false,
        enableHiding: true,
      },
      {
        accessorKey: 'status',
        id: 'status',
        header: ({ column }) => (
          <DataGridColumnHeader
            title="وضعیت"
            visibility={true}
            column={column}
          />
        ),
        cell: ({ row }) => {
          const payroll = row.original
          const config = statusConfig[payroll.status] || { label: payroll.status, variant: 'secondary' as const }
          return (
            <Badge variant={config.variant} appearance="light" size="sm">
              {config.label}
            </Badge>
          )
        },
        size: 120,
        meta: {
          headerTitle: 'وضعیت',
          skeleton: <Skeleton className="h-5 w-20" />,
        },
        enableSorting: true,
        enableHiding: true,
      },
      {
        id: 'actions',
        header: '',
        cell: ({ row }) => (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" mode="icon" size="sm" aria-label="عملیات">
                <EllipsisVertical className="size-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="min-w-36">
              <DropdownMenuItem onClick={() => router.push(`/dashboard/monthly-payroll/${row.original.id}`)}>
                مشاهده جزئیات
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => window.location.href = `/api/monthly-payroll/${row.original.id}/export`}>
                دانلود اکسل
              </DropdownMenuItem>
              {row.original.status === 'draft' && (
                <>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onClick={() => handleDelete(row.original.id)} className="text-destructive">
                    حذف
                  </DropdownMenuItem>
                </>
              )}
            </DropdownMenuContent>
          </DropdownMenu>
        ),
        size: 60,
        enableSorting: false,
        enableHiding: false,
        }
      )
      
      return baseColumns
    },
    [router, pagination, contractId]
  )

  const table = useReactTable({
    data: data?.data || [],
    columns,
    pageCount: data?.totalPages ?? -1,
    state: {
      pagination,
      sorting,
    },
    onPaginationChange: setPagination,
    onSortingChange: setSorting,
    getCoreRowModel: getCoreRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    manualPagination: true,
    manualSorting: true,
  })

  return (
    <>
      <DataGrid 
        table={table} 
        recordCount={data?.total || 0} 
        isLoading={isLoading}
        onRowClick={handleRowClick}
        tableLayout={{ columnsResizable: true, columnsPinnable: true, columnsMovable: true, columnsVisibility: true }}
        tableClassNames={{ edgeCell: 'px-5' }}
      >
        <Card>
          <CardHeader>
            <CardHeading>
              <span className="text-base font-semibold">لیست حقوق ماهانه</span>
            </CardHeading>
            <CardToolbar>
            <div className="relative flex-1 min-w-64">
              <Search className="absolute start-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
              <Input
                placeholder="جستجو..."
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value)
                  setPagination({ ...pagination, pageIndex: 0 })
                }}
                className="ps-9 pe-9"
              />
              {searchQuery && (
                <Button
                  variant="ghost"
                  size="icon"
                  className="absolute end-1 top-1/2 -translate-y-1/2 size-7"
                  onClick={() => {
                    setSearchQuery('')
                    setPagination({ ...pagination, pageIndex: 0 })
                  }}
                >
                  <X className="size-4" />
                </Button>
              )}
            </div>
            <div className="flex items-center gap-2.5">
              <Select
                value={selectedStatus || 'all'}
                onValueChange={handleStatusSelection}
              >
                <SelectTrigger className="w-40">
                  <SelectValue placeholder="وضعیت" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">همه</SelectItem>
                  <SelectItem value="draft">پیش‌نویس</SelectItem>
                  <SelectItem value="finalized">نهایی شده</SelectItem>
                  <SelectItem value="paid">پرداخت شده</SelectItem>
                </SelectContent>
              </Select>
              {!hideImportButton && (
                <Button variant="primary" onClick={() => setSheetOpen(true)}>
                  <Plus />
                  ایجاد حقوق ماهانه
                </Button>
              )}
            </div>
            </CardToolbar>
          </CardHeader>
          <CardTable>
            <ScrollArea className="h-full">
              <DataGridTable />
              <ScrollBar orientation="horizontal" />
            </ScrollArea>
          </CardTable>
          <CardFooter>
            <DataGridPagination />
          </CardFooter>
        </Card>
      </DataGrid>
      <ImportPayrollSheet open={sheetOpen} onOpenChange={setSheetOpen} />
    </>
  )
}

export default MonthlyPayrollList
