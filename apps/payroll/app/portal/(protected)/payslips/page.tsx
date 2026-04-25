// Source: vendor/metronic/metronic-tailwind-react-demos/app/(protected)/account/billing/history/
'use client'

import { useEffect, useMemo, useState } from 'react'
import { useRouter } from 'next/navigation'
import {
  ColumnDef,
  getCoreRowModel,
  getFilteredRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  PaginationState,
  SortingState,
  useReactTable,
} from '@tanstack/react-table'
import {
  Badge,
  Button,
  Card,
  CardFooter,
  CardHeader,
  CardHeading,
  CardTable,
  DataGrid,
  DataGridColumnHeader,
  DataGridPagination,
  DataGridTable,
  ScrollArea,
  ScrollBar,
  Skeleton,
} from '@atlas/ui'
import { toJalali } from '@atlas/persian-date'
import { Container } from '@/components/common/container'
import { Toolbar, ToolbarActions, ToolbarHeading, ToolbarTitle } from '@/components/common/toolbar'
import { Building2 } from 'lucide-react'

interface PayrollItemData {
  id: string
  month: number
  year: number
  netPay: number
  totalIncome: number
  totalDeductions: number
  createdAt: string
}

const MONTHS = [
  '', 'فروردین', 'اردیبهشت', 'خرداد', 'تیر', 'مرداد', 'شهریور',
  'مهر', 'آبان', 'آذر', 'دی', 'بهمن', 'اسفند'
]

export default function MyPayslipsPage() {
  const [payslips, setPayslips] = useState<PayrollItemData[]>([])
  const [loading, setLoading] = useState(true)
  const [notAuth, setNotAuth] = useState(false)
  const router = useRouter()
  const [pagination, setPagination] = useState<PaginationState>({
    pageIndex: 0,
    pageSize: 10,
  })
  const [sorting, setSorting] = useState<SortingState>([])

  useEffect(() => {
    fetchPayslips()
  }, [])

  async function fetchPayslips() {
    setLoading(true)
    try {
      const res = await fetch('/api/portal/my-payroll-items')
      
      if (res.status === 401) {
        setNotAuth(true)
        return
      }
      
      const data = await res.json()
      setPayslips(data.data || [])
    } catch (error) {
      console.error('Error fetching payslips:', error)
    } finally {
      setLoading(false)
    }
  }

  const formatCurrency = (amount: number) => {
    return amount.toLocaleString('fa-IR') + ' ریال'
  }

  const columns = useMemo<ColumnDef<PayrollItemData>[]>(
    () => [
      {
        accessorKey: 'month',
        id: 'month',
        header: ({ column }) => <DataGridColumnHeader title="ماه" visibility column={column} />,
        cell: ({ row }) => (
          <div className="font-medium text-sm">
            {MONTHS[row.original.month]} {row.original.year}
          </div>
        ),
        size: 180,
        meta: { headerTitle: 'ماه', skeleton: <Skeleton className="h-4 w-24" /> },
        enableSorting: true,
      },
      {
        accessorKey: 'totalIncome',
        id: 'totalIncome',
        header: ({ column }) => <DataGridColumnHeader title="کل دریافتی" visibility column={column} />,
        cell: ({ row }) => (
          <div className="text-sm">{formatCurrency(row.original.totalIncome)}</div>
        ),
        size: 160,
        meta: { headerTitle: 'کل دریافتی', skeleton: <Skeleton className="h-4 w-28" /> },
        enableSorting: true,
      },
      {
        accessorKey: 'totalDeductions',
        id: 'totalDeductions',
        header: ({ column }) => <DataGridColumnHeader title="کل کسورات" visibility column={column} />,
        cell: ({ row }) => (
          <div className="text-sm text-destructive">
            {formatCurrency(row.original.totalDeductions)}
          </div>
        ),
        size: 160,
        meta: { headerTitle: 'کل کسورات', skeleton: <Skeleton className="h-4 w-28" /> },
        enableSorting: true,
      },
      {
        accessorKey: 'netPay',
        id: 'netPay',
        header: ({ column }) => <DataGridColumnHeader title="خالص پرداختی" visibility column={column} />,
        cell: ({ row }) => (
          <Badge variant="success" appearance="light" size="sm">
            {formatCurrency(row.original.netPay)}
          </Badge>
        ),
        size: 160,
        meta: { headerTitle: 'خالص پرداختی', skeleton: <Skeleton className="h-6 w-28" /> },
        enableSorting: true,
      },
      {
        accessorKey: 'createdAt',
        id: 'createdAt',
        header: ({ column }) => <DataGridColumnHeader title="تاریخ ثبت" visibility column={column} />,
        cell: ({ row }) => (
          <span className="text-sm text-muted-foreground">
            {toJalali(row.original.createdAt)}
          </span>
        ),
        size: 140,
        meta: { headerTitle: 'تاریخ ثبت', skeleton: <Skeleton className="h-4 w-24" /> },
        enableSorting: true,
      },
      {
        id: 'actions',
        header: '',
        cell: ({ row }) => (
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              window.location.href = `/portal/payslips/${row.original.id}/print`
            }}
          >
            مشاهده
          </Button>
        ),
        size: 120,
        enableSorting: false,
      },
    ],
    []
  )

  const table = useReactTable({
    columns,
    data: payslips,
    pageCount: Math.ceil((payslips?.length || 0) / pagination.pageSize),
    getRowId: (row: PayrollItemData) => row.id,
    state: {
      pagination,
      sorting,
    },
    onPaginationChange: setPagination,
    onSortingChange: setSorting,
    getCoreRowModel: getCoreRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    getSortedRowModel: getSortedRowModel(),
  })

  if (notAuth) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Card className="max-w-md w-full p-10 text-center">
          <div className="flex items-center justify-center mb-5">
            <div className="size-16 rounded-xl bg-warning/10 flex items-center justify-center">
              <Building2 className="size-8 text-warning" />
            </div>
          </div>
          <h3 className="text-lg font-medium mb-2">دسترسی غیرمجاز</h3>
          <p className="text-sm text-muted-foreground mb-5">
            لطفاً ابتدا وارد شوید
          </p>
          <Button 
            variant="primary" 
            className="w-full justify-center"
            onClick={() => router.push('/login')}
          >
            ورود به سیستم
          </Button>
        </Card>
      </div>
    )
  }

  return (
    <div className="min-h-screen">
      <Container>
        <Toolbar>
          <ToolbarHeading>
            <ToolbarTitle>فیش‌های حقوقی من</ToolbarTitle>
          </ToolbarHeading>
        </Toolbar>
      </Container>

      <Container>
        {loading ? (
          <Card>
            <CardHeader>
              <CardHeading>در حال بارگذاری...</CardHeading>
            </CardHeader>
            <CardTable>
              <div className="p-4 space-y-2">
                {[...Array(5)].map((_, i) => (
                  <Skeleton key={i} className="h-12 w-full" />
                ))}
              </div>
            </CardTable>
          </Card>
        ) : payslips.length === 0 ? (
          <Card className="p-10 text-center">
            <div className="flex items-center justify-center mb-5">
              <div className="size-16 rounded-xl bg-muted flex items-center justify-center">
                <Building2 className="size-8 text-muted-foreground" />
              </div>
            </div>
            <h3 className="text-lg font-medium mb-2">فیشی یافت نشد</h3>
            <p className="text-sm text-muted-foreground">
              هنوز فیش حقوقی برای شما ثبت نشده است
            </p>
          </Card>
        ) : (
          <DataGrid
            table={table}
            recordCount={payslips?.length || 0}
            isLoading={loading}
            tableLayout={{
              columnsResizable: true,
              columnsPinnable: true,
              columnsMovable: true,
              columnsVisibility: true,
              cellBorder: true,
            }}
            tableClassNames={{ edgeCell: 'px-5' }}
          >
            <Card>
              <CardHeader>
                <CardHeading>
                  <span className="text-base font-semibold">لیست فیش‌های حقوقی</span>
                </CardHeading>
              </CardHeader>
              <CardTable>
                <ScrollArea>
                  <DataGridTable />
                  <ScrollBar orientation="horizontal" />
                </ScrollArea>
              </CardTable>
              <CardFooter>
                <DataGridPagination />
              </CardFooter>
            </Card>
          </DataGrid>
        )}
      </Container>
    </div>
  )
}
