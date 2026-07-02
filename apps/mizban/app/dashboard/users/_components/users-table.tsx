// Source: apps/mizban/app/dashboard/_components/persons-table.tsx (الگوی DataGrid با pagination/جستجوی سمت سرور)
'use client'

import { useMemo, useState, useEffect } from 'react'
import {
  ColumnDef,
  getCoreRowModel,
  getPaginationRowModel,
  PaginationState,
  useReactTable,
} from '@tanstack/react-table'
import { toJalaliDateTime } from '@atlas/persian-date'
import { ListToolbar } from '@/components/common/list-toolbar'
import { useDebouncedSearch } from '@/hooks/use-debounced-search'
import { useUsersList, useSetUserActive } from '@/hooks/use-users'
import { roleLabels } from '@/lib/constants/tenant'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardFooter, CardHeader, CardTable } from '@/components/ui/card'
import { DataGrid } from '@/components/ui/data-grid'
import { DataGridColumnHeader } from '@/components/ui/data-grid-column-header'
import { DataGridPagination } from '@/components/ui/data-grid-pagination'
import { DataGridTable } from '@/components/ui/data-grid-table'
import { Skeleton } from '@/components/ui/skeleton'

interface UserRow {
  id: string
  fullName: string
  username: string
  role: string
  active: boolean
  createdAt: string
}

export function UsersTable() {
  const [pagination, setPagination] = useState<PaginationState>({ pageIndex: 0, pageSize: 10 })
  const { search, debouncedSearch, setSearch } = useDebouncedSearch()
  const setActiveMutation = useSetUserActive()

  useEffect(() => {
    setPagination((p) => ({ ...p, pageIndex: 0 }))
  }, [debouncedSearch])

  const { data, isLoading } = useUsersList({
    page: pagination.pageIndex + 1,
    pageSize: pagination.pageSize,
    search: debouncedSearch,
  })

  const items: UserRow[] = data?.data?.items ?? []
  const total: number = data?.data?.total ?? 0

  const columns = useMemo<ColumnDef<UserRow>[]>(() => [
    {
      id: 'fullName',
      header: ({ column }) => <DataGridColumnHeader title="نام" column={column} />,
      cell: ({ row }) => <span className="font-medium text-sm">{row.original.fullName}</span>,
      meta: { skeleton: <Skeleton className="h-4 w-32" /> },
      size: 200,
      enableSorting: false,
    },
    {
      accessorKey: 'username',
      id: 'username',
      header: ({ column }) => <DataGridColumnHeader title="نام کاربری" column={column} />,
      cell: ({ row }) => <span className="font-mono text-xs">{row.original.username}</span>,
      meta: { skeleton: <Skeleton className="h-4 w-24" /> },
      size: 150,
      enableSorting: false,
    },
    {
      id: 'role',
      header: ({ column }) => <DataGridColumnHeader title="نقش" column={column} />,
      cell: ({ row }) => <Badge variant="outline">{roleLabels[row.original.role] ?? row.original.role}</Badge>,
      meta: { skeleton: <Skeleton className="h-5 w-20" /> },
      size: 130,
      enableSorting: false,
    },
    {
      id: 'active',
      header: ({ column }) => <DataGridColumnHeader title="وضعیت" column={column} />,
      cell: ({ row }) =>
        row.original.active ? (
          <Badge variant="success">فعال</Badge>
        ) : (
          <Badge variant="destructive">غیرفعال</Badge>
        ),
      meta: { skeleton: <Skeleton className="h-5 w-14" /> },
      size: 100,
      enableSorting: false,
    },
    {
      accessorKey: 'createdAt',
      id: 'createdAt',
      header: ({ column }) => <DataGridColumnHeader title="تاریخ ایجاد" column={column} />,
      cell: ({ row }) => <span className="text-xs text-muted-foreground">{toJalaliDateTime(row.original.createdAt)}</span>,
      meta: { skeleton: <Skeleton className="h-4 w-24" /> },
      size: 150,
      enableSorting: false,
    },
    {
      id: 'actions',
      header: () => null,
      cell: ({ row }) => {
        const u = row.original
        return (
          <Button
            variant="outline"
            size="sm"
            disabled={setActiveMutation.isPending}
            onClick={() => setActiveMutation.mutate({ id: u.id, active: !u.active })}
          >
            {u.active ? 'غیرفعال‌سازی' : 'فعال‌سازی'}
          </Button>
        )
      },
      size: 130,
      enableSorting: false,
      enableHiding: false,
    },
  ], [setActiveMutation])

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

  return (
    <DataGrid table={table} recordCount={total} isLoading={isLoading}>
      <Card>
        <CardHeader className="flex-col sm:flex-row items-stretch sm:items-center py-5 gap-2.5">
          <ListToolbar
            search={search}
            onSearch={setSearch}
            searchPlaceholder="جستجو با نام یا نام کاربری..."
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
