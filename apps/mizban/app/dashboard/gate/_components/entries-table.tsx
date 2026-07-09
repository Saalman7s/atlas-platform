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
import { useEntriesList } from '@/hooks/use-gate'
import { entryDirectionLabels, entryDirectionVariants, exitTypeLabels } from '@/lib/constants/entry'
import { genderLabels } from '@/lib/constants/person'
import { Badge } from '@/components/ui/badge'
import { Card, CardFooter, CardHeader, CardTable } from '@/components/ui/card'
import { DataGrid } from '@/components/ui/data-grid'
import { DataGridColumnHeader } from '@/components/ui/data-grid-column-header'
import { DataGridPagination } from '@/components/ui/data-grid-pagination'
import { DataGridTable } from '@/components/ui/data-grid-table'
import { ScrollArea, ScrollBar } from '@/components/ui/scroll-area'
import { Skeleton } from '@/components/ui/skeleton'
import { useDebouncedSearch } from '@/hooks/use-debounced-search'

interface EntryPersonRow {
  id: string
  firstName: string
  lastName: string
  nationalCode: string | null
  isSupervisor: boolean
  group: { id: string; code: number } | null
}

interface EntryRow {
  id: string
  cardNumber: number
  enteredAt: string
  direction: string
  exitType: string | null
  person: EntryPersonRow | null
}

export function EntriesTable() {
  const router = useRouter()
  const [pagination, setPagination] = useState<PaginationState>({ pageIndex: 0, pageSize: 10 })
  const [sorting, setSorting] = useState<SortingState>([{ id: 'enteredAt', desc: true }])
  const { search, debouncedSearch, setSearch } = useDebouncedSearch()
  const [activeFilters, setActiveFilters] = useState<Record<string, string[]>>({})

  const directionFilter = activeFilters.direction?.[0]
  const genderFilter = activeFilters.gender?.[0]

  useEffect(() => {
    setPagination((p) => ({ ...p, pageIndex: 0 }))
  }, [debouncedSearch, directionFilter, genderFilter])

  const { data, isLoading } = useEntriesList({
    page: pagination.pageIndex + 1,
    pageSize: pagination.pageSize,
    search: debouncedSearch,
    direction: directionFilter,
    gender: genderFilter,
    sortBy: sorting[0]?.id,
    sortOrder: sorting[0]?.desc ? 'desc' : 'asc',
  })

  const items: EntryRow[] = data?.data?.items ?? []
  const total: number = data?.data?.total ?? 0

  function handleFilterChange(key: string, values: string[]) {
    setActiveFilters((prev) => ({ ...prev, [key]: values.slice(-1) }))
  }

  const columns = useMemo<ColumnDef<EntryRow>[]>(() => [
    {
      accessorKey: 'cardNumber',
      id: 'cardNumber',
      header: ({ column }) => <DataGridColumnHeader title="کارت" visibility column={column} />,
      cell: ({ row }) => <span className="font-mono text-xs">#{row.original.cardNumber}</span>,
      meta: { headerTitle: 'کارت', skeleton: <Skeleton className="h-4 w-16" /> },
      size: 90,
      enableSorting: true,
    },
    {
      id: 'person',
      accessorFn: (row) => (row.person ? `${row.person.firstName} ${row.person.lastName}` : ''),
      header: ({ column }) => <DataGridColumnHeader title="فرد" column={column} />,
      cell: ({ row }) => {
        const p = row.original.person
        return p ? (
          <div className="flex items-center gap-2">
            <span className="font-medium text-sm">{p.firstName} {p.lastName}</span>
            {p.isSupervisor && <Badge variant="outline" className="ms-2">سرپرست</Badge>}
          </div>
        ) : (
          <span className="text-xs text-muted-foreground">بدون فرد مرتبط</span>
        )
      },
      meta: { headerTitle: 'فرد', skeleton: <Skeleton className="h-4 w-32" /> },
      size: 220,
      enableSorting: false,
      enableHiding: false,
    },
    {
      accessorKey: 'group',
      id: 'group',
      header: ({ column }) => <DataGridColumnHeader title="گروه" visibility column={column} />,
      cell: ({ row }) =>
        row.original.person?.group ? (
          <span className="font-mono text-xs">#{row.original.person.group.code}</span>
        ) : (
          <span className="text-xs text-muted-foreground">—</span>
        ),
      meta: { headerTitle: 'گروه', skeleton: <Skeleton className="h-4 w-12" /> },
      size: 80,
      enableSorting: false,
    },
    {
      accessorKey: 'direction',
      id: 'direction',
      header: ({ column }) => <DataGridColumnHeader title="جهت" visibility column={column} />,
      cell: ({ row }) => (
        <Badge variant={entryDirectionVariants[row.original.direction]}>{entryDirectionLabels[row.original.direction]}</Badge>
      ),
      meta: { headerTitle: 'جهت', skeleton: <Skeleton className="h-5 w-14" /> },
      size: 90,
      enableSorting: true,
    },
    {
      id: 'exitType',
      header: ({ column }) => <DataGridColumnHeader title="نوع خروج" visibility column={column} />,
      cell: ({ row }) =>
        row.original.exitType ? (
          <Badge variant="outline">{exitTypeLabels[row.original.exitType]}</Badge>
        ) : (
          <span className="text-xs text-muted-foreground">—</span>
        ),
      meta: { headerTitle: 'نوع خروج', skeleton: <Skeleton className="h-5 w-16" /> },
      size: 110,
      enableSorting: false,
    },
    {
      accessorKey: 'enteredAt',
      id: 'enteredAt',
      header: ({ column }) => <DataGridColumnHeader title="زمان" visibility column={column} />,
      cell: ({ row }) => <span className="text-xs text-muted-foreground">{toJalaliDateTime(row.original.enteredAt)}</span>,
      meta: { headerTitle: 'زمان', skeleton: <Skeleton className="h-4 w-24" /> },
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

  const hasActiveFilters = Object.values(activeFilters).some((values) => values.length > 0)

  if (!isLoading && items.length === 0 && !debouncedSearch && !hasActiveFilters) {
    return (
      <EmptyState
        title="هنوز ترددی ثبت نشده"
        description="پس از ثبت ورود یا خروج از طریق اسکن کارت، فهرست آن‌ها در اینجا نمایش داده می‌شود"
        illustration="2"
      />
    )
  }

  return (
    <DataGrid
      table={table}
      recordCount={total}
      isLoading={isLoading}
      onRowClick={(row) => row.person?.group && router.push(`/dashboard/guests/groups/${row.person.group.id}`)}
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
            searchPlaceholder="جستجو با نام، کد ملی، موبایل، شماره گروه یا شماره کارت..."
            searchClassName="ps-9 w-full sm:w-80"
            filters={[
              {
                key: 'direction',
                label: 'جهت',
                options: Object.entries(entryDirectionLabels).map(([value, label]) => ({ value, label })),
              },
              {
                key: 'gender',
                label: 'جنسیت',
                options: Object.entries(genderLabels).map(([value, label]) => ({ value, label })),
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
  )
}
