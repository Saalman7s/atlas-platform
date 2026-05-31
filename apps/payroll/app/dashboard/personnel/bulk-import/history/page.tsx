'use client'

import { useMemo, useState } from 'react'
import { useRouter } from 'next/navigation'
import { Container } from '@/components/common/container'
import {
  Toolbar,
  ToolbarActions,
  ToolbarHeading,
  ToolbarTitle,
} from '@/components/common/toolbar'
import { Button } from '@atlas/ui'
import { Card, CardTable } from '@atlas/ui'
import { Badge } from '@atlas/ui'
import { DataGrid, DataGridTable, DataGridPagination } from '@atlas/ui'
import { KeenIcon } from '@/components/ui/keen-icon'
import { toJalaliDateTime } from '@atlas/persian-date'
import { useQuery } from '@tanstack/react-query'
import {
  ColumnDef,
  getCoreRowModel,
  getPaginationRowModel,
  PaginationState,
  useReactTable,
} from '@tanstack/react-table'

interface ImportRecord {
  id: string
  fileName: string
  fileSize: number
  status: 'PENDING' | 'PROCESSING' | 'COMPLETED' | 'FAILED'
  uploadedAt: string
  processedAt: string | null
  summary: {
    totalRows: number
    created?: number
    updated?: number
    skipped?: number
    errors?: number
  }
  contract: {
    name: string
    province?: string | null
    city?: string | null
  }
  uploadedBy: {
    name: string
  }
}

export default function PersonnelBulkImportHistoryPage() {
  const router = useRouter()
  const [pagination, setPagination] = useState<PaginationState>({
    pageIndex: 0,
    pageSize: 20,
  })

  const { data, isLoading } = useQuery({
    queryKey: ['personnel-imports'],
    queryFn: async () => {
      const res = await fetch('/api/personnel/bulk-import')
      if (!res.ok) throw new Error('خطا در دریافت داده‌ها')
      return res.json()
    },
  })

  const imports: ImportRecord[] = data?.data || []

  const getStatusBadge = (status: string) => {
    const variants: Record<string, 'primary' | 'secondary' | 'success' | 'destructive'> = {
      PENDING: 'primary',
      PROCESSING: 'secondary',
      COMPLETED: 'success',
      FAILED: 'destructive',
    }
    const labels: Record<string, string> = {
      PENDING: 'در انتظار',
      PROCESSING: 'در حال پردازش',
      COMPLETED: 'تکمیل شده',
      FAILED: 'خطا',
    }
    return (
      <Badge variant={variants[status] || 'primary'}>
        {labels[status] || status}
      </Badge>
    )
  }

  const columns = useMemo<ColumnDef<ImportRecord>[]>(
    () => [
      {
        accessorKey: 'fileName',
        header: 'نام فایل',
        cell: ({ row }) => (
          <div className="flex flex-col gap-1">
            <span className="font-medium">{row.original.fileName}</span>
            <span className="text-xs text-muted-foreground">
              {(row.original.fileSize / 1024).toFixed(2)} KB
            </span>
          </div>
        ),
      },
      {
        accessorKey: 'contract',
        header: 'پیمان',
        cell: ({ row }) => (
          <div>
            {row.original.contract.name}
            {row.original.contract.province && (
              <span className="text-muted-foreground">
                {' - '}
                {row.original.contract.province}
                {row.original.contract.city && `، ${row.original.contract.city}`}
              </span>
            )}
          </div>
        ),
      },
      {
        accessorKey: 'summary',
        header: 'خلاصه',
        cell: ({ row }) => {
          const s = row.original.summary
          if (row.original.status === 'COMPLETED') {
            return (
              <div className="text-sm">
                <span className="text-success">{s.created || 0} ایجاد</span>
                {', '}
                <span className="text-info">{s.updated || 0} به‌روز</span>
                {', '}
                <span className="text-muted-foreground">{s.skipped || 0} رد</span>
                {s.errors ? (
                  <>
                    {', '}
                    <span className="text-destructive">{s.errors} خطا</span>
                  </>
                ) : null}
              </div>
            )
          }
          return <span className="text-muted-foreground">{s.totalRows} ردیف</span>
        },
      },
      {
        accessorKey: 'uploadedBy',
        header: 'آپلودکننده',
        cell: ({ row }) => row.original.uploadedBy.name,
      },
      {
        accessorKey: 'uploadedAt',
        header: 'تاریخ',
        cell: ({ row }) => toJalaliDateTime(new Date(row.original.uploadedAt)),
      },
      {
        accessorKey: 'status',
        header: 'وضعیت',
        cell: ({ row }) => getStatusBadge(row.original.status),
      },
      {
        id: 'actions',
        header: '',
        cell: ({ row }) => (
          <Button
            variant="ghost"
            size="sm"
            onClick={() =>
              router.push(`/dashboard/personnel/bulk-import/${row.original.id}`)
            }
          >
            <KeenIcon icon="eye" />
          </Button>
        ),
      },
    ],
    [router]
  )

  const table = useReactTable({
    data: imports,
    columns,
    getCoreRowModel: getCoreRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    onPaginationChange: setPagination,
    state: { pagination },
  })

  return (
    <>
      <Container>
        <Toolbar>
          <ToolbarHeading>
            <ToolbarTitle>تاریخچه ورود تجمیعی پرسنل</ToolbarTitle>
          </ToolbarHeading>
          <ToolbarActions>
            <Button
              variant="outline"
              onClick={() => router.push('/dashboard/personnel/bulk-import')}
            >
              <KeenIcon icon="plus" className="me-2" />
              ورود جدید
            </Button>
          </ToolbarActions>
        </Toolbar>
      </Container>

      <Container>
        <Card>
          <CardTable>
            <DataGrid table={table} recordCount={imports.length} isLoading={isLoading}>
              <DataGridTable />
              <DataGridPagination />
            </DataGrid>
          </CardTable>
        </Card>
      </Container>
    </>
  )
}
