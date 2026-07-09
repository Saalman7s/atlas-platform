// Source: apps/mizban/app/dashboard/guests/_components/persons-table.tsx (الگوی DataGrid با pagination سمت سرور + ListToolbar)
'use client'

import { useMemo, useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import {
  ColumnDef,
  getCoreRowModel,
  getPaginationRowModel,
  PaginationState,
  SortingState,
  useReactTable,
} from '@tanstack/react-table'
import { toJalaliDateTime } from '@atlas/persian-date'
import { ListToolbar } from '@/components/common/list-toolbar'
import { EmptyState } from '@/components/common/empty-state'
import { VehiclePlate } from '@/components/common/vehicle-plate'
import { useDebouncedSearch } from '@/hooks/use-debounced-search'
import { useVehiclesList } from '@/hooks/use-vehicles'
import { vehicleTypeLabels } from '@/lib/constants/vehicle'
import { Badge } from '@/components/ui/badge'
import { Card, CardFooter, CardHeader, CardTable } from '@/components/ui/card'
import { DataGrid } from '@/components/ui/data-grid'
import { DataGridColumnHeader } from '@/components/ui/data-grid-column-header'
import { DataGridPagination } from '@/components/ui/data-grid-pagination'
import { DataGridTable } from '@/components/ui/data-grid-table'
import { ScrollArea, ScrollBar } from '@/components/ui/scroll-area'
import { Skeleton } from '@/components/ui/skeleton'
import { VehicleFilterForm } from './vehicle-filter-form'

export interface VehicleFilterState {
  type: 'CAR' | 'MOTORCYCLE'
  carLeftDigits: string
  carLetter: string
  carRightDigits: string
  carRegionCode: string
  motoTopDigits: string
  motoBottomDigits: string
}

const initialPlateFilter: VehicleFilterState = {
  type: 'CAR',
  carLeftDigits: '',
  carLetter: '',
  carRightDigits: '',
  carRegionCode: '',
  motoTopDigits: '',
  motoBottomDigits: '',
}

interface Supervisor {
  firstName: string
  lastName: string
  nationalCode: string | null
  mobile: string | null
}

interface VehicleRow {
  id: string
  type: string
  carLeftDigits: string | null
  carLetter: string | null
  carRightDigits: string | null
  carRegionCode: string | null
  motoTopDigits: string | null
  motoBottomDigits: string | null
  note: string | null
  createdAt: string
  group: { id: string; code: number; supervisor: Supervisor | null }
}

export function VehiclesTable() {
  const router = useRouter()
  const [pagination, setPagination] = useState<PaginationState>({ pageIndex: 0, pageSize: 10 })
  const [sorting, setSorting] = useState<SortingState>([{ id: 'createdAt', desc: true }])
  const { search, debouncedSearch, setSearch } = useDebouncedSearch()
  const [plateFilter, setPlateFilter] = useState<VehicleFilterState>(initialPlateFilter)

  const hasPlateFilter =
    !!plateFilter.carLeftDigits || !!plateFilter.carLetter || !!plateFilter.carRightDigits ||
    !!plateFilter.carRegionCode || !!plateFilter.motoTopDigits || !!plateFilter.motoBottomDigits

  useEffect(() => {
    setPagination((p) => ({ ...p, pageIndex: 0 }))
  }, [debouncedSearch, plateFilter])

  const { data, isLoading } = useVehiclesList({
    type: plateFilter.type,
    carLeftDigits: plateFilter.carLeftDigits || undefined,
    carLetter: plateFilter.carLetter || undefined,
    carRightDigits: plateFilter.carRightDigits || undefined,
    carRegionCode: plateFilter.carRegionCode || undefined,
    motoTopDigits: plateFilter.motoTopDigits || undefined,
    motoBottomDigits: plateFilter.motoBottomDigits || undefined,
    search: debouncedSearch,
    sortBy: sorting[0]?.id,
    sortOrder: sorting[0]?.desc ? 'desc' : 'asc',
    page: pagination.pageIndex + 1,
    pageSize: pagination.pageSize,
  })

  const items: VehicleRow[] = data?.data?.items ?? []
  const total: number = data?.data?.total ?? 0

  const columns = useMemo<ColumnDef<VehicleRow>[]>(() => [
    {
      accessorKey: 'type',
      id: 'type',
      header: ({ column }) => <DataGridColumnHeader title="نوع" visibility column={column} />,
      cell: ({ row }) => <Badge variant="secondary">{vehicleTypeLabels[row.original.type]}</Badge>,
      meta: { headerTitle: 'نوع', skeleton: <Skeleton className="h-5 w-16" /> },
      size: 100,
      enableSorting: true,
    },
    {
      id: 'plate',
      header: ({ column }) => <DataGridColumnHeader title="پلاک" column={column} />,
      cell: ({ row }) =>
        row.original.type === 'CAR' ? (
          <VehiclePlate
            type="CAR"
            carLeftDigits={row.original.carLeftDigits}
            carLetter={row.original.carLetter}
            carRightDigits={row.original.carRightDigits}
            carRegionCode={row.original.carRegionCode}
          />
        ) : (
          <VehiclePlate type="MOTORCYCLE" motoTopDigits={row.original.motoTopDigits} motoBottomDigits={row.original.motoBottomDigits} />
        ),
      meta: { headerTitle: 'پلاک', skeleton: <Skeleton className="h-8 w-28" /> },
      size: 160,
      enableSorting: false,
      enableHiding: false,
    },
    {
      accessorKey: 'group',
      id: 'group',
      header: ({ column }) => <DataGridColumnHeader title="گروه" visibility column={column} />,
      cell: ({ row }) => <span className="font-mono text-xs">#{row.original.group.code}</span>,
      meta: { headerTitle: 'گروه', skeleton: <Skeleton className="h-4 w-12" /> },
      size: 80,
      enableSorting: true,
    },
    {
      id: 'owner',
      header: ({ column }) => <DataGridColumnHeader title="صاحب (سرپرست گروه)" visibility column={column} />,
      cell: ({ row }) => {
        const s = row.original.group.supervisor
        return s ? (
          <div className="flex flex-col">
            <span className="text-sm font-medium">{s.firstName} {s.lastName}</span>
            <span className="text-xs text-muted-foreground">
              {[s.nationalCode ? `کد ملی ${s.nationalCode}` : null, s.mobile ?? null].filter(Boolean).join(' | ')}
            </span>
          </div>
        ) : (
          <span className="text-xs text-muted-foreground">—</span>
        )
      },
      meta: { headerTitle: 'صاحب', skeleton: <Skeleton className="h-4 w-32" /> },
      size: 220,
      enableSorting: false,
    },
    {
      accessorKey: 'note',
      id: 'note',
      header: ({ column }) => <DataGridColumnHeader title="توضیح" visibility column={column} />,
      cell: ({ row }) => <span className="text-xs text-muted-foreground">{row.original.note ?? '—'}</span>,
      meta: { headerTitle: 'توضیح', skeleton: <Skeleton className="h-4 w-24" /> },
      size: 160,
      enableSorting: true,
    },
    {
      accessorKey: 'createdAt',
      id: 'createdAt',
      header: ({ column }) => <DataGridColumnHeader title="زمان ثبت" visibility column={column} />,
      cell: ({ row }) => <span className="text-xs text-muted-foreground">{toJalaliDateTime(row.original.createdAt)}</span>,
      meta: { headerTitle: 'زمان ثبت', skeleton: <Skeleton className="h-4 w-24" /> },
      size: 150,
      enableSorting: true,
    },
  ], [])

  const [columnOrder, setColumnOrder] = useState<string[]>(() => columns.map((col) => col.id as string))

  const table = useReactTable({
    columns,
    data: items,
    pageCount: Math.ceil(total / pagination.pageSize),
    getRowId: (row) => row.id,
    state: { pagination, sorting, columnOrder },
    columnResizeMode: 'onChange',
    onPaginationChange: setPagination,
    onSortingChange: setSorting,
    onColumnOrderChange: setColumnOrder,
    getCoreRowModel: getCoreRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    manualPagination: true,
    manualSorting: true,
  })

  if (!isLoading && items.length === 0 && !debouncedSearch && !hasPlateFilter) {
    return (
      <EmptyState
        title="هنوز خودرویی ثبت نشده"
        description="پس از ثبت خودرو در بخش پذیرش، فهرست آن‌ها در اینجا نمایش داده می‌شود"
        illustration="2"
      />
    )
  }

  return (
    <DataGrid
      table={table}
      recordCount={total}
      isLoading={isLoading}
      onRowClick={(row) => router.push(`/dashboard/guests/groups/${row.group.id}`)}
      tableLayout={{
        columnsResizable: true,
        columnsPinnable: true,
        columnsMovable: true,
        columnsVisibility: true,
      }}
    >
      <Card>
        <CardHeader className="flex-col sm:flex-row items-stretch sm:items-center py-5 gap-2.5">
          <ListToolbar
            search={search}
            onSearch={setSearch}
            searchPlaceholder="جستجو با نام صاحب، کد ملی، موبایل، شماره گروه یا پلاک..."
            searchClassName="ps-9 w-full sm:w-80"
            extra={
              <VehicleFilterForm
                value={plateFilter}
                onChange={setPlateFilter}
                onReset={() => setPlateFilter((p) => ({ ...initialPlateFilter, type: p.type }))}
              />
            }
          />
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
  )
}
