'use client'

import Link from 'next/link'
import { useMemo, useState } from 'react'
import { usePathname, useRouter, useSearchParams } from 'next/navigation'
import { ColumnDef, getCoreRowModel, getPaginationRowModel, PaginationState, Updater, useReactTable } from '@tanstack/react-table'
import { Card, CardFooter, CardHeader, CardTable } from '@/components/ui/card'
import { DataGrid } from '@/components/ui/data-grid'
import { DataGridColumnHeader } from '@/components/ui/data-grid-column-header'
import { DataGridPagination } from '@/components/ui/data-grid-pagination'
import { DataGridTable } from '@/components/ui/data-grid-table'
import { Button } from '@/components/ui/button'
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu'
import { EllipsisVertical } from 'lucide-react'
import { useDeleteNotification, useMarkNotificationRead, useNotificationList, useReadAllNotifications } from '@/hooks/use-notifications'
import { formatRelativeTime } from '@/lib/utils/format'
import { NotificationPriorityBadge, NotificationTypeBadge } from './notification-type-badge'

interface NotificationRow {
  id: string
  type: string
  title: string
  message: string
  priority: string
  isRead: boolean
  link: string | null
  createdAt: string
}

function updatePage(pathname: string, searchParams: URLSearchParams, page: number) {
  const params = new URLSearchParams(searchParams)
  params.set('page', String(page))
  return `${pathname}?${params.toString()}`
}

export function NotificationsTable() {
  const router = useRouter()
  const pathname = usePathname()
  const searchParams = useSearchParams()
  const type = searchParams.get('type') ?? ''
  const priority = searchParams.get('priority') ?? ''
  const status = searchParams.get('status') ?? 'all'
  const range = searchParams.get('range') ?? 'all'
  const page = Number(searchParams.get('page') ?? '1')
  const limit = 10

  const { data, isLoading } = useNotificationList({ page, limit, type, priority, status, range })
  const del = useDeleteNotification()
  const read = useMarkNotificationRead()
  const readAll = useReadAllNotifications()
  const [columnOrder] = useState<string[]>(['type', 'title', 'message', 'priority', 'createdAt', 'status', 'actions'])

  const items: NotificationRow[] = data?.data?.items ?? []

  const columns = useMemo<ColumnDef<NotificationRow>[]>(() => [
    {
      accessorKey: 'type',
      id: 'type',
      header: ({ column }) => <DataGridColumnHeader title="نوع" visibility column={column} />,
      cell: ({ row }) => <NotificationTypeBadge type={row.original.type} />,
    },
    {
      accessorKey: 'title',
      id: 'title',
      header: ({ column }) => <DataGridColumnHeader title="عنوان" visibility column={column} />,
      cell: ({ row }) => <div className={row.original.isRead ? 'text-muted-foreground' : 'font-semibold'}>{row.original.title}</div>,
    },
    {
      accessorKey: 'message',
      id: 'message',
      header: ({ column }) => <DataGridColumnHeader title="پیام" visibility column={column} />,
      cell: ({ row }) => <div className="text-sm text-muted-foreground line-clamp-1">{row.original.message}</div>,
    },
    {
      accessorKey: 'priority',
      id: 'priority',
      header: ({ column }) => <DataGridColumnHeader title="اولویت" visibility column={column} />,
      cell: ({ row }) => <NotificationPriorityBadge priority={row.original.priority} />,
    },
    {
      accessorKey: 'createdAt',
      id: 'createdAt',
      header: ({ column }) => <DataGridColumnHeader title="زمان" visibility column={column} />,
      cell: ({ row }) => <span className="text-xs text-muted-foreground">{formatRelativeTime(row.original.createdAt)}</span>,
    },
    {
      accessorKey: 'status',
      id: 'status',
      header: ({ column }) => <DataGridColumnHeader title="وضعیت" visibility column={column} />,
      cell: ({ row }) => row.original.isRead ? 'خوانده‌شده' : 'خوانده‌نشده',
    },
    {
      id: 'actions',
      header: '',
      cell: ({ row }) => (
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" mode="icon" size="sm"><EllipsisVertical className="size-4" /></Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            {!row.original.isRead ? (
              <DropdownMenuItem onClick={() => read.mutate(row.original.id)}>خواندن</DropdownMenuItem>
            ) : null}
            {row.original.link ? (
              <DropdownMenuItem asChild>
                <Link href={row.original.link}>رفتن به بخش مرتبط</Link>
              </DropdownMenuItem>
            ) : null}
            <DropdownMenuItem className="text-destructive" onClick={() => del.mutate(row.original.id)}>حذف</DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      ),
    },
  ], [del, read])

  const table = useReactTable({
    data: items,
    columns,
    pageCount: data?.data?.pagination?.totalPages ?? 1,
    state: {
      pagination: { pageIndex: page - 1, pageSize: limit },
      columnOrder,
    },
    getCoreRowModel: getCoreRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    manualPagination: true,
    onPaginationChange: (updater: Updater<PaginationState>) => {
      const next = typeof updater === 'function'
        ? updater({ pageIndex: page - 1, pageSize: limit })
        : updater
      router.push(updatePage(pathname, new URLSearchParams(searchParams), next.pageIndex + 1))
    },
  })

  return (
    <Card className="overflow-hidden">
      <CardHeader className="flex-col sm:flex-row items-stretch sm:items-center py-5 gap-2.5">
        <div>
          <h2 className="font-semibold">لیست اعلان‌ها</h2>
          <p className="text-xs text-muted-foreground mt-1">فیلتر و مدیریت اعلان‌های کاربر</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={() => readAll.mutate()} disabled={readAll.isPending}>خواندن همه</Button>
        </div>
      </CardHeader>
      <CardTable>
        <DataGrid table={table} recordCount={data?.data?.pagination?.total ?? items.length} isLoading={isLoading}>
          <DataGridTable />
        </DataGrid>
      </CardTable>
      <CardFooter>
        <DataGridPagination />
      </CardFooter>
    </Card>
  )
}
