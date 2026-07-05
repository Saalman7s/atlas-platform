// Source: apps/etebar/app/dashboard/expenses/_components/expenses-table.tsx (الگوی DataGrid) + apps/etebar/app/dashboard/personnel/_components/personnel-table.tsx (ستون نام با UserAvatar)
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
import { ListToolbar } from '@/components/common/list-toolbar'
import { EmptyState } from '@/components/common/empty-state'
import { useDebouncedSearch } from '@/hooks/use-debounced-search'
import { usePersonsList } from '@/hooks/use-dashboard'
import { genderLabels, ageGroupLabels } from '@/lib/constants/person'
import { Badge } from '@/components/ui/badge'
import { UserAvatar } from '@/components/ui/user-avatar'
import { Card, CardFooter, CardHeader, CardTable } from '@/components/ui/card'
import { DataGrid } from '@/components/ui/data-grid'
import { DataGridColumnHeader } from '@/components/ui/data-grid-column-header'
import { DataGridPagination } from '@/components/ui/data-grid-pagination'
import { DataGridTable } from '@/components/ui/data-grid-table'
import { Skeleton } from '@/components/ui/skeleton'

interface PersonRow {
  id: string
  firstName: string
  lastName: string
  nationalCode: string | null
  gender: string
  ageGroup: string
  isSupervisor: boolean
  createdAt: string
  photoUrl: string | null
  group: { id: string; code: number }
  card: { number: number } | null
  mobile: string | null
}

export function PersonsTable() {
  const router = useRouter()
  const [pagination, setPagination] = useState<PaginationState>({ pageIndex: 0, pageSize: 10 })
  const { search, debouncedSearch, setSearch } = useDebouncedSearch()

  useEffect(() => {
    setPagination((p) => ({ ...p, pageIndex: 0 }))
  }, [debouncedSearch])

  const { data, isLoading } = usePersonsList({
    page: pagination.pageIndex + 1,
    pageSize: pagination.pageSize,
    search: debouncedSearch,
  })

  const items: PersonRow[] = data?.data?.items ?? []
  const total: number = data?.data?.total ?? 0

  const columns = useMemo<ColumnDef<PersonRow>[]>(() => [
    {
      id: 'name',
      header: ({ column }) => <DataGridColumnHeader title="نام" column={column} />,
      cell: ({ row }) => (
        <div className="flex items-center gap-2">
          <UserAvatar
            name={`${row.original.firstName} ${row.original.lastName}`}
            image={row.original.photoUrl ? `/api/reception/persons/${row.original.id}/photo` : undefined}
            size="sm"
          />
          <span className="font-medium text-sm">{row.original.firstName} {row.original.lastName}</span>
          {row.original.isSupervisor && <Badge variant="outline" className="ms-2">سرپرست</Badge>}
        </div>
      ),
      meta: { skeleton: <Skeleton className="h-4 w-32" /> },
      size: 240,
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
      accessorKey: 'mobilePhone',
      id: 'mobilePhone',
      header: ({ column }) => <DataGridColumnHeader title="موبایل" column={column} />,
      cell: ({ row }) => <span className="font-mono text-xs">{row.original.mobile ?? '—'}</span>,
      meta: { skeleton: <Skeleton className="h-4 w-24" /> },
      size: 120,
      enableSorting: false,
    },
    {
      accessorKey: 'nationalCode',
      id: 'nationalCode',
      header: ({ column }) => <DataGridColumnHeader title="کد ملی" column={column} />,
      cell: ({ row }) => <span className="font-mono text-xs">{row.original.nationalCode ?? '—'}</span>,
      meta: { skeleton: <Skeleton className="h-4 w-24" /> },
      size: 120,
      enableSorting: false,
    },
    {
      id: 'gender',
      header: ({ column }) => <DataGridColumnHeader title="جنسیت" column={column} />,
      cell: ({ row }) => <Badge variant="secondary">{genderLabels[row.original.gender]}</Badge>,
      meta: { skeleton: <Skeleton className="h-5 w-14" /> },
      size: 90,
      enableSorting: false,
    },
    {
      id: 'ageGroup',
      header: ({ column }) => <DataGridColumnHeader title="رده‌ی سنی" column={column} />,
      cell: ({ row }) => <Badge variant="outline">{ageGroupLabels[row.original.ageGroup]}</Badge>,
      meta: { skeleton: <Skeleton className="h-5 w-20" /> },
      size: 120,
      enableSorting: false,
    },
    {
      id: 'card',
      header: ({ column }) => <DataGridColumnHeader title="کارت" column={column} />,
      cell: ({ row }) =>
        row.original.card ? (
          <Badge variant="primary">کارت #{row.original.card.number}</Badge>
        ) : (
          <Badge variant="outline">بدون کارت</Badge>
        ),
      meta: { skeleton: <Skeleton className="h-5 w-16" /> },
      size: 110,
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

  if (!isLoading && items.length === 0 && !debouncedSearch) {
    return (
      <EmptyState
        title="هنوز فردی ثبت نشده"
        description="پس از پذیرش گروه‌ها، افراد در اینجا نمایش داده می‌شوند"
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
        <CardHeader className="flex-col sm:flex-row items-stretch sm:items-center py-5 gap-2.5">
          <ListToolbar
            search={search}
            onSearch={setSearch}
            searchPlaceholder="جستجو با نام، کد ملی یا شماره کارت..."
            searchClassName="ps-9 w-full sm:w-72"
          />
        </CardHeader>
        <CardTable>
          <DataGridTable />
        </CardTable>
        <CardFooter>
          <DataGridPagination />
        </CardFooter>
      </Card>
    </DataGrid>
  )
}
