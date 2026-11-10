// Source: apps/smart-org/app/dashboard/projects/_components/projects-table.tsx
// (کارت ۶ — و از طریق آن apps/smart-org/app/dashboard/users/_components/
// users-table.tsx، که ریشه‌اش vendor/metronic/metronic-tailwind-react-concepts/
// app/crm/tasks/task-list.tsx است: DataGrid + ListToolbar + Card + منوی ردیف).
//
// drift ها از مترونیک (`app/crm/tasks/task-list.tsx`، ۹۹۲ سطر):
//   - داده‌ی mock (`TASKS`) ⇒ react-query روی `/api/pm/tasks`؛ صفحه‌بندی سمت سرور
//     (`manualPagination`) چون ERPNext صفحه‌بندی می‌کند.
//   - ستون انتخاب (checkbox)، `DataGridColumnVisibility`، مرتب‌سازی ستونی و ستون
//     «برچسب رنگی» حذف: نه داده‌شان را داریم و نه ERPNext مرتب‌سازی دلخواه چند
//     ستونی را با شمارش صفحه‌بندی سازگار نگه می‌دارد.
//   - avatar ی مسئول ⇒ نام فارسی ی عضو (ایمیل ERPNext خوانا نیست)؛ عکس نداریم.
//   - تاریخ‌ها شمسی با `@atlas/persian-date`.
//   - «ثبت ساعت» تنها یک **لینک** به صفحه‌ی کارت ۸ است (هیچ کامپوننت مشترک).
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
import { MoreVertical } from 'lucide-react'
import { toJalali } from '@atlas/persian-date'
import {
  Badge,
  Button,
  Card,
  CardFooter,
  CardHeader,
  CardTable,
  DataGrid,
  DataGridColumnHeader,
  DataGridPagination,
  DataGridTable,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  Label,
  ListToolbar,
  ScrollArea,
  ScrollBar,
  Skeleton,
  Switch,
} from '@atlas/ui'
import { isDraftTask, parseAssign, type ErpTaskRow } from '@/lib/pm/types'
import { useAssignableUsers, useTasksList } from '../_hooks'
import {
  PRIORITY_OPTIONS,
  STATUS_FILTER_OPTIONS,
  TASK_PRIORITY_LABELS,
  TASK_STATUS_LABELS,
  formatHours,
  toPersianDigits,
} from '../_strings'

function useDebounce<T>(value: T, delay = 350): T {
  const [debounced, setDebounced] = useState(value)
  useEffect(() => {
    const t = setTimeout(() => setDebounced(value), delay)
    return () => clearTimeout(t)
  }, [value, delay])
  return debounced
}

export function StatusBadge({ status }: { status: ErpTaskRow['status'] }) {
  const label = TASK_STATUS_LABELS[status] ?? status
  if (status === 'Completed') return <Badge variant="success">{label}</Badge>
  if (status === 'Overdue') return <Badge variant="destructive">{label}</Badge>
  if (status === 'Cancelled') return <Badge variant="secondary">{label}</Badge>
  if (status === 'Working') return <Badge variant="info">{label}</Badge>
  if (status === 'Pending Review') return <Badge variant="warning">{label}</Badge>
  return <Badge variant="outline">{label}</Badge>
}

export function PriorityBadge({ priority }: { priority: ErpTaskRow['priority'] }) {
  const label = TASK_PRIORITY_LABELS[priority] ?? priority
  if (priority === 'Urgent') return <Badge variant="destructive" appearance="light">{label}</Badge>
  if (priority === 'High') return <Badge variant="warning" appearance="light">{label}</Badge>
  if (priority === 'Medium') return <Badge variant="info" appearance="light">{label}</Badge>
  return <Badge variant="secondary" appearance="light">{label}</Badge>
}

/** مهلت شمسی؛ گذشته‌ی یک تسک باز قرمز می‌شود — سنجش روی تاریخ، نه وضعیت ERP. */
export function DueDate({ task }: { task: ErpTaskRow }) {
  if (!task.exp_end_date) return <span className="text-xs text-muted-foreground">—</span>
  const open = task.status !== 'Completed' && task.status !== 'Cancelled'
  const overdue = open && task.exp_end_date < new Date().toISOString().slice(0, 10)
  return (
    <span className={overdue ? 'text-xs font-medium text-destructive' : 'text-xs text-muted-foreground'}>
      {toPersianDigits(toJalali(task.exp_end_date))}
    </span>
  )
}

interface Props {
  projectId: string
  canManage: boolean
  onEdit: (task: ErpTaskRow) => void
  onAssign: (task: ErpTaskRow) => void
}

export function TaskList({ projectId, canManage, onEdit, onAssign }: Props) {
  const [pagination, setPagination] = useState<PaginationState>({ pageIndex: 0, pageSize: 20 })
  const [search, setSearch] = useState('')
  const [statuses, setStatuses] = useState<string[]>([])
  const [priorities, setPriorities] = useState<string[]>([])
  const [mineOnly, setMineOnly] = useState(false)
  const debouncedSearch = useDebounce(search)

  // ERPNext یک مقدار برای هر فیلتر می‌پذیرد (`=`)؛ ListToolbar چندانتخابی است ⇒
  // تنها گزینه‌ی آخر می‌ماند، تا عدد صفحه‌بندی با ردیف‌های نشان‌داده‌شده بخواند
  // (همان تصمیم `projects-table.tsx` ی کارت ۶).
  const status = statuses[0] ?? ''
  const priority = priorities[0] ?? ''

  useEffect(() => {
    setPagination((p) => ({ ...p, pageIndex: 0 }))
  }, [debouncedSearch, status, priority, mineOnly])

  const { data, isLoading, error } = useTasksList({
    project: projectId,
    page: pagination.pageIndex + 1,
    pageSize: pagination.pageSize,
    search: debouncedSearch,
    status,
    priority,
    assignedToMe: mineOnly,
  })

  // نام فارسی ی مسئول‌ها؛ همان query ی دیالوگ واگذاری است (۵ دقیقه کش) پس
  // درخواست اضافه‌ای به ERP نمی‌زند — این فهرست از Prisma می‌آید.
  const { data: assigneeData } = useAssignableUsers(true)
  const nameOf = useMemo(() => {
    const map = new Map((assigneeData?.data?.items ?? []).map((u) => [u.erpUser, u.fullName]))
    return (erpUser: string) => map.get(erpUser) ?? erpUser
  }, [assigneeData])

  const items: ErpTaskRow[] = data?.data?.items ?? []
  const total: number = data?.data?.total ?? 0

  const columns = useMemo<ColumnDef<ErpTaskRow>[]>(
    () => [
      {
        id: 'subject',
        header: ({ column }) => <DataGridColumnHeader title="موضوع" column={column} />,
        cell: ({ row }) => {
          const t = row.original
          return (
            <div className="flex flex-col gap-1">
              <div className="flex items-center gap-2">
                <span className="text-sm font-medium text-foreground">{t.subject}</span>
                {isDraftTask(t) ? <Badge variant="warning" appearance="light" size="sm">پیش‌نویس</Badge> : null}
              </div>
              <div className="flex items-center gap-2 text-[11px] text-muted-foreground">
                <span className="font-mono" dir="ltr">
                  {t.name}
                </span>
                {t.atlas_session_code ? (
                  <span className="font-mono" dir="ltr">
                    · {t.atlas_session_code}
                  </span>
                ) : null}
              </div>
            </div>
          )
        },
        meta: { skeleton: <Skeleton className="h-4 w-48" /> },
        size: 280,
        enableSorting: false,
      },
      {
        id: 'status',
        header: ({ column }) => <DataGridColumnHeader title="وضعیت" column={column} />,
        cell: ({ row }) => <StatusBadge status={row.original.status} />,
        meta: { skeleton: <Skeleton className="h-5 w-16" /> },
        size: 120,
        enableSorting: false,
      },
      {
        id: 'priority',
        header: ({ column }) => <DataGridColumnHeader title="اولویت" column={column} />,
        cell: ({ row }) => <PriorityBadge priority={row.original.priority} />,
        meta: { skeleton: <Skeleton className="h-5 w-12" /> },
        size: 100,
        enableSorting: false,
      },
      {
        id: 'exp_end_date',
        header: ({ column }) => <DataGridColumnHeader title="مهلت" column={column} />,
        cell: ({ row }) => <DueDate task={row.original} />,
        meta: { skeleton: <Skeleton className="h-4 w-20" /> },
        size: 110,
        enableSorting: false,
      },
      {
        id: 'hours',
        header: ({ column }) => <DataGridColumnHeader title="ساعت (برآورد/واقعی)" column={column} />,
        cell: ({ row }) => (
          <span className="text-xs text-muted-foreground">
            {formatHours(row.original.expected_time)} / {formatHours(row.original.actual_time)}
          </span>
        ),
        meta: { skeleton: <Skeleton className="h-4 w-16" /> },
        size: 150,
        enableSorting: false,
      },
      {
        id: 'assign',
        header: ({ column }) => <DataGridColumnHeader title="مسئول‌ها" column={column} />,
        cell: ({ row }) => {
          const assignees = parseAssign(row.original._assign)
          if (assignees.length === 0) return <span className="text-xs text-muted-foreground">—</span>
          return (
            <div className="flex flex-wrap gap-1">
              {assignees.map((a) => (
                <Badge key={a} variant="secondary" size="sm">
                  {nameOf(a)}
                </Badge>
              ))}
            </div>
          )
        },
        meta: { skeleton: <Skeleton className="h-5 w-24" /> },
        size: 180,
        enableSorting: false,
      },
      {
        id: 'actions',
        header: () => null,
        cell: ({ row }) => {
          const t = row.original
          return (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" mode="icon" size="sm">
                  <MoreVertical className="size-4" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                {canManage ? <DropdownMenuItem onClick={() => onEdit(t)}>ویرایش</DropdownMenuItem> : null}
                {canManage ? <DropdownMenuItem onClick={() => onAssign(t)}>واگذاری</DropdownMenuItem> : null}
                <DropdownMenuItem asChild>
                  {/* صفحه‌ی ساعت‌ها مال کارت ۸ است — این‌جا فقط لینک، هیچ فرم مشترک. */}
                  <Link href={`/dashboard/projects/timesheets?task=${encodeURIComponent(t.name)}`}>
                    ثبت ساعت
                  </Link>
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
    [canManage, nameOf, onAssign, onEdit],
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

  const filterGroups = useMemo(
    () => [
      {
        key: 'status',
        label: 'وضعیت',
        options: STATUS_FILTER_OPTIONS.map((value) => ({
          value,
          label: TASK_STATUS_LABELS[value] ?? value,
        })),
      },
      {
        key: 'priority',
        label: 'اولویت',
        options: PRIORITY_OPTIONS.map((value) => ({
          value,
          label: TASK_PRIORITY_LABELS[value] ?? value,
        })),
      },
    ],
    [],
  )

  return (
    <DataGrid table={table} recordCount={total} isLoading={isLoading}>
      <Card>
        <CardHeader className="flex-col items-stretch gap-2.5 py-5 sm:flex-row sm:items-center">
          <ListToolbar
            search={search}
            onSearch={setSearch}
            searchPlaceholder="جستجو با موضوع یا شناسه…"
            searchClassName="ps-9 w-full sm:w-64"
            filters={filterGroups}
            activeFilters={{ status: statuses, priority: priorities }}
            onFilterChange={(key, valuesChanged) => {
              const last = valuesChanged.slice(-1)
              if (key === 'status') setStatuses(last)
              if (key === 'priority') setPriorities(last)
            }}
            extra={
              <div className="flex items-center gap-2">
                <Switch id="pm-tasks-mine" checked={mineOnly} onCheckedChange={setMineOnly} size="sm" />
                <Label htmlFor="pm-tasks-mine" className="text-xs text-muted-foreground">
                  فقط تسک‌های من
                </Label>
              </div>
            }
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
