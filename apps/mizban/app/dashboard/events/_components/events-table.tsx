// Source: apps/etebar/app/dashboard/contracts/_components/contracts-table.tsx (ساختار DataGrid)
'use client'

import { useMemo, useState } from 'react'
import {
  ColumnDef,
  getCoreRowModel,
  getPaginationRowModel,
  PaginationState,
  useReactTable,
} from '@tanstack/react-table'
import { toJalali } from '@atlas/persian-date'
import { Button } from '@/components/ui/button'
import { KeenIcon } from '@/components/ui/keenicons'
import { Card, CardFooter, CardHeader, CardHeading, CardTitle, CardTable } from '@/components/ui/card'
import { DataGrid } from '@/components/ui/data-grid'
import { DataGridColumnHeader } from '@/components/ui/data-grid-column-header'
import { DataGridPagination } from '@/components/ui/data-grid-pagination'
import { DataGridTable } from '@/components/ui/data-grid-table'
import { Skeleton } from '@/components/ui/skeleton'
import { useActivateEvent, useEventList } from '@/hooks/use-events'
import { EventStatusBadge } from './event-status-badge'
import { EventFormSheet, type EventFormValues } from './event-form-sheet'

interface EventRow {
  id: string
  name: string
  startDate: string
  endDate: string
  cardStart: number
  cardEnd: number
  status: string
  breakfastStart: string
  breakfastEnd: string
  lunchStart: string
  lunchEnd: string
  dinnerStart: string
  dinnerEnd: string
}

export function EventsTable() {
  const { data, isLoading } = useEventList()
  const activateMutation = useActivateEvent()
  const [pagination, setPagination] = useState<PaginationState>({ pageIndex: 0, pageSize: 10 })
  const [editTarget, setEditTarget] = useState<EventFormValues | null>(null)

  const items: EventRow[] = data?.data ?? []

  const columns = useMemo<ColumnDef<EventRow>[]>(() => [
    {
      accessorKey: 'name',
      id: 'name',
      header: ({ column }) => <DataGridColumnHeader title="نام دوره" column={column} />,
      cell: ({ row }) => <span className="font-medium text-sm">{row.original.name}</span>,
      meta: { skeleton: <Skeleton className="h-4 w-32" /> },
      size: 220,
    },
    {
      accessorKey: 'startDate',
      id: 'startDate',
      header: ({ column }) => <DataGridColumnHeader title="شروع" column={column} />,
      cell: ({ row }) => <span className="text-xs text-muted-foreground">{toJalali(row.original.startDate)}</span>,
      meta: { skeleton: <Skeleton className="h-4 w-20" /> },
      size: 110,
    },
    {
      accessorKey: 'endDate',
      id: 'endDate',
      header: ({ column }) => <DataGridColumnHeader title="پایان" column={column} />,
      cell: ({ row }) => <span className="text-xs text-muted-foreground">{toJalali(row.original.endDate)}</span>,
      meta: { skeleton: <Skeleton className="h-4 w-20" /> },
      size: 110,
    },
    {
      id: 'cards',
      header: ({ column }) => <DataGridColumnHeader title="بازه‌ی کارت" column={column} />,
      cell: ({ row }) => <span className="font-mono text-xs">{row.original.cardStart} – {row.original.cardEnd}</span>,
      meta: { skeleton: <Skeleton className="h-4 w-16" /> },
      size: 120,
      enableSorting: false,
    },
    {
      accessorKey: 'status',
      id: 'status',
      header: ({ column }) => <DataGridColumnHeader title="وضعیت" column={column} />,
      cell: ({ row }) => <EventStatusBadge status={row.original.status} />,
      meta: { skeleton: <Skeleton className="h-5 w-16" /> },
      size: 100,
      enableSorting: false,
    },
    {
      id: 'actions',
      header: () => null,
      cell: ({ row }) => {
        const e = row.original
        return (
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() =>
                setEditTarget({
                  id: e.id,
                  name: e.name,
                  startDate: e.startDate.slice(0, 10),
                  endDate: e.endDate.slice(0, 10),
                  cardStart: e.cardStart,
                  cardCount: e.cardEnd - e.cardStart + 1,
                  breakfastStart: e.breakfastStart,
                  breakfastEnd: e.breakfastEnd,
                  lunchStart: e.lunchStart,
                  lunchEnd: e.lunchEnd,
                  dinnerStart: e.dinnerStart,
                  dinnerEnd: e.dinnerEnd,
                })
              }
            >
              <KeenIcon icon="pencil" className="me-1 text-xs" />
              ویرایش
            </Button>
            {e.status !== 'ACTIVE' && (
              <Button
                variant="primary"
                size="sm"
                disabled={activateMutation.isPending}
                onClick={() => activateMutation.mutate(e.id)}
              >
                فعال‌سازی
              </Button>
            )}
          </div>
        )
      },
      size: 180,
      enableSorting: false,
      enableHiding: false,
    },
  ], [activateMutation])

  const table = useReactTable({
    columns,
    data: items,
    pageCount: Math.ceil(items.length / pagination.pageSize),
    getRowId: (row) => row.id,
    state: { pagination },
    onPaginationChange: setPagination,
    getCoreRowModel: getCoreRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
  })

  return (
    <>
      <EventFormSheet
        open={!!editTarget}
        onOpenChange={(open) => { if (!open) setEditTarget(null) }}
        event={editTarget}
      />
      <DataGrid table={table} recordCount={items.length} isLoading={isLoading}>
        <Card>
          <CardHeader>
            <CardHeading>
              <CardTitle>دوره‌های تعریف‌شده</CardTitle>
            </CardHeading>
          </CardHeader>
          <CardTable>
            <DataGridTable />
          </CardTable>
          <CardFooter>
            <DataGridPagination />
          </CardFooter>
        </Card>
      </DataGrid>
    </>
  )
}
