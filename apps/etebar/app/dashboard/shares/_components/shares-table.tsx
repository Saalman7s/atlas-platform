'use client'

// Source: apps/etebar/app/dashboard/credits/_components/credits-table.tsx (همان الگوی DataGrid)
import { useMemo, useState, useEffect } from 'react'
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
import { useShareList } from '@/hooks/use-shares'
import { useDebouncedSearch } from '@/hooks/use-debounced-search'
import { formatNumber } from '@/lib/utils/format'
import { UserAvatar } from '@/components/ui/user-avatar'
import { EmptyState } from '@atlas/ui'
import { Button } from '@atlas/ui'
import { Card, CardFooter, CardHeader, CardTable } from '@atlas/ui'
import { DataGrid } from '@atlas/ui'
import { DataGridColumnHeader } from '@atlas/ui'
import { DataGridPagination } from '@atlas/ui'
import { DataGridTable } from '@atlas/ui'
import { usePersistedTableState } from '@atlas/ui'
import { ScrollArea, ScrollBar } from '@atlas/ui'
import { Skeleton } from '@atlas/ui'
import { ListToolbar } from '@atlas/ui'
import { EditShareDialog } from './edit-share-dialog'
import { useTranslation } from '@/hooks/useTranslation'
import { IdentityBadge } from '@/app/dashboard/personnel/_components/identity-badge'
import { IDENTITY_FILTER_VALUES } from '@/lib/personnel/identity-display'
import type { IdentityStatus } from '@/lib/identity/status'

export interface ShareRow {
  id: string
  personnelId: string
  personnel: { firstName: string; lastName: string; personnelCode: string | null } | null
  quantity: number
  totalValue: string
  createdAt: string
  identityStatus: IdentityStatus
  membershipNumber: number | null
  workPlace: string | null
  initialQuantity: string | null
}

function ShareActions({ item, onEdit }: { item: ShareRow; onEdit: (item: ShareRow) => void }) {
  return (
    <Button variant="outline" size="sm" onClick={(e) => { e.stopPropagation(); onEdit(item) }}>
      ویرایش
    </Button>
  )
}

export function SharesTable() {
  const { t } = useTranslation()
  const [pagination, setPagination] = useState<PaginationState>({ pageIndex: 0, pageSize: 10 })
  // §۶: تب «سهامداران» مرتب با شمارهٔ عضویت
  const [sorting, setSorting] = usePersistedTableState<SortingState>('etebar:shares-table:sorting', [{ id: 'membershipNumber', desc: false }])
  const { search, debouncedSearch, setSearch } = useDebouncedSearch()
  const [editTarget, setEditTarget] = useState<ShareRow | null>(null)
  const [identityFilter, setIdentityFilter] = useState<string>('')

  useEffect(() => {
    setPagination((p) => ({ ...p, pageIndex: 0 }))
  }, [debouncedSearch, identityFilter])

  const { data, isLoading } = useShareList({
    page: pagination.pageIndex + 1,
    limit: pagination.pageSize,
    search: debouncedSearch,
    sortBy: sorting[0]?.id ?? 'membershipNumber',
    sortOrder: sorting[0]?.desc ? 'desc' : 'asc',
    identity: identityFilter || undefined,
  })

  const items: ShareRow[] = data?.data?.items ?? []
  const total = data?.data?.pagination?.total ?? 0

  const columns = useMemo<ColumnDef<ShareRow>[]>(
    () => [
      {
        accessorKey: 'personnel',
        id: 'personnel',
        header: ({ column }) => (
          <DataGridColumnHeader title="نام و نام خانوادگی" visibility={true} column={column} />
        ),
        cell: ({ row }) => {
          const p = row.original.personnel
          if (!p) return <span className="text-muted-foreground">—</span>
          return (
            <div className="flex items-center gap-3">
              <UserAvatar name={`${p.firstName} ${p.lastName}`} size="sm" />
              <div className="space-y-px">
                <span className="block text-sm font-medium">{p.firstName} {p.lastName}</span>
                <div className="text-xs text-muted-foreground">{p.personnelCode ?? '—'}</div>
              </div>
            </div>
          )
        },
        size: 240,
        meta: {
          headerTitle: 'نام و نام خانوادگی',
          skeleton: (
            <div className="flex items-center gap-3">
              <Skeleton className="size-8 rounded-full" />
              <div className="space-y-1">
                <Skeleton className="h-4 w-32" />
                <Skeleton className="h-3 w-20" />
              </div>
            </div>
          ),
        },
        enableSorting: false,
        enableHiding: false,
      },
      {
        accessorKey: 'membershipNumber',
        id: 'membershipNumber',
        header: ({ column }) => (
          <DataGridColumnHeader title={t('shares.table.membershipNumber')} visibility={true} column={column} />
        ),
        cell: ({ row }) => {
          const n = row.original.membershipNumber
          return (
            <span className="font-mono text-sm" dir="ltr">
              {n != null ? String(n).padStart(5, '0') : <span className="text-muted-foreground">—</span>}
            </span>
          )
        },
        size: 110,
        meta: { headerTitle: t('shares.table.membershipNumber'), skeleton: <Skeleton className="h-5 w-16" /> },
        enableSorting: true,
        enableHiding: true,
      },
      {
        accessorKey: 'quantity',
        id: 'quantity',
        header: ({ column }) => (
          <DataGridColumnHeader title="تعداد سهام" visibility={true} column={column} />
        ),
        cell: ({ row }) => (
          <span className="font-mono text-sm">{row.original.quantity}</span>
        ),
        size: 130,
        meta: { headerTitle: 'تعداد سهام', skeleton: <Skeleton className="h-5 w-12" /> },
        enableSorting: true,
        enableHiding: true,
      },
      {
        accessorKey: 'totalValue',
        id: 'totalValue',
        header: ({ column }) => (
          <DataGridColumnHeader title="ارزش تقریبی (ریال)" visibility={true} column={column} />
        ),
        cell: ({ row }) => (
          <span className="font-mono text-sm">{formatNumber(row.original.totalValue)}</span>
        ),
        size: 165,
        meta: { headerTitle: 'ارزش تقریبی', skeleton: <Skeleton className="h-5 w-24" /> },
        enableSorting: false,
        enableHiding: true,
      },
      {
        accessorKey: 'createdAt',
        id: 'createdAt',
        header: ({ column }) => (
          <DataGridColumnHeader title="تاریخ عضویت" visibility={true} column={column} />
        ),
        cell: ({ row }) => (
          <span className="text-sm text-muted-foreground">{toJalali(row.original.createdAt)}</span>
        ),
        size: 120,
        meta: { headerTitle: 'تاریخ عضویت', skeleton: <Skeleton className="h-4 w-20" /> },
        enableSorting: true,
        enableHiding: true,
      },
      {
        accessorKey: 'identityStatus',
        id: 'identityStatus',
        header: ({ column }) => (
          <DataGridColumnHeader title={t('personnel.identity.label')} visibility={true} column={column} />
        ),
        cell: ({ row }) => <IdentityBadge status={row.original.identityStatus} />,
        size: 130,
        meta: { headerTitle: t('personnel.identity.label'), skeleton: <Skeleton className="h-5 w-16" /> },
        enableSorting: false,
        enableHiding: true,
      },
      {
        id: 'actions',
        header: '',
        cell: ({ row }) => <ShareActions item={row.original} onEdit={setEditTarget} />,
        size: 90,
        meta: { skeleton: <Skeleton className="h-8 w-16 rounded" /> },
        enableSorting: false,
        enableHiding: false,
        enableResizing: false,
      },
    ],
    [t],
  )

  const [columnOrder, setColumnOrder] = useState<string[]>(
    columns.map((col) => col.id as string),
  )

  const table = useReactTable({
    columns,
    data: items,
    pageCount: Math.ceil(total / pagination.pageSize),
    getRowId: (row: ShareRow) => row.id,
    state: { pagination, sorting, columnOrder },
    columnResizeMode: 'onChange',
    onColumnOrderChange: setColumnOrder,
    onPaginationChange: setPagination,
    onSortingChange: setSorting,
    getCoreRowModel: getCoreRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    manualPagination: true,
    manualSorting: true,
    manualFiltering: true,
  })

  return (
    <>
      <DataGrid
        table={table}
        recordCount={total}
        isLoading={isLoading}
        onRowClick={(row) => setEditTarget(row)}
        tableLayout={{
          columnsResizable: true,
          columnsPinnable: true,
          columnsMovable: true,
          columnsVisibility: true,
        }}
        tableClassNames={{ edgeCell: 'px-5' }}
      >
        <Card>
          <CardHeader className="flex-col sm:flex-row items-stretch sm:items-center py-5 gap-2.5">
            <ListToolbar
              search={search}
              onSearch={setSearch}
              searchPlaceholder="جستجو: نام و نام خانوادگی، کد پرسنلی، کد ملی"
              searchClassName="ps-9 w-full sm:w-72"
              filters={[
                {
                  key: 'identity',
                  label: t('personnel.identity.label'),
                  options: IDENTITY_FILTER_VALUES.map((v) => ({ value: v, label: t(`identity.status.${v}`) })),
                },
              ]}
              activeFilters={{ identity: identityFilter ? [identityFilter] : [] }}
              onFilterChange={(_key, values) => setIdentityFilter(values[0] ?? '')}
            />
          </CardHeader>
          <CardTable>
            <ScrollArea>
              {!isLoading && items.length === 0 ? (
                <EmptyState
                  title="هیچ سهامداری یافت نشد"
                  description="از دکمه «افزودن سهامدار جدید» در بالای صفحه استفاده کنید"
                  illustration="1"
                />
              ) : (
                <DataGridTable />
              )}
              <ScrollBar orientation="horizontal" />
            </ScrollArea>
          </CardTable>
          <CardFooter>
            <DataGridPagination />
          </CardFooter>
        </Card>
      </DataGrid>

      {editTarget && <EditShareDialog row={editTarget} onClose={() => setEditTarget(null)} />}
    </>
  )
}
