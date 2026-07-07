// Source: apps/mizban/app/dashboard/users/_components/users-table.tsx (الگوی DataGrid با pagination/جستجوی سمت سرور)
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
import { useTenantsList, useSetTenantActive } from '@/hooks/use-tenants'
import { venueTypeLabels } from '@/lib/constants/tenant'
import { toast } from 'sonner'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardFooter, CardHeader, CardTable } from '@/components/ui/card'
import { DataGrid } from '@/components/ui/data-grid'
import { DataGridColumnHeader } from '@/components/ui/data-grid-column-header'
import { DataGridPagination } from '@/components/ui/data-grid-pagination'
import { DataGridTable } from '@/components/ui/data-grid-table'
import { KeenIcon } from '@/components/ui/keenicons'
import { Skeleton } from '@/components/ui/skeleton'
import { TenantUsersSheet } from './tenant-users-sheet'

async function copyToClipboard(text: string): Promise<boolean> {
  if (navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text)
      return true
    } catch {
      // falls through to legacy fallback below (e.g. insecure/HTTP context)
    }
  }

  const textarea = document.createElement('textarea')
  textarea.value = text
  textarea.style.position = 'fixed'
  textarea.style.opacity = '0'
  document.body.appendChild(textarea)
  textarea.focus()
  textarea.select()
  let success = false
  try {
    success = document.execCommand('copy')
  } catch {
    success = false
  }
  document.body.removeChild(textarea)
  return success
}

interface TenantRow {
  id: string
  name: string
  slug: string
  venueType: string
  city: string | null
  active: boolean
  createdAt: string
  _count: { users: number; events: number }
}

export function TenantsTable() {
  const [pagination, setPagination] = useState<PaginationState>({ pageIndex: 0, pageSize: 10 })
  const { search, debouncedSearch, setSearch } = useDebouncedSearch()
  const setActiveMutation = useSetTenantActive()
  const [viewingTenant, setViewingTenant] = useState<{ id: string; name: string } | null>(null)

  useEffect(() => {
    setPagination((p) => ({ ...p, pageIndex: 0 }))
  }, [debouncedSearch])

  const { data, isLoading } = useTenantsList({
    page: pagination.pageIndex + 1,
    pageSize: pagination.pageSize,
    search: debouncedSearch,
  })

  const items: TenantRow[] = data?.data?.items ?? []
  const total: number = data?.data?.total ?? 0

  const columns = useMemo<ColumnDef<TenantRow>[]>(() => [
    {
      id: 'name',
      header: ({ column }) => <DataGridColumnHeader title="نام مجموعه" column={column} />,
      cell: ({ row }) => <span className="font-medium text-sm">{row.original.name}</span>,
      meta: { skeleton: <Skeleton className="h-4 w-32" /> },
      size: 200,
      enableSorting: false,
    },
    {
      id: 'venueType',
      header: ({ column }) => <DataGridColumnHeader title="نوع" column={column} />,
      cell: ({ row }) => <Badge variant="outline">{venueTypeLabels[row.original.venueType] ?? row.original.venueType}</Badge>,
      meta: { skeleton: <Skeleton className="h-5 w-16" /> },
      size: 110,
      enableSorting: false,
    },
    {
      accessorKey: 'city',
      id: 'city',
      header: ({ column }) => <DataGridColumnHeader title="شهر" column={column} />,
      cell: ({ row }) => <span className="text-sm">{row.original.city ?? '—'}</span>,
      meta: { skeleton: <Skeleton className="h-4 w-16" /> },
      size: 110,
      enableSorting: false,
    },
    {
      id: 'usersCount',
      header: ({ column }) => <DataGridColumnHeader title="کاربران" column={column} />,
      cell: ({ row }) => (
        <button
          type="button"
          className="text-sm text-primary hover:underline"
          onClick={() => setViewingTenant({ id: row.original.id, name: row.original.name })}
        >
          {row.original._count.users} نفر
        </button>
      ),
      meta: { skeleton: <Skeleton className="h-4 w-12" /> },
      size: 100,
      enableSorting: false,
    },
    {
      id: 'eventsCount',
      header: ({ column }) => <DataGridColumnHeader title="دوره‌ها" column={column} />,
      cell: ({ row }) => <span className="text-sm">{row.original._count.events}</span>,
      meta: { skeleton: <Skeleton className="h-4 w-10" /> },
      size: 90,
      enableSorting: false,
    },
    {
      id: 'registerLink',
      header: ({ column }) => <DataGridColumnHeader title="لینک ثبت‌نام" column={column} />,
      cell: ({ row }) => (
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={async () => {
            const url = `${window.location.origin}/register/${row.original.slug}`
            const ok = await copyToClipboard(url)
            if (ok) {
              toast.success('لینک ثبت‌نام کپی شد')
            } else {
              toast.error('کپی خودکار پشتیبانی نمی‌شود؛ لینک: ' + url)
            }
          }}
        >
          <KeenIcon icon="copy" className="me-1 text-xs" />
          {row.original.slug}
        </Button>
      ),
      meta: { skeleton: <Skeleton className="h-4 w-24" /> },
      size: 160,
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
        const t = row.original
        return (
          <Button
            variant="outline"
            size="sm"
            disabled={setActiveMutation.isPending}
            onClick={() => setActiveMutation.mutate({ id: t.id, active: !t.active })}
          >
            {t.active ? 'غیرفعال‌سازی' : 'فعال‌سازی'}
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
    <>
      <DataGrid table={table} recordCount={total} isLoading={isLoading}>
        <Card>
          <CardHeader className="flex-col sm:flex-row items-stretch sm:items-center py-5 gap-2.5">
            <ListToolbar
              search={search}
              onSearch={setSearch}
              searchPlaceholder="جستجو با نام مجموعه..."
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
      <TenantUsersSheet
        tenantId={viewingTenant?.id ?? null}
        tenantName={viewingTenant?.name}
        onOpenChange={(open) => !open && setViewingTenant(null)}
      />
    </>
  )
}
