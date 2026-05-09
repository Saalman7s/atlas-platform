// Source: vendor/metronic/metronic-tailwind-react-demos/app/(protected)/user-management/users/page.tsx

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
import { Card, CardFooter, CardHeader, CardTable } from '@/components/ui/card'
import { DataGrid } from '@/components/ui/data-grid'
import { DataGridTable } from '@/components/ui/data-grid-table'
import { DataGridPagination } from '@/components/ui/data-grid-pagination'
import { ImportStatusBadge } from '../constants/status'
import { KeenIcon } from '@/components/ui/keenicons'
import { toJalaliDateTime } from '@atlas/persian-date'
import {
  ColumnDef,
  getCoreRowModel,
  getFilteredRowModel,
  getPaginationRowModel,
  PaginationState,
  useReactTable,
} from '@tanstack/react-table'
import { toast } from 'sonner'

interface ImportRecord {
  id: string
  fileName: string
  fileSize: number
  status: 'PENDING' | 'PROCESSING' | 'COMPLETED' | 'FAILED'
  uploadedAt: string
  processedAt: string | null
  summary: {
    total?: number
    updated?: number
    notFound?: number
  } | null
  uploadedBy: {
    name: string
  }
}

export default function BulkImportHistoryPage() {
  const router = useRouter()
  const [data, setData] = useState<ImportRecord[]>([])
  const [loading, setLoading] = useState(false)
  const [pagination, setPagination] = useState<PaginationState>({
    pageIndex: 0,
    pageSize: 10,
  })

  const columns = useMemo<ColumnDef<ImportRecord>[]>(() => [
    {
      accessorKey: 'fileName',
      header: 'نام فایل',
      cell: ({ row }) => (
        <div className="flex flex-col">
          <span className="font-medium">{row.original.fileName}</span>
          <span className="text-xs text-muted-foreground">
            {(row.original.fileSize / 1024).toFixed(2)} KB
          </span>
        </div>
      ),
    },
    {
      accessorKey: 'status',
      header: 'وضعیت',
      cell: ({ row }) => <ImportStatusBadge status={row.original.status} />,
    },
    {
      accessorKey: 'summary',
      header: 'خلاصه',
      cell: ({ row }) => {
        const summary = row.original.summary
        if (!summary) return <span className="text-muted-foreground">-</span>
        return (
          <div className="flex gap-2 text-xs">
            {summary.total !== undefined && (
              <span className="text-muted-foreground">
                کل: {summary.total.toLocaleString('fa-IR')}
              </span>
            )}
            {summary.updated !== undefined && (
              <span className="text-success">
                به‌روز: {summary.updated.toLocaleString('fa-IR')}
              </span>
            )}
            {summary.notFound !== undefined && summary.notFound > 0 && (
              <span className="text-warning">
                یافت نشد: {summary.notFound.toLocaleString('fa-IR')}
              </span>
            )}
          </div>
        )
      },
    },
    {
      accessorKey: 'uploadedBy',
      header: 'آپلودکننده',
      cell: ({ row }) => row.original.uploadedBy.name,
    },
    {
      accessorKey: 'uploadedAt',
      header: 'تاریخ آپلود',
      cell: ({ row }) => toJalaliDateTime(new Date(row.original.uploadedAt)),
    },
    {
      id: 'actions',
      header: 'عملیات',
      cell: ({ row }) => (
        <Button
          variant="ghost"
          size="sm"
          onClick={() =>
            router.push(`/dashboard/credits/bulk-import/${row.original.id}`)
          }
        >
          <KeenIcon icon="eye" className="me-1" />
          مشاهده
        </Button>
      ),
    },
  ], [router])

  const fetchData = async () => {
    setLoading(true)
    try {
      const res = await fetch('/api/credits/bulk-import')
      const result = await res.json()
      
      if (result.success) {
        setData(result.imports)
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

  useEffect(() => {
    fetchData()
  }, [])

  const table = useReactTable({
    data,
    columns,
    pageCount: Math.ceil(data.length / pagination.pageSize),
    state: { pagination },
    onPaginationChange: setPagination,
    getCoreRowModel: getCoreRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    manualPagination: false,
  })

  return (
    <>
      <Container>
        <Toolbar>
          <ToolbarHeading>
            <ToolbarTitle>تاریخچه ورود تجمیعی اعتبارات</ToolbarTitle>
          </ToolbarHeading>
          <ToolbarActions>
            <Button
              variant="primary"
              onClick={() => router.push('/dashboard/credits/bulk-import')}
            >
              <KeenIcon icon="file-up" className="me-2" />
              ورود جدید
            </Button>
          </ToolbarActions>
        </Toolbar>
      </Container>

      <Container>
        <DataGrid
          table={table}
          recordCount={data.length}
          isLoading={loading}
          onRowClick={(row) => router.push(`/dashboard/credits/bulk-import/${row.id}`)}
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
      </Container>
    </>
  )
}
