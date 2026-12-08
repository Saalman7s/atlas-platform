// Source: apps/mizban/app/dashboard/guests/_components/persons-table.tsx (الگوی DataGrid)
'use client'

import { useMemo, useState, useEffect } from 'react'
import {
  ColumnDef,
  getCoreRowModel,
  getPaginationRowModel,
  PaginationState,
  SortingState,
  useReactTable,
} from '@tanstack/react-table'
import { MoreVertical } from 'lucide-react'
import { toJalaliDateTime } from '@atlas/persian-date'
import { ListToolbar } from '@atlas/ui'
import { EmptyState } from '@atlas/ui'
import { Badge } from '@atlas/ui'
import { Button } from '@atlas/ui'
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
import { genderLabels, presenceStatusLabels } from '@/bonyad/lib/hosting/constants/person'
import { useKhademsList, useIssueKhademCard, useExitKhadem } from '@/bonyad/hooks/use-khadems'
import { KhademFormDialog, type KhademFormData } from './khadem-form-dialog'
import { KhademAttendanceDialog } from './khadem-attendance-dialog'

interface KhademRow {
  id: string
  firstName: string
  lastName: string
  gender: string
  mobile: string | null
  isMinor: boolean
  status: string
  presenceStatus: string
  createdAt: string
  khademDepartment: { id: string; name: string; parentId: string | null } | null
  card: { number: number; status: string } | null
}

export function KhademsTable() {
  const [pagination, setPagination] = useState<PaginationState>({ pageIndex: 0, pageSize: 10 })
  const [sorting, setSorting] = useState<SortingState>([{ id: 'createdAt', desc: true }])
  const { search, debouncedSearch, setSearch } = useDebouncedSearch()
  const [activeFilters, setActiveFilters] = useState<Record<string, string[]>>({})
  const [editing, setEditing] = useState<KhademFormData | null>(null)
  const [attendanceTarget, setAttendanceTarget] = useState<{ id: string; name: string } | null>(null)
  const [exitTarget, setExitTarget] = useState<KhademRow | null>(null)

  const presenceFilter = activeFilters.presence?.[0]

  useEffect(() => {
    setPagination((p) => ({ ...p, pageIndex: 0 }))
  }, [debouncedSearch, presenceFilter])

  const { data, isLoading } = useKhademsList({
    search: debouncedSearch,
    presenceStatus: presenceFilter,
    sortBy: sorting[0]?.id,
    sortOrder: sorting[0]?.desc ? 'desc' : 'asc',
    page: pagination.pageIndex + 1,
    pageSize: pagination.pageSize,
  })

  const items: KhademRow[] = data?.data?.items ?? []
  const total: number = data?.data?.total ?? 0

  const issueCard = useIssueKhademCard()
  const exitKhadem = useExitKhadem()

  function handleFilterChange(key: string, values: string[]) {
    setActiveFilters((prev) => ({ ...prev, [key]: values.slice(-1) }))
  }

  const columns = useMemo<ColumnDef<KhademRow>[]>(() => [
    {
      id: 'name',
      accessorFn: (row) => `${row.firstName} ${row.lastName}`,
      header: ({ column }) => <DataGridColumnHeader title="نام" column={column} />,
      cell: ({ row }) => (
        <div className="flex items-center gap-2">
          <span className="font-medium text-sm">{row.original.firstName} {row.original.lastName}</span>
          {row.original.isMinor && <Badge variant="outline">کودک/نوجوان</Badge>}
        </div>
      ),
      meta: { headerTitle: 'نام', skeleton: <Skeleton className="h-4 w-32" /> },
      size: 220,
      enableSorting: true,
      enableHiding: false,
    },
    {
      accessorKey: 'department',
      id: 'department',
      header: ({ column }) => <DataGridColumnHeader title="بخش" visibility column={column} />,
      cell: ({ row }) => <span className="text-xs">{row.original.khademDepartment?.name ?? '—'}</span>,
      meta: { headerTitle: 'بخش', skeleton: <Skeleton className="h-4 w-24" /> },
      size: 160,
      enableSorting: true,
    },
    {
      accessorKey: 'mobile',
      id: 'mobile',
      header: ({ column }) => <DataGridColumnHeader title="موبایل" visibility column={column} />,
      cell: ({ row }) => <span className="font-mono text-xs">{row.original.mobile ?? '—'}</span>,
      meta: { headerTitle: 'موبایل', skeleton: <Skeleton className="h-4 w-24" /> },
      size: 120,
    },
    {
      accessorKey: 'gender',
      id: 'gender',
      header: ({ column }) => <DataGridColumnHeader title="جنسیت" visibility column={column} />,
      cell: ({ row }) => <Badge variant="secondary">{genderLabels[row.original.gender]}</Badge>,
      meta: { headerTitle: 'جنسیت', skeleton: <Skeleton className="h-5 w-14" /> },
      size: 90,
    },
    {
      accessorKey: 'card',
      id: 'card',
      header: ({ column }) => <DataGridColumnHeader title="کارت" visibility column={column} />,
      cell: ({ row }) =>
        row.original.card ? (
          <Badge variant="primary">کارت #{row.original.card.number}</Badge>
        ) : (
          <Badge variant="outline">بدون کارت</Badge>
        ),
      meta: { headerTitle: 'کارت', skeleton: <Skeleton className="h-5 w-16" /> },
      size: 110,
    },
    {
      accessorKey: 'presenceStatus',
      id: 'presenceStatus',
      header: ({ column }) => <DataGridColumnHeader title="وضعیت حضور" visibility column={column} />,
      cell: ({ row }) => <Badge variant="secondary">{presenceStatusLabels[row.original.presenceStatus] ?? row.original.presenceStatus}</Badge>,
      meta: { headerTitle: 'وضعیت حضور', skeleton: <Skeleton className="h-5 w-20" /> },
      size: 120,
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
    {
      id: 'actions',
      header: '',
      cell: ({ row }) => (
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" mode="icon" size="sm" onClick={(e) => e.stopPropagation()}>
              <MoreVertical className="size-4" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" onClick={(e) => e.stopPropagation()}>
            <DropdownMenuItem
              onClick={() =>
                setEditing({
                  id: row.original.id,
                  firstName: row.original.firstName,
                  lastName: row.original.lastName,
                  gender: row.original.gender as 'MALE' | 'FEMALE',
                  mobile: row.original.mobile,
                  khademDepartmentId: row.original.khademDepartment?.id ?? '',
                  isMinor: row.original.isMinor,
                })
              }
            >
              ویرایش
            </DropdownMenuItem>
            {!row.original.card && (
              <DropdownMenuItem onClick={() => issueCard.mutate(row.original.id)}>صدور کارت</DropdownMenuItem>
            )}
            <DropdownMenuItem
              onClick={() => setAttendanceTarget({ id: row.original.id, name: `${row.original.firstName} ${row.original.lastName}` })}
            >
              مشاهده‌ی تردد
            </DropdownMenuItem>
            {row.original.status === 'ADMITTED' && (
              <DropdownMenuItem variant="destructive" onClick={() => setExitTarget(row.original)}>خروج</DropdownMenuItem>
            )}
          </DropdownMenuContent>
        </DropdownMenu>
      ),
      meta: { skeleton: <Skeleton className="h-8 w-8" /> },
      size: 60,
      enableSorting: false,
      enableHiding: false,
      enableResizing: false,
    },
  ], [issueCard])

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
  const isEmpty = !isLoading && items.length === 0 && !debouncedSearch && !hasActiveFilters

  return (
    <>
      {isEmpty ? (
        <EmptyState
          title="هنوز خادمی ثبت نشده"
          description="با دکمه‌ی «افزودن خادم» اولین خادم این دوره را ثبت کنید"
          illustration="2"
          actionLabel="افزودن خادم"
          onAction={() =>
            setEditing({ id: undefined, firstName: '', lastName: '', gender: 'MALE', mobile: '', khademDepartmentId: '', isMinor: false })
          }
        />
      ) : (
      <DataGrid
        table={table}
        recordCount={total}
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
              searchPlaceholder="جستجو با نام، موبایل یا شماره کارت..."
              searchClassName="ps-9 w-full sm:w-72"
              filters={[
                {
                  key: 'presence',
                  label: 'وضعیت حضور',
                  options: [
                    { value: 'INSIDE', label: presenceStatusLabels.INSIDE },
                    { value: 'TEMP_OUT', label: presenceStatusLabels.TEMP_OUT },
                    { value: 'NOT_ENTERED', label: presenceStatusLabels.NOT_ENTERED },
                  ],
                },
              ]}
              activeFilters={activeFilters}
              onFilterChange={handleFilterChange}
              extra={
                <Button
                  variant="primary"
                  size="sm"
                  onClick={() =>
                    setEditing({ id: undefined, firstName: '', lastName: '', gender: 'MALE', mobile: '', khademDepartmentId: '', isMinor: false })
                  }
                >
                  افزودن خادم
                </Button>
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
      )}

      <KhademFormDialog khadem={editing} onOpenChange={(o) => !o && setEditing(null)} />
      <KhademAttendanceDialog
        khademId={attendanceTarget?.id ?? null}
        khademName={attendanceTarget?.name}
        onOpenChange={(o) => !o && setAttendanceTarget(null)}
      />

      <AlertDialog open={!!exitTarget} onOpenChange={(o) => !o && setExitTarget(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>خروج خادم</AlertDialogTitle>
            <AlertDialogDescription>
              {exitTarget && `${exitTarget.firstName} ${exitTarget.lastName}`} از دوره خارج می‌شود و کارتش باطل می‌شود. آیا مطمئنید؟
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>انصراف</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                if (exitTarget) exitKhadem.mutate(exitTarget.id)
                setExitTarget(null)
              }}
            >
              تایید و خروج
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  )
}
