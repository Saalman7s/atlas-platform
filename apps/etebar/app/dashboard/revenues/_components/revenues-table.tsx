'use client'

// Source: apps/etebar/app/dashboard/expenses/_components/expenses-table.tsx
import { useMemo, useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import {
  ColumnDef, getCoreRowModel, getFilteredRowModel,
  getPaginationRowModel, PaginationState, SortingState, useReactTable,
} from '@tanstack/react-table'
import { Search, X, Plus, EllipsisVertical } from 'lucide-react'
import { ListToolbar } from '@/components/common/list-toolbar'
import { useDebouncedSearch } from '@/hooks/use-debounced-search'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardFooter, CardHeader, CardTable } from '@/components/ui/card'
import { DataGrid } from '@/components/ui/data-grid'
import { EmptyState } from '@/components/common/empty-state'
import { DataGridColumnHeader } from '@/components/ui/data-grid-column-header'
import { DataGridPagination } from '@/components/ui/data-grid-pagination'
import { DataGridTable } from '@/components/ui/data-grid-table'
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from '@/components/ui/dropdown-menu'
import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { ScrollArea, ScrollBar } from '@/components/ui/scroll-area'
import { Skeleton } from '@/components/ui/skeleton'
import { formatNumber } from '@/lib/utils/format'
import { toJalali } from '@atlas/persian-date'

interface RevenueRow {
  id: string
  source: string
  amount: string
  description: string | null
  recordedAt: string
}

const revenueSourceLabels: Record<string, string> = {
  SERVICE_FEE: 'کارمزد پرسنل',
  SUPPLIER_COMMISSION: 'کارمزد فروشگاه',
  ADVERTISING_FEE: 'تبلیغات قرارداد',
  PROMOTION_REVENUE: 'کمپین تبلیغاتی',
  OTHER: 'سایر',
}

function RevenueSourceBadge({ source }: { source: string }) {
  const variants: Record<string, 'primary' | 'success' | 'warning' | 'info'> = {
    SERVICE_FEE: 'primary',
    SUPPLIER_COMMISSION: 'success',
    ADVERTISING_FEE: 'warning',
    PROMOTION_REVENUE: 'info',
    OTHER: 'primary',
  }
  return (
    <Badge variant={variants[source] || 'primary'} appearance="light" size="sm">
      {revenueSourceLabels[source] || source}
    </Badge>
  )
}

export function RevenuesTable() {
  const router = useRouter()
  const [pagination, setPagination] = useState<PaginationState>({ pageIndex: 0, pageSize: 10 })
  const [sorting, setSorting] = useState<SortingState>([{ id: 'recordedAt', desc: true }])
  const { search, debouncedSearch, setSearch } = useDebouncedSearch()
  const [selectedSource, setSelectedSource] = useState('all')
  const [isLoading, setIsLoading] = useState(false)
  const [items, setItems] = useState<RevenueRow[]>([])
  const [total, setTotal] = useState(0)

  useEffect(() => {
    setPagination((p) => ({ ...p, pageIndex: 0 }))
  }, [debouncedSearch])

  useEffect(() => {
    fetchData()
  }, [pagination.pageIndex, pagination.pageSize, debouncedSearch, selectedSource, sorting])

  const fetchData = async () => {
    setIsLoading(true)
    try {
      const params = new URLSearchParams({
        page: String(pagination.pageIndex + 1),
        limit: String(pagination.pageSize),
        search: debouncedSearch,
        source: selectedSource !== 'all' ? selectedSource : '',
        sortBy: sorting[0]?.id ?? 'recordedAt',
        sortOrder: sorting[0]?.desc ? 'desc' : 'asc',
      })
      const res = await fetch(`/api/revenues?${params}`)
      if (!res.ok) throw new Error('خطا در دریافت داده‌ها')
      const result = await res.json()
      setItems(result.data?.items || [])
      setTotal(result.data?.pagination?.total || 0)
    } catch (error) {
      console.error(error)
      setItems([])
      setTotal(0)
    } finally {
      setIsLoading(false)
    }
  }

  const columns = useMemo<ColumnDef<RevenueRow>[]>(() => [
    {
      accessorKey: 'source',
      id: 'source',
      header: ({ column }) => <DataGridColumnHeader title="نوع درآمد" visibility column={column} />,
      cell: ({ row }) => <RevenueSourceBadge source={row.original.source} />,
      meta: { skeleton: <Skeleton className="h-6 w-32" />, headerTitle: 'نوع درآمد' },
      size: 160,
      enableSorting: false,
    },
    {
      accessorKey: 'description',
      id: 'description',
      header: ({ column }) => <DataGridColumnHeader title="توضیحات" visibility column={column} />,
      cell: ({ row }) => (
        <div className="text-sm text-foreground">{row.original.description || '—'}</div>
      ),
      meta: { skeleton: <Skeleton className="h-8 w-48" />, headerTitle: 'توضیحات' },
      size: 300,
      enableSorting: false,
    },
    {
      accessorKey: 'amount',
      id: 'amount',
      header: ({ column }) => <DataGridColumnHeader title="مبلغ (ریال)" visibility column={column} />,
      cell: ({ row }) => (
        <span className="font-medium text-sm font-mono text-success">
          {formatNumber(Number(row.original.amount))}
        </span>
      ),
      meta: { skeleton: <Skeleton className="h-8 w-28" />, headerTitle: 'مبلغ' },
      size: 160,
      enableSorting: true,
    },
    {
      accessorKey: 'recordedAt',
      id: 'recordedAt',
      header: ({ column }) => <DataGridColumnHeader title="تاریخ ثبت" visibility column={column} />,
      cell: ({ row }) => (
        <span className="text-sm text-muted-foreground font-mono">
          {toJalali(new Date(row.original.recordedAt))}
        </span>
      ),
      meta: { skeleton: <Skeleton className="h-8 w-24" />, headerTitle: 'تاریخ ثبت' },
      size: 140,
      enableSorting: true,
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
    pageCount: Math.ceil(total / pagination.pageSize),
    state: { pagination, sorting },
  })

  return (
    <>
      {!isLoading && total === 0 && !debouncedSearch && selectedSource === 'all' ? (
        <EmptyState
          title="هیچ درآمدی ثبت نشده است"
          description="درآمدها به‌طور خودکار هنگام تایید قراردادها و اقساط ثبت می‌شوند"
          illustration="2"
        />
      ) : (
        <DataGrid table={table} recordCount={total} isLoading={isLoading}
          tableLayout={{ columnsResizable: true, columnsPinnable: true, columnsMovable: true, columnsVisibility: true }}
          tableClassNames={{ edgeCell: 'px-5' }}>
          <Card>
            <CardHeader className="flex-col sm:flex-row items-stretch sm:items-center py-5 gap-2.5">
              <ListToolbar
                search={search}
                onSearch={setSearch}
                searchPlaceholder="جستجو در توضیحات..."
                searchClassName="ps-9 w-full sm:w-64"
                filters={[
                  { 
                    key: 'source', 
                    label: 'نوع درآمد', 
                    options: Object.entries(revenueSourceLabels).map(([k, v]) => ({ value: k, label: v })) 
                  },
                ]}
                activeFilters={{
                  source: selectedSource !== 'all' ? [selectedSource] : [],
                }}
                onFilterChange={(key, values) => {
                  if (key === 'source') {
                    setSelectedSource(values[0] ?? 'all')
                    setPagination({ ...pagination, pageIndex: 0 })
                  }
                }}
              />
            </CardHeader>
            <CardTable>
              <ScrollArea>
                <DataGridTable />
                <ScrollBar orientation="horizontal" />
              </ScrollArea>
            </CardTable>
            <CardFooter><DataGridPagination /></CardFooter>
          </Card>
        </DataGrid>
      )}
    </>
  )
}
