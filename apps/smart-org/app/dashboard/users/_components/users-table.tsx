// Source: apps/mizban/app/dashboard/users/_components/users-table.tsx (الگو، مدل Membership)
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
import { Badge } from '@atlas/ui'
import { Button } from '@atlas/ui'
import { Card, CardFooter, CardHeader, CardTable } from '@atlas/ui'
import { DataGrid } from '@atlas/ui'
import { DataGridColumnHeader } from '@atlas/ui'
import { DataGridPagination } from '@atlas/ui'
import { DataGridTable } from '@atlas/ui'
import { ListToolbar } from '@atlas/ui'
import { ScrollArea, ScrollBar } from '@atlas/ui'
import { Skeleton } from '@atlas/ui'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@atlas/ui'
import { useMembersList } from '../_hooks'
import type { MemberRow } from '../_hooks'
import { useCurrentUser } from '@/hooks/use-current-user'
import { ROLE_LABELS, toPersianDigits } from '../_strings'
import { EditMemberDialog } from './edit-member-dialog'
import { ChangePasswordDialog } from './change-password-dialog'
import { DeactivateDialog } from './deactivate-dialog'
import { AiAccessDialog } from './ai-access-dialog'
import { StationScheduleDialog } from './station-schedule-dialog'

// Simple client-side debounce for search
function useDebounce<T>(value: T, delay = 350): T {
  const [debounced, setDebounced] = useState(value)
  useEffect(() => {
    const t = setTimeout(() => setDebounced(value), delay)
    return () => clearTimeout(t)
  }, [value, delay])
  return debounced
}

export function UsersTable() {
  const [pagination, setPagination] = useState<PaginationState>({ pageIndex: 0, pageSize: 20 })
  const [search, setSearch] = useState('')
  const debouncedSearch = useDebounce(search)
  const { user: viewer } = useCurrentUser()

  const [editingMember, setEditingMember] = useState<MemberRow | null>(null)
  const [changingPasswordMember, setChangingPasswordMember] = useState<MemberRow | null>(null)
  const [togglingMember, setTogglingMember] = useState<MemberRow | null>(null)
  const [aiAccessMember, setAiAccessMember] = useState<MemberRow | null>(null)
  const [stationScheduleMember, setStationScheduleMember] = useState<MemberRow | null>(null)

  useEffect(() => {
    setPagination((p) => ({ ...p, pageIndex: 0 }))
  }, [debouncedSearch])

  const { data, isLoading } = useMembersList({
    page: pagination.pageIndex + 1,
    pageSize: pagination.pageSize,
    search: debouncedSearch,
  })

  const items: MemberRow[] = data?.data?.items ?? []
  const total: number = data?.data?.total ?? 0
  const viewerMembershipId: string = data?.data?.viewerMembershipId ?? ''

  // Viewer cannot manage their own row; ADMIN cannot manage OWNERs
  const canManage = useCallback(
    (m: MemberRow) => {
      if (m.id === viewerMembershipId) return false
      if (viewer?.role === 'ADMIN' && m.role === 'OWNER') return false
      return true
    },
    [viewerMembershipId, viewer?.role],
  )

  const columns = useMemo<ColumnDef<MemberRow>[]>(
    () => [
      {
        id: 'fullName',
        header: ({ column }) => <DataGridColumnHeader title="نام" column={column} />,
        cell: ({ row }) => (
          <span className="font-medium text-sm">{row.original.user.fullName}</span>
        ),
        meta: { skeleton: <Skeleton className="h-4 w-32" /> },
        size: 200,
        enableSorting: false,
      },
      {
        id: 'mobile',
        header: ({ column }) => <DataGridColumnHeader title="موبایل" column={column} />,
        cell: ({ row }) => (
          <span className="font-mono text-xs dir-ltr" dir="ltr">
            {toPersianDigits(row.original.user.mobile)}
          </span>
        ),
        meta: { skeleton: <Skeleton className="h-4 w-28" /> },
        size: 140,
        enableSorting: false,
      },
      {
        id: 'role',
        header: ({ column }) => <DataGridColumnHeader title="نقش" column={column} />,
        cell: ({ row }) => (
          <Badge variant="outline">{ROLE_LABELS[row.original.role] ?? row.original.role}</Badge>
        ),
        meta: { skeleton: <Skeleton className="h-5 w-20" /> },
        size: 110,
        enableSorting: false,
      },
      {
        id: 'jobTitle',
        header: ({ column }) => <DataGridColumnHeader title="عنوان شغلی" column={column} />,
        cell: ({ row }) => (
          <span className="text-xs text-muted-foreground">
            {row.original.jobTitle ?? '—'}
          </span>
        ),
        meta: { skeleton: <Skeleton className="h-4 w-24" /> },
        size: 160,
        enableSorting: false,
      },
      {
        id: 'active',
        header: ({ column }) => <DataGridColumnHeader title="وضعیت" column={column} />,
        cell: ({ row }) =>
          row.original.isActive ? (
            <Badge variant="success">فعال</Badge>
          ) : (
            <Badge variant="destructive">غیرفعال</Badge>
          ),
        meta: { skeleton: <Skeleton className="h-5 w-14" /> },
        size: 100,
        enableSorting: false,
      },
      {
        id: 'joinedAt',
        header: ({ column }) => <DataGridColumnHeader title="تاریخ عضویت" column={column} />,
        cell: ({ row }) => (
          <span className="text-xs text-muted-foreground">
            {toJalaliDateTime(row.original.joinedAt)}
          </span>
        ),
        meta: { skeleton: <Skeleton className="h-4 w-28" /> },
        size: 150,
        enableSorting: false,
      },
      {
        id: 'actions',
        header: () => null,
        cell: ({ row }) => {
          const m = row.original
          if (!canManage(m)) return <span className="text-xs text-muted-foreground">—</span>

          return (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" mode="icon" size="sm">
                  <MoreVertical className="size-4" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuItem onClick={() => setEditingMember(m)}>ویرایش اطلاعات</DropdownMenuItem>
                <DropdownMenuItem onClick={() => setChangingPasswordMember(m)}>تغییر رمز عبور</DropdownMenuItem>
                <DropdownMenuItem onClick={() => setAiAccessMember(m)}>دسترسی دستیار</DropdownMenuItem>
                {viewer?.role === 'OWNER' && (
                  <DropdownMenuItem onClick={() => setStationScheduleMember(m)}>ایستگاه‌های روزانه</DropdownMenuItem>
                )}
                <DropdownMenuItem onClick={() => setTogglingMember(m)}>
                  {m.isActive ? 'غیرفعال‌سازی' : 'فعال‌سازی'}
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          )
        },
        size: 70,
        enableSorting: false,
        enableHiding: false,
      },
    ],
    [canManage],
  )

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
            searchPlaceholder="جستجو با نام یا موبایل..."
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

      <EditMemberDialog
        open={!!editingMember}
        onOpenChange={(open) => { if (!open) setEditingMember(null) }}
        member={editingMember}
      />
      <ChangePasswordDialog
        open={!!changingPasswordMember}
        onOpenChange={(open) => { if (!open) setChangingPasswordMember(null) }}
        member={changingPasswordMember}
      />
      <DeactivateDialog
        open={!!togglingMember}
        onOpenChange={(open) => { if (!open) setTogglingMember(null) }}
        member={togglingMember}
      />
      <AiAccessDialog
        open={!!aiAccessMember}
        onOpenChange={(open) => { if (!open) setAiAccessMember(null) }}
        member={aiAccessMember}
      />
      <StationScheduleDialog
        open={!!stationScheduleMember}
        onOpenChange={(open) => { if (!open) setStationScheduleMember(null) }}
        member={stationScheduleMember}
      />
    </DataGrid>
  )
}
