// Source: apps/mizban/app/dashboard/guests/_components/persons-table.tsx (الگوی DataGrid + ListToolbar)
'use client'

import { useMemo, useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import {
  ColumnDef,
  getCoreRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  PaginationState,
  SortingState,
  useReactTable,
} from '@tanstack/react-table'
import { toJalali } from '@atlas/persian-date'
import { MoreVertical } from 'lucide-react'
import { ListToolbar } from '@atlas/ui'
import { Button } from '@atlas/ui'
import { KeenIcon } from '@atlas/ui'
import { Card, CardFooter, CardHeader, CardTable } from '@atlas/ui'
import { DataGrid } from '@atlas/ui'
import { DataGridColumnHeader } from '@atlas/ui'
import { DataGridPagination } from '@atlas/ui'
import { DataGridTable } from '@atlas/ui'
import { ScrollArea, ScrollBar } from '@atlas/ui'
import { Skeleton } from '@atlas/ui'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@atlas/ui'
import {
  AlertDialog, AlertDialogContent, AlertDialogHeader, AlertDialogTitle,
  AlertDialogDescription, AlertDialogFooter, AlertDialogCancel, AlertDialogAction,
} from '@atlas/ui'
import { useDebouncedSearch } from '@/bonyad/hooks/use-debounced-search'
import { useActivateEvent, useCloseEvent, useEventList } from '@/bonyad/hooks/use-events'
import { eventStatusLabels } from '@/bonyad/lib/hosting/constants/event'
import { mealSlotLabels } from '@/bonyad/lib/hosting/constants/meal'
import { EventStatusBadge } from './event-status-badge'
import { EventFormSheet, type EventFormValues } from './event-form-sheet'

interface EventRow {
  id: string
  name: string
  startDate: string
  startSlot: string
  endDate: string
  endSlot: string
  cardStart: number
  cardEnd: number
  khademCardStart: number | null
  khademCardEnd: number | null
  status: string
  breakfastStart: string
  breakfastEnd: string
  lunchStart: string
  lunchEnd: string
  dinnerStart: string
  dinnerEnd: string
}

export function EventsTable() {
  const router = useRouter()
  const { data, isLoading } = useEventList()
  const activateMutation = useActivateEvent()
  const closeMutation = useCloseEvent()
  const [pagination, setPagination] = useState<PaginationState>({ pageIndex: 0, pageSize: 10 })
  const [sorting, setSorting] = useState<SortingState>([{ id: 'startDate', desc: true }])
  const { search, debouncedSearch, setSearch } = useDebouncedSearch()
  const [activeFilters, setActiveFilters] = useState<Record<string, string[]>>({})
  const [editTarget, setEditTarget] = useState<EventFormValues | null>(null)
  const [closeTarget, setCloseTarget] = useState<EventRow | null>(null)

  const statusFilter = activeFilters.status?.[0]

  useEffect(() => {
    setPagination((p) => ({ ...p, pageIndex: 0 }))
  }, [debouncedSearch, statusFilter])

  function handleFilterChange(key: string, values: string[]) {
    setActiveFilters((prev) => ({ ...prev, [key]: values.slice(-1) }))
  }

  const allItems: EventRow[] = data?.data ?? []
  const items = useMemo(
    () =>
      allItems.filter((e) => {
        if (statusFilter && e.status !== statusFilter) return false
        if (debouncedSearch && !e.name.toLowerCase().includes(debouncedSearch.toLowerCase())) return false
        return true
      }),
    [allItems, statusFilter, debouncedSearch]
  )

  const columns = useMemo<ColumnDef<EventRow>[]>(() => [
    {
      accessorKey: 'name',
      id: 'name',
      header: ({ column }) => <DataGridColumnHeader title="نام دوره" visibility column={column} />,
      cell: ({ row }) => <span className="font-medium text-sm">{row.original.name}</span>,
      meta: { headerTitle: 'نام دوره', skeleton: <Skeleton className="h-4 w-32" /> },
      size: 220,
      enableHiding: false,
    },
    {
      accessorKey: 'startDate',
      id: 'startDate',
      header: ({ column }) => <DataGridColumnHeader title="شروع" visibility column={column} />,
      cell: ({ row }) => (
        <span className="text-xs text-muted-foreground">
          {toJalali(row.original.startDate)} — {mealSlotLabels[row.original.startSlot]}
        </span>
      ),
      meta: { headerTitle: 'شروع', skeleton: <Skeleton className="h-4 w-20" /> },
      size: 160,
    },
    {
      accessorKey: 'endDate',
      id: 'endDate',
      header: ({ column }) => <DataGridColumnHeader title="پایان" visibility column={column} />,
      cell: ({ row }) => (
        <span className="text-xs text-muted-foreground">
          {toJalali(row.original.endDate)} — {mealSlotLabels[row.original.endSlot]}
        </span>
      ),
      meta: { headerTitle: 'پایان', skeleton: <Skeleton className="h-4 w-20" /> },
      size: 160,
    },
    {
      accessorFn: (row) => row.cardStart,
      id: 'cards',
      header: ({ column }) => <DataGridColumnHeader title="بازه‌ی کارت" visibility column={column} />,
      cell: ({ row }) => <span className="font-mono text-xs">{row.original.cardStart} – {row.original.cardEnd}</span>,
      meta: { headerTitle: 'بازه‌ی کارت', skeleton: <Skeleton className="h-4 w-16" /> },
      size: 120,
    },
    {
      accessorKey: 'status',
      id: 'status',
      header: ({ column }) => <DataGridColumnHeader title="وضعیت" visibility column={column} />,
      cell: ({ row }) => <EventStatusBadge status={row.original.status} />,
      meta: { headerTitle: 'وضعیت', skeleton: <Skeleton className="h-5 w-16" /> },
      size: 100,
    },
    {
      id: 'actions',
      header: '',
      cell: ({ row }) => {
        const e = row.original
        return (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                variant="ghost"
                mode="icon"
                size="sm"
                onClick={(ev) => ev.stopPropagation()}
              >
                <MoreVertical className="size-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" onClick={(ev) => ev.stopPropagation()}>
              <DropdownMenuItem
                onClick={() =>
                  setEditTarget({
                    id: e.id,
                    name: e.name,
                    startDate: e.startDate.slice(0, 10),
                    startSlot: e.startSlot as EventFormValues['startSlot'],
                    endDate: e.endDate.slice(0, 10),
                    endSlot: e.endSlot as EventFormValues['endSlot'],
                    cardStart: e.cardStart,
                    cardCount: e.cardEnd - e.cardStart + 1,
                    khademCardStart: e.khademCardStart ?? undefined,
                    khademCardCount:
                      e.khademCardStart != null && e.khademCardEnd != null
                        ? e.khademCardEnd - e.khademCardStart + 1
                        : undefined,
                    breakfastStart: e.breakfastStart,
                    breakfastEnd: e.breakfastEnd,
                    lunchStart: e.lunchStart,
                    lunchEnd: e.lunchEnd,
                    dinnerStart: e.dinnerStart,
                    dinnerEnd: e.dinnerEnd,
                  })
                }
              >
                <KeenIcon icon="pencil" className="me-2 size-4" />
                ویرایش
              </DropdownMenuItem>
              {e.status !== 'ACTIVE' && (
                <DropdownMenuItem
                  disabled={activateMutation.isPending}
                  onClick={() => activateMutation.mutate(e.id)}
                >
                  <KeenIcon icon="check" className="me-2 size-4" />
                  فعال‌سازی
                </DropdownMenuItem>
              )}
              {e.status === 'ACTIVE' && (
                <DropdownMenuItem onClick={() => setCloseTarget(e)}>
                  <KeenIcon icon="flag" className="me-2 size-4" />
                  اتمام دوره
                </DropdownMenuItem>
              )}
              <DropdownMenuItem onClick={() => router.push(`/dashboard/hosting/reports/${e.id}`)}>
                <KeenIcon icon="chart-line" className="me-2 size-4" />
                گزارش دوره
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        )
      },
      size: 60,
      enableSorting: false,
      enableHiding: false,
      enableResizing: false,
    },
  ], [activateMutation, router])

  const [columnOrder, setColumnOrder] = useState<string[]>(() => columns.map((col) => col.id as string))

  const table = useReactTable({
    columns,
    data: items,
    pageCount: Math.ceil(items.length / pagination.pageSize),
    getRowId: (row) => row.id,
    state: { pagination, sorting, columnOrder },
    columnResizeMode: 'onChange',
    onPaginationChange: setPagination,
    onSortingChange: setSorting,
    onColumnOrderChange: setColumnOrder,
    getCoreRowModel: getCoreRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    getSortedRowModel: getSortedRowModel(),
  })

  return (
    <>
      <EventFormSheet
        open={!!editTarget}
        onOpenChange={(open) => { if (!open) setEditTarget(null) }}
        event={editTarget}
      />
      <DataGrid
        table={table}
        recordCount={items.length}
        isLoading={isLoading}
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
              searchPlaceholder="جستجو با نام دوره..."
              searchClassName="ps-9 w-full sm:w-72"
              filters={[
                {
                  key: 'status',
                  label: 'وضعیت',
                  options: Object.entries(eventStatusLabels).map(([value, label]) => ({ value, label })),
                },
              ]}
              activeFilters={activeFilters}
              onFilterChange={handleFilterChange}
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
      <AlertDialog open={!!closeTarget} onOpenChange={(open) => { if (!open) setCloseTarget(null) }}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>اتمام دوره «{closeTarget?.name}»</AlertDialogTitle>
            <AlertDialogDescription>
              ثبت‌نام‌های آنلاین پذیرش‌نشده NO_SHOW می‌شوند و دوره بسته خواهد شد. آیا مطمئنید؟
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>لغو</AlertDialogCancel>
            <AlertDialogAction
              disabled={closeMutation.isPending}
              onClick={async () => {
                if (!closeTarget) return
                await closeMutation.mutateAsync(closeTarget.id)
                const id = closeTarget.id
                setCloseTarget(null)
                router.push(`/dashboard/hosting/reports/${id}`)
              }}
            >
              اتمام دوره
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  )
}
