// Source: app/dashboard/projects/_components/projects-table.tsx (الگو).
//
// SMO-M60 کارت ۱۶ — DataGrid فهرست مشتریان ERP.
// drift از projects-table: داده از props می‌آید (server-side fetch) نه react-query؛
// صفحه‌بندی و جستجو روی کلاینت (تعداد کم مشتریان برای هر workspace).
// ستون‌ها: customer_name، customer_group، territory، mobile_no/email_id،
// تعداد پروژه‌های workspace.
'use client'

import { useMemo, useState } from 'react'
import {
  ColumnDef,
  getCoreRowModel,
  getFilteredRowModel,
  getPaginationRowModel,
  useReactTable,
} from '@tanstack/react-table'
import {
  Card,
  CardFooter,
  CardHeader,
  CardTable,
  DataGrid,
  DataGridColumnHeader,
  DataGridPagination,
  DataGridTable,
  Input,
  ScrollArea,
  ScrollBar,
  Skeleton,
} from '@atlas/ui'
import type { ErpCustomerRow } from '../_data'

interface CustomersTableProps {
  items: ErpCustomerRow[]
}

export function CustomersTable({ items }: CustomersTableProps) {
  const [search, setSearch] = useState('')

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    if (!q) return items
    return items.filter(
      (r) =>
        r.customer_name.toLowerCase().includes(q) ||
        (r.customer_group ?? '').toLowerCase().includes(q) ||
        (r.territory ?? '').toLowerCase().includes(q) ||
        (r.mobile_no ?? '').includes(q) ||
        (r.email_id ?? '').toLowerCase().includes(q),
    )
  }, [items, search])

  const columns = useMemo<ColumnDef<ErpCustomerRow>[]>(
    () => [
      {
        id: 'customer_name',
        header: ({ column }) => <DataGridColumnHeader title="نام مشتری" column={column} />,
        cell: ({ row }) => (
          <span className="text-sm font-medium text-foreground">{row.original.customer_name}</span>
        ),
        meta: { skeleton: <Skeleton className="h-4 w-40" /> },
        size: 220,
        enableSorting: false,
      },
      {
        id: 'customer_group',
        header: ({ column }) => <DataGridColumnHeader title="گروه مشتری" column={column} />,
        cell: ({ row }) => (
          <span className="text-xs text-muted-foreground">{row.original.customer_group ?? '—'}</span>
        ),
        meta: { skeleton: <Skeleton className="h-4 w-24" /> },
        size: 150,
        enableSorting: false,
      },
      {
        id: 'territory',
        header: ({ column }) => <DataGridColumnHeader title="قلمرو" column={column} />,
        cell: ({ row }) => (
          <span className="text-xs text-muted-foreground">{row.original.territory ?? '—'}</span>
        ),
        meta: { skeleton: <Skeleton className="h-4 w-24" /> },
        size: 130,
        enableSorting: false,
      },
      {
        id: 'contact',
        header: ({ column }) => <DataGridColumnHeader title="تماس" column={column} />,
        cell: ({ row }) => {
          const contact = row.original.mobile_no || row.original.email_id
          return (
            <span className="text-xs text-muted-foreground" dir="ltr">
              {contact ?? '—'}
            </span>
          )
        },
        meta: { skeleton: <Skeleton className="h-4 w-32" /> },
        size: 180,
        enableSorting: false,
      },
      {
        id: 'projectCount',
        header: ({ column }) => <DataGridColumnHeader title="پروژه‌ها" column={column} />,
        cell: ({ row }) => (
          <span className="text-xs font-medium text-muted-foreground">
            {row.original.projectCount > 0 ? String(row.original.projectCount) : '—'}
          </span>
        ),
        meta: { skeleton: <Skeleton className="h-4 w-10" /> },
        size: 90,
        enableSorting: false,
      },
    ],
    [],
  )

  const table = useReactTable({
    columns,
    data: filtered,
    getRowId: (row) => row.name,
    getCoreRowModel: getCoreRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    initialState: { pagination: { pageSize: 20, pageIndex: 0 } },
  })

  return (
    <DataGrid table={table} recordCount={filtered.length}>
      <Card>
        <CardHeader className="flex-col items-stretch gap-2.5 py-5 sm:flex-row sm:items-center">
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="جستجو با نام، گروه، قلمرو یا تماس…"
            className="w-full sm:w-72"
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
