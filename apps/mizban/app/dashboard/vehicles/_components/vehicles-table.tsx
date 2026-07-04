// Source: apps/mizban/app/dashboard/guests/_components/persons-table.tsx (الگوی DataGrid با pagination سمت سرور)
'use client'

import { useMemo, useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import {
  ColumnDef,
  getCoreRowModel,
  getPaginationRowModel,
  PaginationState,
  useReactTable,
} from '@tanstack/react-table'
import { toJalaliDateTime } from '@atlas/persian-date'
import { EmptyState } from '@/components/common/empty-state'
import { VehiclePlate } from '@/components/common/vehicle-plate'
import { useVehiclesList } from '@/hooks/use-vehicles'
import { vehicleTypeLabels } from '@/lib/constants/vehicle'
import { Badge } from '@/components/ui/badge'
import { Card, CardFooter, CardTable } from '@/components/ui/card'
import { DataGrid } from '@/components/ui/data-grid'
import { DataGridColumnHeader } from '@/components/ui/data-grid-column-header'
import { DataGridPagination } from '@/components/ui/data-grid-pagination'
import { DataGridTable } from '@/components/ui/data-grid-table'
import { ScrollArea, ScrollBar } from '@/components/ui/scroll-area'
import { Skeleton } from '@/components/ui/skeleton'
import type { VehicleFilterState } from './vehicles-panel'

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

export function VehiclesTable({ filter }: { filter: VehicleFilterState }) {
  const router = useRouter()
  const [pagination, setPagination] = useState<PaginationState>({ pageIndex: 0, pageSize: 10 })

  useEffect(() => {
    setPagination((p) => ({ ...p, pageIndex: 0 }))
  }, [filter])

  const { data, isLoading } = useVehiclesList({
    type: filter.type,
    carLeftDigits: filter.carLeftDigits || undefined,
    carLetter: filter.carLetter || undefined,
    carRightDigits: filter.carRightDigits || undefined,
    carRegionCode: filter.carRegionCode || undefined,
    motoTopDigits: filter.motoTopDigits || undefined,
    motoBottomDigits: filter.motoBottomDigits || undefined,
    page: pagination.pageIndex + 1,
    pageSize: pagination.pageSize,
  })

  const items: VehicleRow[] = data?.data?.items ?? []
  const total: number = data?.data?.total ?? 0

  const columns = useMemo<ColumnDef<VehicleRow>[]>(() => [
    {
      id: 'type',
      header: ({ column }) => <DataGridColumnHeader title="نوع" column={column} />,
      cell: ({ row }) => <Badge variant="secondary">{vehicleTypeLabels[row.original.type]}</Badge>,
      meta: { skeleton: <Skeleton className="h-5 w-16" /> },
      size: 100,
      enableSorting: false,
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
      meta: { skeleton: <Skeleton className="h-8 w-28" /> },
      size: 160,
      enableSorting: false,
    },
    {
      id: 'group',
      header: ({ column }) => <DataGridColumnHeader title="گروه" column={column} />,
      cell: ({ row }) => <span className="font-mono text-xs">#{row.original.group.code}</span>,
      meta: { skeleton: <Skeleton className="h-4 w-12" /> },
      size: 80,
      enableSorting: false,
    },
    {
      id: 'owner',
      header: ({ column }) => <DataGridColumnHeader title="صاحب (سرپرست گروه)" column={column} />,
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
      meta: { skeleton: <Skeleton className="h-4 w-32" /> },
      size: 220,
      enableSorting: false,
    },
    {
      id: 'note',
      header: ({ column }) => <DataGridColumnHeader title="توضیح" column={column} />,
      cell: ({ row }) => <span className="text-xs text-muted-foreground">{row.original.note ?? '—'}</span>,
      meta: { skeleton: <Skeleton className="h-4 w-24" /> },
      size: 160,
      enableSorting: false,
    },
    {
      accessorKey: 'createdAt',
      id: 'createdAt',
      header: ({ column }) => <DataGridColumnHeader title="زمان ثبت" column={column} />,
      cell: ({ row }) => <span className="text-xs text-muted-foreground">{toJalaliDateTime(row.original.createdAt)}</span>,
      meta: { skeleton: <Skeleton className="h-4 w-24" /> },
      size: 150,
      enableSorting: false,
    },
  ], [])

  const table = useReactTable({
    columns,
    data: items,
    pageCount: Math.ceil(total / pagination.pageSize),
    getRowId: (row) => row.id,
    state: { pagination },
    onPaginationChange: setPagination,
    getCoreRowModel: getCoreRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    manualPagination: true,
  })

  const hasFilter =
    !!filter.carLeftDigits || !!filter.carLetter || !!filter.carRightDigits || !!filter.carRegionCode ||
    !!filter.motoTopDigits || !!filter.motoBottomDigits

  if (!isLoading && items.length === 0 && !hasFilter) {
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
    >
      <Card>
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
