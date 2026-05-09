// Source: vendor/metronic/metronic-tailwind-react-demos/app/(protected)/user-management/users/[id]/page.tsx

'use client'

import { useEffect, useMemo, useState } from 'react'
import { useRouter } from 'next/navigation'
import { Container } from '@/components/common/container'
import {
  Toolbar,
  ToolbarActions,
  ToolbarHeading,
  ToolbarTitle,
} from '@/components/common/toolbar'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardFooter, CardHeader, CardTable, CardTitle } from '@/components/ui/card'
import { DataGrid } from '@/components/ui/data-grid'
import { DataGridTable } from '@/components/ui/data-grid-table'
import { DataGridPagination } from '@/components/ui/data-grid-pagination'
import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { ImportStatusBadge } from '../constants/status'
import { ImportSummaryCards, CreditDiffDisplay } from '../components'
import { KeenIcon } from '@/components/ui/keenicons'
import { toJalaliDateTime } from '@atlas/persian-date'
import { toast } from 'sonner'
import {
  ColumnDef,
  getCoreRowModel,
  getFilteredRowModel,
  getPaginationRowModel,
  PaginationState,
  useReactTable,
} from '@tanstack/react-table'

interface ProcessResult {
  personnelCode: string
  nationalCode: string
  firstName: string
  lastName: string
  status: 'updated' | 'unchanged' | 'not_found' | 'third_party_skipped' | 'error'
  oldValue?: number
  newValue?: number
  diff?: number
  message?: string
}

interface ImportDetail {
  id: string
  fileName: string
  fileSize: number
  status: 'PENDING' | 'PROCESSING' | 'COMPLETED' | 'FAILED'
  uploadedAt: string
  processedAt: string | null
  errorMessage: string | null
  summary: {
    total: number
    updated: number
    unchanged: number
    notFound: number
    thirdPartySkipped: number
    errors: number
  }
  report: ProcessResult[]
  uploadedBy: {
    name: string
  }
}

export default function BulkImportDetailPage({ params }: { params: { id: string } }) {
  const router = useRouter()
  const [data, setData] = useState<ImportDetail | null>(null)
  const [loading, setLoading] = useState(true)
  const [filteredData, setFilteredData] = useState<ProcessResult[]>([])
  const [statusFilter, setStatusFilter] = useState<string>('all')
  const [searchQuery, setSearchQuery] = useState('')
  const [pagination, setPagination] = useState<PaginationState>({
    pageIndex: 0,
    pageSize: 50,
  })

  useEffect(() => {
    fetchData()
  }, [params.id])

  useEffect(() => {
    if (!data) return

    let filtered = data.report

    // Filter by status
    if (statusFilter !== 'all') {
      filtered = filtered.filter((item) => item.status === statusFilter)
    }

    // Filter by search
    if (searchQuery) {
      const query = searchQuery.toLowerCase()
      filtered = filtered.filter(
        (item) =>
          item.personnelCode.toLowerCase().includes(query) ||
          item.nationalCode.includes(query) ||
          item.firstName.includes(query) ||
          item.lastName.includes(query)
      )
    }

    setFilteredData(filtered)
  }, [data, statusFilter, searchQuery])

  const fetchData = async () => {
    setLoading(true)
    try {
      const res = await fetch(`/api/credits/bulk-import/${params.id}`)
      const result = await res.json()

      if (result.success) {
        setData(result.import)
      } else {
        toast.error(result.error || 'خطا در دریافت اطلاعات')
      }
    } catch (error) {
      console.error('Fetch error:', error)
      toast.error('خطا در دریافت اطلاعات')
    } finally {
      setLoading(false)
    }
  }

  const getStatusLabel = (status: string) => {
    const labels: Record<string, string> = {
      updated: 'به‌روز شده',
      unchanged: 'بدون تغییر',
      not_found: 'یافت نشد',
      third_party_skipped: 'ارکان ثالث (رد شده)',
      error: 'خطا',
    }
    return labels[status] || status
  }

  const getStatusVariant = (status: string) => {
    const variants: Record<string, 'success' | 'info' | 'warning' | 'destructive' | 'outline'> = {
      updated: 'success',
      unchanged: 'info',
      not_found: 'warning',
      third_party_skipped: 'outline',
      error: 'destructive',
    }
    return variants[status] || 'outline'
  }

  const columns = useMemo<ColumnDef<ProcessResult>[]>(() => [
    {
      accessorKey: 'personnelCode',
      header: 'کد پرسنلی',
    },
    {
      accessorKey: 'nationalCode',
      header: 'کد ملی',
    },
    {
      accessorKey: 'name',
      header: 'نام و نام خانوادگی',
      cell: ({ row }) => `${row.original.firstName} ${row.original.lastName}`,
    },
    {
      accessorKey: 'status',
      header: 'وضعیت',
      cell: ({ row }) => (
        <span
          className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium badge badge-${getStatusVariant(
            row.original.status
          )}`}
        >
          {getStatusLabel(row.original.status)}
        </span>
      ),
    },
    {
      accessorKey: 'credit',
      header: 'اعتبار',
      cell: ({ row }) => {
        if (row.original.status === 'updated' && row.original.oldValue !== undefined && row.original.newValue !== undefined) {
          return (
            <CreditDiffDisplay
              oldValue={row.original.oldValue}
              newValue={row.original.newValue}
            />
          )
        }
        if (row.original.newValue !== undefined) {
          return (
            <span className="font-medium">
              {row.original.newValue.toLocaleString('fa-IR')} ریال
            </span>
          )
        }
        return <span className="text-muted-foreground">-</span>
      },
    },
    {
      accessorKey: 'message',
      header: 'پیام',
      cell: ({ row }) => row.original.message || '-',
    },
  ], [])

  const table = useReactTable({
    data: filteredData,
    columns,
    pageCount: Math.ceil(filteredData.length / pagination.pageSize),
    state: { pagination },
    onPaginationChange: setPagination,
    getCoreRowModel: getCoreRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
  })

  if (loading) {
    return (
      <Container>
        <div className="flex items-center justify-center h-64">
          <KeenIcon icon="loading" className="text-4xl animate-spin text-primary" />
        </div>
      </Container>
    )
  }

  if (!data) {
    return (
      <Container>
        <Card>
          <CardContent className="p-6 text-center">
            <p className="text-muted-foreground">اطلاعات یافت نشد</p>
          </CardContent>
        </Card>
      </Container>
    )
  }

  return (
    <>
      <Container>
        <Toolbar>
          <ToolbarHeading>
            <ToolbarTitle>جزئیات ورود تجمیعی</ToolbarTitle>
          </ToolbarHeading>
          <ToolbarActions>
            <Button
              variant="outline"
              onClick={() => router.push('/dashboard/credits/bulk-import/history')}
            >
              <KeenIcon icon="arrow-right" className="me-2" />
              بازگشت
            </Button>
          </ToolbarActions>
        </Toolbar>
      </Container>

      <Container>
        <div className="flex flex-col gap-5 lg:gap-7.5">
          {/* Header Info */}
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <div className="flex flex-col gap-2">
                  <CardTitle>{data.fileName}</CardTitle>
                  <div className="flex items-center gap-4 text-sm text-muted-foreground">
                    <span>آپلودکننده: {data.uploadedBy.name}</span>
                    <span>تاریخ: {toJalaliDateTime(new Date(data.uploadedAt))}</span>
                    <span>حجم: {(data.fileSize / 1024).toFixed(2)} KB</span>
                  </div>
                </div>
                <ImportStatusBadge status={data.status} />
              </div>
            </CardHeader>
          </Card>

          {/* Summary Cards */}
          <ImportSummaryCards summary={data.summary} />

          {/* Error Message */}
          {data.errorMessage && (
            <Card className="border-destructive">
              <CardContent className="p-4">
                <div className="flex items-start gap-3">
                  <KeenIcon icon="information-circle" className="text-xl text-destructive mt-0.5" />
                  <div>
                    <h4 className="font-medium text-destructive mb-1">خطا در پردازش</h4>
                    <p className="text-sm text-muted-foreground">{data.errorMessage}</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Filters */}
          <Card>
            <CardContent className="p-4">
              <div className="flex flex-col md:flex-row gap-4">
                <div className="flex-1">
                  <Input
                    placeholder="جستجو بر اساس کد پرسنلی، کد ملی یا نام..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                  />
                </div>
                <div className="w-full md:w-48">
                  <Select value={statusFilter} onValueChange={setStatusFilter}>
                    <SelectTrigger>
                      <SelectValue placeholder="وضعیت" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">همه</SelectItem>
                      <SelectItem value="updated">به‌روز شده</SelectItem>
                      <SelectItem value="unchanged">بدون تغییر</SelectItem>
                      <SelectItem value="not_found">یافت نشد</SelectItem>
                      <SelectItem value="third_party_skipped">ارکان ثالث</SelectItem>
                      <SelectItem value="error">خطا</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Data Table */}
          <DataGrid
            table={table}
            recordCount={filteredData.length}
            isLoading={false}
          >
            <Card>
              <CardHeader />
              <CardTable>
                <DataGridTable />
              </CardTable>
              <CardFooter>
                <DataGridPagination />
              </CardFooter>
            </Card>
          </DataGrid>
        </div>
      </Container>
    </>
  )
}
