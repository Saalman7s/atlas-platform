// Source: apps/mizban/app/dashboard/_components/persons-table.tsx (الگوی DataGrid با pagination/جستجوی سمت سرور)
'use client'

import { useMemo, useState, useEffect, useCallback } from 'react'
import {
  ColumnDef,
  getCoreRowModel,
  getPaginationRowModel,
  PaginationState,
  useReactTable,
} from '@tanstack/react-table'
import { MoreVertical } from 'lucide-react'
import { toJalaliDateTime } from '@atlas/persian-date'
import { ListToolbar } from '@/components/common/list-toolbar'
import { useDebouncedSearch } from '@/hooks/use-debounced-search'
import { useUsersList, useSetUserActive } from '@/hooks/use-users'
import { useCurrentUser } from '@/hooks/use-current-user'
import { roleLabels, moduleLabels } from '@/lib/constants/tenant'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardFooter, CardHeader, CardTable } from '@/components/ui/card'
import { DataGrid } from '@/components/ui/data-grid'
import { DataGridColumnHeader } from '@/components/ui/data-grid-column-header'
import { DataGridPagination } from '@/components/ui/data-grid-pagination'
import { DataGridTable } from '@/components/ui/data-grid-table'
import { ScrollArea, ScrollBar } from '@/components/ui/scroll-area'
import { Skeleton } from '@/components/ui/skeleton'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { EditAccessDialog } from './edit-access-dialog'
import { EditNameDialog } from './edit-name-dialog'
import { ChangePasswordDialog } from './change-password-dialog'
import { DeleteUserDialog } from './delete-user-dialog'

interface UserRow {
  id: string
  fullName: string
  username: string
  role: string
  modules: string[]
  active: boolean
  createdAt: string
}

export function UsersTable() {
  const [pagination, setPagination] = useState<PaginationState>({ pageIndex: 0, pageSize: 10 })
  const { search, debouncedSearch, setSearch } = useDebouncedSearch()
  const setActiveMutation = useSetUserActive()
  const { user: viewer } = useCurrentUser()
  const [editingAccessUser, setEditingAccessUser] = useState<UserRow | null>(null)
  const [editingNameUser, setEditingNameUser] = useState<UserRow | null>(null)
  const [changingPasswordUser, setChangingPasswordUser] = useState<UserRow | null>(null)
  const [deletingUser, setDeletingUser] = useState<UserRow | null>(null)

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
  const primaryAdminId: string | null = data?.data?.primaryAdminId ?? null
  const viewerIsPrimaryAdmin: boolean = data?.data?.viewerIsPrimaryAdmin ?? false

  const canManage = useCallback((u: UserRow) => {
    if (u.id === viewer?.id) return false
    if (u.id === primaryAdminId) return false
    if (u.role === 'ADMIN' && !viewerIsPrimaryAdmin) return false
    return true
  }, [viewer?.id, primaryAdminId, viewerIsPrimaryAdmin])

  const columns = useMemo<ColumnDef<UserRow>[]>(() => [
    {
      id: 'fullName',
      header: ({ column }) => <DataGridColumnHeader title="نام" column={column} />,
      cell: ({ row }) => (
        <span className="font-medium text-sm">
          {row.original.fullName}
          {row.original.id === primaryAdminId && (
            <Badge variant="outline" className="ms-2 text-[10px]">مدیر اصلی</Badge>
          )}
        </span>
      ),
      meta: { skeleton: <Skeleton className="h-4 w-32" /> },
      size: 220,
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
      id: 'modules',
      header: ({ column }) => <DataGridColumnHeader title="ماژول‌ها" column={column} />,
      cell: ({ row }) => {
        const modules = row.original.modules
        if (row.original.role !== 'OPERATOR' || modules.length === 0) {
          return <span className="text-xs text-muted-foreground">—</span>
        }
        return (
          <div className="flex flex-wrap gap-1">
            {modules.map((m) => (
              <Badge key={m} variant="secondary" className="text-[10px]">{moduleLabels[m] ?? m}</Badge>
            ))}
          </div>
        )
      },
      meta: { skeleton: <Skeleton className="h-5 w-24" /> },
      size: 180,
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
        if (!canManage(u)) return <span className="text-xs text-muted-foreground">—</span>

        return (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" mode="icon" size="sm">
                <MoreVertical className="size-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem onClick={() => setEditingAccessUser(u)}>ویرایش دسترسی</DropdownMenuItem>
              <DropdownMenuItem onClick={() => setEditingNameUser(u)}>ویرایش نام</DropdownMenuItem>
              <DropdownMenuItem onClick={() => setChangingPasswordUser(u)}>تغییر کلمه عبور</DropdownMenuItem>
              <DropdownMenuItem
                disabled={setActiveMutation.isPending}
                onClick={() => setActiveMutation.mutate({ id: u.id, active: !u.active })}
              >
                {u.active ? 'غیرفعال‌سازی' : 'فعال‌سازی'}
              </DropdownMenuItem>
              <DropdownMenuItem variant="destructive" onClick={() => setDeletingUser(u)}>حذف کاربر</DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        )
      },
      size: 70,
      enableSorting: false,
      enableHiding: false,
    },
  ], [setActiveMutation, primaryAdminId, canManage])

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
          <ScrollArea>
            <DataGridTable />
            <ScrollBar orientation="horizontal" />
          </ScrollArea>
        </CardTable>
        <CardFooter>
          <DataGridPagination />
        </CardFooter>
      </Card>
      <EditAccessDialog
        open={!!editingAccessUser}
        onOpenChange={(open) => { if (!open) setEditingAccessUser(null) }}
        user={editingAccessUser}
      />
      <EditNameDialog
        open={!!editingNameUser}
        onOpenChange={(open) => { if (!open) setEditingNameUser(null) }}
        user={editingNameUser}
      />
      <ChangePasswordDialog
        open={!!changingPasswordUser}
        onOpenChange={(open) => { if (!open) setChangingPasswordUser(null) }}
        user={changingPasswordUser}
      />
      <DeleteUserDialog
        open={!!deletingUser}
        onOpenChange={(open) => { if (!open) setDeletingUser(null) }}
        user={deletingUser}
      />
    </DataGrid>
  )
}
