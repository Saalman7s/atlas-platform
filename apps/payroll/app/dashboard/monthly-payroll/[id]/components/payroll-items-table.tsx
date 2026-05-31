// Source: vendor/metronic/metronic-tailwind-react-demos/app/(protected)/network/user-table/saas-users/
'use client'

import { useMemo, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { useRouter } from 'next/navigation'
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
import { Badge, Button, Card, CardContent, CardFooter, CardHeader, CardHeading, CardTable, CardToolbar, DataGrid, DataGridColumnHeader, DataGridPagination, DataGridTable, Input, ScrollArea, ScrollBar, Skeleton } from '@atlas/ui'

interface PayrollItem {
  id: string
  workDays: number
  imageUrl?: string | null
  totalIncome: number
  totalDeductions: number
  netPay: number
  personnel: {
    id: string
    firstName: string
    lastName: string
    personnelCode: string
    nationalCode: string
  }
}

interface Props {
  payrollId: string
}

export function PayrollItemsTable({ payrollId }: Props) {
  const router = useRouter()
  const [pagination, setPagination] = useState<PaginationState>({
    pageIndex: 0,
    pageSize: 10,
  })
  const [sorting, setSorting] = useState<SortingState>([])
  const [searchQuery, setSearchQuery] = useState('')

  const { data, isLoading } = useQuery({
    queryKey: ['monthly-payroll-items', payrollId],
    queryFn: async () => {
      const response = await fetch(`/api/monthly-payroll/${payrollId}`)
      if (!response.ok) throw new Error('خطا در دریافت اطلاعات')
      const json = await response.json()
      return json.data
    },
  })

  const payrollItems = data?.payrollItems || []
  const importMethod = data?.importMethod || 'excel'
  
  const filteredItems = useMemo(() => {
    if (!searchQuery) return payrollItems
    return payrollItems.filter((item: PayrollItem) => {
      const fullName = `${item.personnel.firstName} ${item.personnel.lastName}`
      return (
        fullName.includes(searchQuery) ||
        item.personnel.personnelCode.includes(searchQuery) ||
        item.personnel.nationalCode.includes(searchQuery)
      )
    })
  }, [payrollItems, searchQuery])

  const handleRowClick = (row: PayrollItem) => {
    router.push(`/dashboard/payroll-items/${row.id}`)
  }

  const columns = useMemo<ColumnDef<PayrollItem>[]>(
    () => [
      {
        accessorKey: 'personnel.personnelCode',
        id: 'personnelCode',
        header: ({ column }) => (
          <DataGridColumnHeader
            title="کد پرسنلی"
            visibility={true}
            column={column}
          />
        ),
        cell: ({ row }) => (
          <span className="font-mono text-sm">
            {row.original.personnel.personnelCode}
          </span>
        ),
        size: 120,
        meta: {
          headerTitle: 'کد پرسنلی',
          skeleton: <Skeleton className="h-4 w-20" />,
        },
        enableSorting: true,
        enableHiding: true,
      },
      {
        accessorKey: 'personnel.firstName',
        id: 'name',
        header: ({ column }) => (
          <DataGridColumnHeader
            title="نام و نام خانوادگی"
            visibility={true}
            column={column}
          />
        ),
        cell: ({ row }) => (
          <div className="font-medium">
            {row.original.personnel.firstName} {row.original.personnel.lastName}
          </div>
        ),
        size: 200,
        meta: {
          headerTitle: 'نام و نام خانوادگی',
          skeleton: <Skeleton className="h-4 w-32" />,
        },
        enableSorting: true,
        enableHiding: false,
      },
      {
        accessorKey: 'personnel.nationalCode',
        id: 'nationalCode',
        header: ({ column }) => (
          <DataGridColumnHeader
            title="کد ملی"
            visibility={true}
            column={column}
          />
        ),
        cell: ({ row }) => (
          <span className="font-mono text-sm">
            {row.original.personnel.nationalCode}
          </span>
        ),
        size: 130,
        meta: {
          headerTitle: 'کد ملی',
          skeleton: <Skeleton className="h-4 w-24" />,
        },
        enableSorting: true,
        enableHiding: true,
      },
      ...(importMethod === 'image' ? [{
        accessorKey: 'imageUrl',
        id: 'uploadStatus',
        header: ({ column }: any) => (
          <DataGridColumnHeader
            title="وضعیت بارگذاری"
            visibility={true}
            column={column}
          />
        ),
        cell: ({ row }: any) => {
          const hasImage = !!row.original.imageUrl
          return (
            <Badge 
              variant={hasImage ? 'success' : 'destructive'} 
              size="sm"
            >
              {hasImage ? 'بارگذاری شده' : 'فیش بارگذاری نشده'}
            </Badge>
          )
        },
        size: 150,
        meta: {
          headerTitle: 'وضعیت بارگذاری',
          skeleton: <Skeleton className="h-4 w-24" />,
        },
        enableSorting: false,
        enableHiding: true,
      }] : [{
        accessorKey: 'workDays',
        id: 'workDays',
        header: ({ column }: any) => (
          <DataGridColumnHeader
            title="روزهای کاری"
            visibility={true}
            column={column}
          />
        ),
        cell: ({ row }: any) => (
          <Badge variant="outline" size="sm">
            {row.original.workDays} روز
          </Badge>
        ),
        size: 120,
        meta: {
          headerTitle: 'روزهای کاری',
          skeleton: <Skeleton className="h-4 w-16" />,
        },
        enableSorting: true,
        enableHiding: true,
      }]),
      ...(importMethod === 'excel' ? [{
        accessorKey: 'totalIncome',
        id: 'totalIncome',
        header: ({ column }) => (
          <DataGridColumnHeader
            title="جمع دریافتی"
            visibility={true}
            column={column}
          />
        ),
        cell: ({ row }) => (
          <span className="font-medium text-success">
            {row.original.totalIncome.toLocaleString('fa-IR')}
          </span>
        ),
        size: 150,
        meta: {
          headerTitle: 'جمع دریافتی',
          skeleton: <Skeleton className="h-4 w-24" />,
        },
        enableSorting: true,
        enableHiding: true,
      },
      {
        accessorKey: 'totalDeductions',
        id: 'totalDeductions',
        header: ({ column }) => (
          <DataGridColumnHeader
            title="جمع کسورات"
            visibility={true}
            column={column}
          />
        ),
        cell: ({ row }) => (
          <span className="font-medium text-destructive">
            {row.original.totalDeductions.toLocaleString('fa-IR')}
          </span>
        ),
        size: 150,
        meta: {
          headerTitle: 'جمع کسورات',
          skeleton: <Skeleton className="h-4 w-24" />,
        },
        enableSorting: true,
        enableHiding: true,
      },
      {
        accessorKey: 'netPay',
        id: 'netPay',
        header: ({ column }) => (
          <DataGridColumnHeader
            title="خالص پرداختی"
            visibility={true}
            column={column}
          />
        ),
        cell: ({ row }) => (
          <span className="font-bold text-primary">
            {row.original.netPay.toLocaleString('fa-IR')}
          </span>
        ),
        size: 150,
        meta: {
          headerTitle: 'خالص پرداختی',
          skeleton: <Skeleton className="h-4 w-24" />,
        },
        enableSorting: true,
        enableHiding: true,
      },
      ] as ColumnDef<PayrollItem>[] : []),
    ],
    [importMethod]
  )

  const table = useReactTable({
    data: filteredItems,
    columns,
    pageCount: Math.ceil(filteredItems.length / pagination.pageSize),
    state: {
      pagination,
      sorting,
    },
    onPaginationChange: setPagination,
    onSortingChange: setSorting,
    getCoreRowModel: getCoreRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    manualPagination: false,
    manualSorting: false,
  })

  if (isLoading) {
    return (
      <Card>
        <CardContent className="p-6">
          <Skeleton className="h-96 w-full" />
        </CardContent>
      </Card>
    )
  }

  return (
    <DataGrid
      table={table}
      recordCount={filteredItems.length}
      isLoading={isLoading}
      onRowClick={handleRowClick}
      tableLayout={{ columnsResizable: true, columnsPinnable: true, columnsMovable: true, columnsVisibility: true }}
      tableClassNames={{ edgeCell: 'px-5' }}
    >
      <Card>
        <CardHeader>
          <CardHeading>
            <span className="text-base font-semibold">لیست فیش‌های حقوقی</span>
          </CardHeading>
          <CardToolbar>
            <div className="relative flex-1 min-w-64">
              <Search className="absolute start-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
              <Input
                placeholder="جستجو بر اساس نام، کد پرسنلی یا کد ملی..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="ps-9 pe-9"
              />
              {searchQuery && (
                <Button
                  variant="ghost"
                  size="icon"
                  className="absolute end-1 top-1/2 -translate-y-1/2 size-7"
                  onClick={() => setSearchQuery('')}
                >
                  <X className="size-4" />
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
  )
}
