// Source: apps/smart-org/app/dashboard/users/_components/users-table.tsx (الگوی
// درون‌مخزنی، که خودش از vendor/metronic/metronic-tailwind-react-concepts/
// app/crm/companies/company-list.tsx آمده — DataGrid + ListToolbar + Card).
//
// drift ها از مترونیک: داده‌ی mock حذف (`COMPANIES`) و جایش react-query روی
// `/api/pm/projects`؛ `@/components/ui/*` ⇒ `@atlas/ui`؛ ستون انتخاب/avatar/
// DataGridColumnVisibility حذف (نه داده‌اش را داریم نه کاری با آن داریم)؛
// صفحه‌بندی سمت سرور (`manualPagination`) چون ERPNext صفحه‌بندی می‌کند؛
// تاریخ شمسی با `@atlas/persian-date`.
'use client'

import { useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import {
  ColumnDef,
  getCoreRowModel,
  getPaginationRowModel,
  PaginationState,
  useReactTable,
} from '@tanstack/react-table'
import { toJalali } from '@atlas/persian-date'
import {
  Badge,
  Card,
  CardFooter,
  CardHeader,
  CardTable,
  DataGrid,
  DataGridColumnHeader,
  DataGridPagination,
  DataGridTable,
  ListToolbar,
  Progress,
  ScrollArea,
  ScrollBar,
  Skeleton,
} from '@atlas/ui'
import type { ErpProjectRow } from '@/lib/pm/types'
import { useProjectsList } from '../_hooks'
import { PROJECT_STATUS_LABELS, PROJECT_STATUS_OPTIONS, formatPercent, toPersianDigits } from '../_strings'

function useDebounce<T>(value: T, delay = 350): T {
  const [debounced, setDebounced] = useState(value)
  useEffect(() => {
    const t = setTimeout(() => setDebounced(value), delay)
    return () => clearTimeout(t)
  }, [value, delay])
  return debounced
}

function StatusBadge({ status }: { status: ErpProjectRow['status'] }) {
  const label = PROJECT_STATUS_LABELS[status] ?? status
  if (status === 'Completed') return <Badge variant="success">{label}</Badge>
  if (status === 'Cancelled') return <Badge variant="destructive">{label}</Badge>
  return <Badge variant="outline">{label}</Badge>
}

const STATUS_FILTER_GROUP = [
  {
    key: 'status',
    label: 'وضعیت',
    options: PROJECT_STATUS_OPTIONS.map((value) => ({
      value,
      label: PROJECT_STATUS_LABELS[value] ?? value,
    })),
  },
]

export function ProjectsTable() {
  const [pagination, setPagination] = useState<PaginationState>({ pageIndex: 0, pageSize: 20 })
  const [search, setSearch] = useState('')
  const [statuses, setStatuses] = useState<string[]>([])
  const debouncedSearch = useDebounce(search)

  // ERPNext یک مقدار وضعیت می‌پذیرد (فیلتر `=`)؛ ListToolbar چندانتخابی است ⇒
  // تنها گزینه‌ی آخر اعمال می‌شود و بقیه پاک می‌شوند، تا عدد صفحه‌بندی با
  // ردیف‌های نشان‌داده‌شده نخواند، نه این‌که در مرورگر فیلتر دوباره بزنیم.
  const status = statuses[0] ?? ''

  useEffect(() => {
    setPagination((p) => ({ ...p, pageIndex: 0 }))
  }, [debouncedSearch, status])

  const { data, isLoading, error } = useProjectsList({
    page: pagination.pageIndex + 1,
    pageSize: pagination.pageSize,
    search: debouncedSearch,
    status,
  })

  const items: ErpProjectRow[] = data?.data?.items ?? []
  const total: number = data?.data?.total ?? 0

  const columns = useMemo<ColumnDef<ErpProjectRow>[]>(
    () => [
      {
        id: 'project_name',
        header: ({ column }) => <DataGridColumnHeader title="پروژه" column={column} />,
        cell: ({ row }) => (
          <Link
            href={`/dashboard/projects/${encodeURIComponent(row.original.name)}`}
            className="group flex flex-col gap-0.5"
          >
            <span className="text-sm font-medium text-foreground group-hover:text-primary">
              {row.original.project_name}
            </span>
            <span className="font-mono text-[11px] text-muted-foreground" dir="ltr">
              {row.original.name}
            </span>
          </Link>
        ),
        meta: { skeleton: <Skeleton className="h-4 w-40" /> },
        size: 240,
        enableSorting: false,
      },
      {
        id: 'status',
        header: ({ column }) => <DataGridColumnHeader title="وضعیت" column={column} />,
        cell: ({ row }) => <StatusBadge status={row.original.status} />,
        meta: { skeleton: <Skeleton className="h-5 w-16" /> },
        size: 110,
        enableSorting: false,
      },
      {
        id: 'customer',
        header: ({ column }) => <DataGridColumnHeader title="مشتری" column={column} />,
        cell: ({ row }) => (
          <span className="text-xs text-muted-foreground">{row.original.customer ?? '—'}</span>
        ),
        meta: { skeleton: <Skeleton className="h-4 w-24" /> },
        size: 160,
        enableSorting: false,
      },
      {
        id: 'percent_complete',
        header: ({ column }) => <DataGridColumnHeader title="پیشرفت" column={column} />,
        cell: ({ row }) => {
          const value = Math.max(0, Math.min(100, row.original.percent_complete))
          return (
            <div className="flex items-center gap-2">
              <Progress value={value} className="h-1.5 w-20" />
              <span className="text-xs text-muted-foreground">{formatPercent(value)}</span>
            </div>
          )
        },
        meta: { skeleton: <Skeleton className="h-4 w-24" /> },
        size: 150,
        enableSorting: false,
      },
      {
        id: 'expected_end_date',
        header: ({ column }) => <DataGridColumnHeader title="مهلت" column={column} />,
        cell: ({ row }) => {
          const due = row.original.expected_end_date
          if (!due) return <span className="text-xs text-muted-foreground">—</span>
          const overdue = row.original.status === 'Open' && due < new Date().toISOString().slice(0, 10)
          return (
            <span className={overdue ? 'text-xs font-medium text-destructive' : 'text-xs text-muted-foreground'}>
              {toPersianDigits(toJalali(due))}
            </span>
          )
        },
        meta: { skeleton: <Skeleton className="h-4 w-24" /> },
        size: 130,
        enableSorting: false,
      },
    ],
    [],
  )

  const table = useReactTable({
    columns,
    data: items,
    pageCount: Math.max(1, Math.ceil(total / pagination.pageSize)),
    getRowId: (row) => row.name,
    state: { pagination },
    onPaginationChange: setPagination,
    getCoreRowModel: getCoreRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    manualPagination: true,
  })

  return (
    <DataGrid table={table} recordCount={total} isLoading={isLoading}>
      <Card>
        <CardHeader className="flex-col items-stretch gap-2.5 py-5 sm:flex-row sm:items-center">
          <ListToolbar
            search={search}
            onSearch={setSearch}
            searchPlaceholder="جستجو با نام پروژه یا شناسه…"
            searchClassName="ps-9 w-full sm:w-72"
            filters={STATUS_FILTER_GROUP}
            activeFilters={{ status: statuses }}
            onFilterChange={(_key, values) => setStatuses(values.slice(-1))}
          />
        </CardHeader>
        <CardTable>
          {/* خطای فهرست (مثلاً ۵۰۳ ی ERP) پیام فارسی خود سرور را نشان می‌دهد،
              نه جدول خالی ی گمراه‌کننده. */}
          {error ? (
            <div className="px-5 py-10 text-center text-sm text-muted-foreground">{error.message}</div>
          ) : (
            <ScrollArea>
              <DataGridTable />
              <ScrollBar orientation="horizontal" />
            </ScrollArea>
          )}
        </CardTable>
        <CardFooter>
          <DataGridPagination />
        </CardFooter>
      </Card>
    </DataGrid>
  )
}
