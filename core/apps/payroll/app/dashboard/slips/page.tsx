'use client'

import { useMemo, useState } from 'react'
import Link from 'next/link'
import {
  ColumnDef, getCoreRowModel, getFilteredRowModel,
  getPaginationRowModel, getSortedRowModel,
  PaginationState, SortingState, useReactTable,
} from '@tanstack/react-table'
import { Files, Upload, EllipsisVertical, Eye } from 'lucide-react'
import { useQuery } from '@tanstack/react-query'
import {
  Badge, Button,
  Card, CardFooter, CardHeader, CardHeading, CardTable, CardToolbar,
  DataGrid, DataGridColumnHeader, DataGridPagination, DataGridTable,
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger,
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
  ScrollArea, ScrollBar, Skeleton,
} from '@atlas/ui'
import { Container } from '@/components/common/container'
import { Toolbar, ToolbarHeading, ToolbarBreadcrumbs, ToolbarActions } from '@/components/common/toolbar'

const MONTH_FA = ['فروردین','اردیبهشت','خرداد','تیر','مرداد','شهریور','مهر','آبان','آذر','دی','بهمن','اسفند']

interface IPayslip {
  id: string
  month: number
  year: number
  fileType: string
  uploadType: string
  status: string
  personnel?: { id: string; firstName: string; lastName: string; nationalCode: string } | null
  uploadedBy?: { name: string } | null
}

export default function SlipsPage() {
  const [pagination, setPagination] = useState<PaginationState>({ pageIndex: 0, pageSize: 10 })
  const [sorting, setSorting] = useState<SortingState>([])
  const [filterYear, setFilterYear] = useState('')
  const [filterMonth, setFilterMonth] = useState('')

  const { data, isLoading } = useQuery({
    queryKey: ['payslips', pagination, sorting, filterYear, filterMonth],
    queryFn: async () => {
      const params = new URLSearchParams()
      if (filterYear) params.set('year', filterYear)
      if (filterMonth) params.set('month', filterMonth)
      const res = await fetch(`/api/payslips?${params}`)
      return res.json()
    },
    staleTime: 30000,
  })

  const columns = useMemo<ColumnDef<IPayslip>[]>(() => [
    {
      accessorKey: 'personnel',
      id: 'personnel',
      header: ({ column }) => <DataGridColumnHeader title="پرسنل" visibility column={column} />,
      cell: ({ row }) => row.original.personnel ? (
        <div className="flex items-center gap-3">
          <div className="size-7 rounded-full bg-primary/10 flex items-center justify-center shrink-0 text-primary font-semibold text-xs">
            {row.original.personnel.firstName.charAt(0)}{row.original.personnel.lastName.charAt(0)}
          </div>
          <div className="flex flex-col gap-0.5">
            <span className="font-medium text-sm">{row.original.personnel.firstName} {row.original.personnel.lastName}</span>
            <span className="text-xs text-muted-foreground font-mono" dir="ltr">{row.original.personnel.nationalCode}</span>
          </div>
        </div>
      ) : <span className="text-muted-foreground text-sm">—</span>,
      size: 230,
      meta: { headerTitle: 'پرسنل', skeleton: <div className="flex items-center gap-3"><Skeleton className="size-7 rounded-full" /><div className="space-y-1"><Skeleton className="h-4 w-32" /><Skeleton className="h-3 w-20" /></div></div> },
      enableSorting: false,
    },
    {
      accessorKey: 'month',
      id: 'period',
      header: ({ column }) => <DataGridColumnHeader title="دوره" visibility column={column} />,
      cell: ({ row }) => (
        <div className="flex flex-col gap-0.5">
          <span className="text-sm font-medium">
            {row.original.month <= 12 ? MONTH_FA[row.original.month - 1] : row.original.month}
          </span>
          <span className="text-xs text-muted-foreground font-mono" dir="ltr">{row.original.year}</span>
        </div>
      ),
      size: 110,
      meta: { headerTitle: 'دوره', skeleton: <div className="space-y-1"><Skeleton className="h-4 w-16" /><Skeleton className="h-3 w-12" /></div> },
      enableSorting: true,
    },
    {
      accessorKey: 'fileType',
      id: 'fileType',
      header: ({ column }) => <DataGridColumnHeader title="فرمت" visibility column={column} />,
      cell: ({ row }) => (
        <Badge variant={row.original.fileType === 'pdf' ? 'info' : 'secondary'} appearance="outline" size="sm">
          {row.original.fileType.toUpperCase()}
        </Badge>
      ),
      size: 80,
      meta: { headerTitle: 'فرمت', skeleton: <Skeleton className="h-5 w-12" /> },
      enableSorting: false,
    },
    {
      accessorKey: 'uploadType',
      id: 'uploadType',
      header: ({ column }) => <DataGridColumnHeader title="نوع آپلود" visibility column={column} />,
      cell: ({ row }) => (
        <span className="text-sm text-muted-foreground">
          {row.original.uploadType === 'single' ? 'تکی' : 'دسته‌ای'}
        </span>
      ),
      size: 100,
      meta: { headerTitle: 'نوع آپلود', skeleton: <Skeleton className="h-4 w-16" /> },
      enableSorting: false,
    },
    {
      accessorKey: 'status',
      id: 'status',
      header: ({ column }) => <DataGridColumnHeader title="وضعیت" visibility column={column} />,
      cell: ({ row }) => {
        const s = row.original.status
        return (
          <Badge
            variant={s === 'success' ? 'success' : s === 'unassigned' ? 'warning' : 'destructive'}
            appearance="light" size="sm"
          >
            {s === 'success' ? 'موفق' : s === 'unassigned' ? 'بدون پرسنل' : 'ناموفق'}
          </Badge>
        )
      },
      size: 110,
      meta: { headerTitle: 'وضعیت', skeleton: <Skeleton className="h-6 w-16" /> },
      enableSorting: false,
    },
    {
      accessorKey: 'uploadedBy',
      id: 'uploadedBy',
      header: ({ column }) => <DataGridColumnHeader title="آپلود توسط" visibility column={column} />,
      cell: ({ row }) => (
        <span className="text-sm text-muted-foreground">{row.original.uploadedBy?.name ?? '—'}</span>
      ),
      size: 150,
      meta: { headerTitle: 'آپلود توسط', skeleton: <Skeleton className="h-4 w-24" /> },
      enableSorting: false,
    },
    {
      id: 'actions',
      header: '',
      cell: ({ row }) => (
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" mode="icon" size="sm" aria-label="عملیات">
              <EllipsisVertical className="size-4" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="min-w-36">
            <DropdownMenuItem>
              <Eye className="size-4 me-2" />
              مشاهده فایل
            </DropdownMenuItem>
            {row.original.personnel && (
              <DropdownMenuItem asChild>
                <Link href={`/dashboard/personnel?id=${row.original.personnel.id}`}>
                  مشاهده پرسنل
                </Link>
              </DropdownMenuItem>
            )}
          </DropdownMenuContent>
        </DropdownMenu>
      ),
      size: 60,
      meta: { skeleton: <Skeleton className="h-8 w-8" /> },
      enableSorting: false,
      enableHiding: false,
    },
  ], [])

  const rows = data?.data || []

  const table = useReactTable({
    columns,
    data: rows,
    pageCount: Math.ceil(rows.length / pagination.pageSize),
    getRowId: (row: IPayslip) => row.id,
    state: { pagination, sorting },
    columnResizeMode: 'onChange',
    onPaginationChange: setPagination,
    onSortingChange: setSorting,
    getCoreRowModel: getCoreRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    getSortedRowModel: getSortedRowModel(),
    manualPagination: false,
  })

  return (
    <>
      <Container>
        <Toolbar>
          <ToolbarHeading>
            <ToolbarBreadcrumbs />
          </ToolbarHeading>
          <ToolbarActions>
            <Button asChild variant="outline" size="sm">
              <Link href="/dashboard/slips/bulk-upload">
                <Files className="size-4" />
                آپلود دسته‌ای
              </Link>
            </Button>
            <Button asChild variant="primary" size="sm">
              <Link href="/dashboard/slips/upload">
                <Upload className="size-4" />
                آپلود تکی
              </Link>
            </Button>
          </ToolbarActions>
        </Toolbar>
      </Container>
      <Container>
        <DataGrid table={table} recordCount={rows.length} isLoading={isLoading}
          tableLayout={{ columnsResizable: true, columnsPinnable: true, columnsMovable: true, columnsVisibility: true }}
          tableClassNames={{ edgeCell: 'px-5' }}>
          <Card>
            <CardHeader>
              <CardHeading>
                <span className="text-base font-semibold">لیست فیش‌های حقوقی</span>
              </CardHeading>
              <CardToolbar>
                <Select value={filterYear} onValueChange={(v) => { setFilterYear(v === 'all' ? '' : v); setPagination(p => ({ ...p, pageIndex: 0 })) }}>
                  <SelectTrigger className="w-28">
                    <SelectValue placeholder="سال..." />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">همه سال‌ها</SelectItem>
                    {[1403, 1402, 1401, 1400].map(y => (
                      <SelectItem key={y} value={String(y)}>{y}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <Select value={filterMonth} onValueChange={(v) => { setFilterMonth(v === 'all' ? '' : v); setPagination(p => ({ ...p, pageIndex: 0 })) }}>
                  <SelectTrigger className="w-32">
                    <SelectValue placeholder="ماه..." />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">همه ماه‌ها</SelectItem>
                    {MONTH_FA.map((m, i) => (
                      <SelectItem key={i + 1} value={String(i + 1)}>{m}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </CardToolbar>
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
      </Container>
    </>
  )
}
