'use client'

// Source: vendor/metronic/metronic-tailwind-react-demos/app/(protected)/user-management/users/components/user-list.tsx
import { useMemo, useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import {
  ColumnDef,
  getCoreRowModel,
  getFilteredRowModel,
  getPaginationRowModel,
  PaginationState,
  SortingState,
  useReactTable,
} from '@tanstack/react-table'
import { toJalali } from '@atlas/persian-date'
import {
  useIntroductionRequestList,
  useDeleteIntroductionRequest,
  useReviewIntroductionRequest,
} from '@/hooks/use-introduction-requests'
import { useDebouncedSearch } from '@/hooks/use-debounced-search'
import {
  introductionRequestStatusLabels,
  introductionRequestStatusVariants,
  INTRODUCTION_REQUEST_STATUS_TRANSITIONS,
} from '@/lib/constants/credit'
import { EmptyState } from '@/components/common/empty-state'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardFooter, CardHeader, CardTable } from '@/components/ui/card'
import { DataGrid } from '@/components/ui/data-grid'
import { DataGridColumnHeader } from '@/components/ui/data-grid-column-header'
import { DataGridPagination } from '@/components/ui/data-grid-pagination'
import { DataGridTable } from '@/components/ui/data-grid-table'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { ListToolbar } from '@/components/common/list-toolbar'
import { ScrollArea, ScrollBar } from '@/components/ui/scroll-area'
import { Skeleton } from '@/components/ui/skeleton'
import { KeenIcon } from '@/components/ui/keenicons'

interface RequestRow {
  id: string
  status: string
  requestNote: string | null
  createdAt: string
  personnel: { id: string; firstName: string; lastName: string; personnelCode: string; department: string | null } | null
  supplier: { id: string; name: string; code: string | null } | null
  creditRequest: { id: string; monthlyLimit: string; status: string } | null
  introduction: { id: string; introNumber: string; status: string } | null
}

function RequestActions({ item, onDelete }: { item: RequestRow; onDelete: (item: RequestRow) => void }) {
  const router = useRouter()
  const review = useReviewIntroductionRequest(item.id)
  const transitions = INTRODUCTION_REQUEST_STATUS_TRANSITIONS[item.status] ?? []

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" mode="icon" size="sm" onClick={(e) => e.stopPropagation()} aria-label="عملیات">
          <KeenIcon icon="dots-vertical" className="size-4" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        {/* اگر تأیید شده و هنوز معرفی‌نامه ندارد، لینک صدور معرفی‌نامه نشان بده */}
        {item.status === 'APPROVED' && !item.introduction && (
          <>
            <DropdownMenuItem onClick={() => router.push(`/dashboard/introductions/new?requestId=${item.id}`)}>
              <KeenIcon icon="file-text" className="me-2 size-4" />
              صدور معرفی‌نامه
            </DropdownMenuItem>
            <DropdownMenuSeparator />
          </>
        )}
        {item.introduction && (
          <>
            <DropdownMenuItem onClick={() => router.push(`/dashboard/introductions/${item.introduction!.id}`)}>
              <KeenIcon icon="eye" className="me-2 size-4" />
              مشاهده معرفی‌نامه
            </DropdownMenuItem>
            <DropdownMenuSeparator />
          </>
        )}
        {transitions.map((nextStatus) => (
          <DropdownMenuItem
            key={nextStatus}
            onClick={(e) => {
              e.stopPropagation()
              review.mutate({ status: nextStatus as any })
            }}
          >
            {introductionRequestStatusLabels[nextStatus]}
          </DropdownMenuItem>
        ))}
        {transitions.length > 0 && <DropdownMenuSeparator />}
        <DropdownMenuItem
          className="text-destructive focus:text-destructive"
          onClick={(e) => { e.stopPropagation(); onDelete(item) }}
        >
          <KeenIcon icon="trash" className="me-2 size-4" />
          حذف
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

export function IntroductionRequestsTable() {
  const router = useRouter()
  const [pagination, setPagination] = useState<PaginationState>({ pageIndex: 0, pageSize: 20 })
  const [sorting, setSorting] = useState<SortingState>([])
  const { search, debouncedSearch, setSearch } = useDebouncedSearch()
  const [selectedStatus, setSelectedStatus] = useState('all')
  const [deleteTarget, setDeleteTarget] = useState<RequestRow | null>(null)
  const deleteRequest = useDeleteIntroductionRequest()

  useEffect(() => {
    setPagination((p) => ({ ...p, pageIndex: 0 }))
  }, [debouncedSearch])

  const { data, isLoading } = useIntroductionRequestList({
    page: pagination.pageIndex + 1,
    limit: pagination.pageSize,
    search: debouncedSearch || undefined,
    status: selectedStatus !== 'all' ? selectedStatus : undefined,
  })

  const items: RequestRow[] = data?.data?.items ?? []
  const total: number = data?.data?.pagination?.total ?? 0

  const columns = useMemo<ColumnDef<RequestRow>[]>(
    () => [
      {
        accessorKey: 'personnel',
        id: 'personnel',
        header: ({ column }) => <DataGridColumnHeader title="پرسنل" visibility={true} column={column} />,
        cell: ({ row }) => {
          const p = row.original.personnel
          if (!p) return <span className="text-muted-foreground text-sm">—</span>
          return (
            <div>
              <p className="font-medium text-sm">{p.firstName} {p.lastName}</p>
              <p className="text-xs text-muted-foreground">{p.personnelCode}</p>
            </div>
          )
        },
        size: 190,
        meta: { headerTitle: 'پرسنل', skeleton: <Skeleton className="h-10 w-36" /> },
        enableSorting: false,
        enableHiding: false,
      },
      {
        accessorKey: 'supplier',
        id: 'supplier',
        header: ({ column }) => <DataGridColumnHeader title="فروشگاه" visibility={true} column={column} />,
        cell: ({ row }) => {
          const s = row.original.supplier
          if (!s) return <span className="text-muted-foreground text-sm">—</span>
          return <span className="text-sm">{s.name}</span>
        },
        size: 160,
        meta: { headerTitle: 'فروشگاه', skeleton: <Skeleton className="h-5 w-28" /> },
        enableSorting: false,
        enableHiding: true,
      },
      {
        accessorKey: 'creditRequest',
        id: 'creditRequest',
        header: ({ column }) => <DataGridColumnHeader title="سقف اعتبار (ریال)" visibility={true} column={column} />,
        cell: ({ row }) => {
          const cr = row.original.creditRequest
          if (!cr) return <span className="text-muted-foreground text-sm">—</span>
          return (
            <Link
              href={`/dashboard/credits/${cr.id}`}
              className="text-sm text-primary hover:underline font-mono"
              onClick={(e) => e.stopPropagation()}
            >
              {Number(cr.monthlyLimit).toLocaleString('fa-IR')}
            </Link>
          )
        },
        size: 160,
        meta: { headerTitle: 'سقف اعتبار', skeleton: <Skeleton className="h-5 w-24" /> },
        enableSorting: false,
        enableHiding: true,
      },
      {
        accessorKey: 'introduction',
        id: 'introduction',
        header: ({ column }) => <DataGridColumnHeader title="معرفی‌نامه" visibility={true} column={column} />,
        cell: ({ row }) => {
          const intro = row.original.introduction
          if (!intro) return <span className="text-xs text-muted-foreground">—</span>
          return (
            <Link
              href={`/dashboard/introductions/${intro.id}`}
              className="text-sm text-primary hover:underline"
              onClick={(e) => e.stopPropagation()}
            >
              {intro.introNumber}
            </Link>
          )
        },
        size: 140,
        meta: { headerTitle: 'معرفی‌نامه', skeleton: <Skeleton className="h-5 w-20" /> },
        enableSorting: false,
        enableHiding: true,
      },
      {
        accessorKey: 'status',
        id: 'status',
        header: ({ column }) => <DataGridColumnHeader title="وضعیت" visibility={true} column={column} />,
        cell: ({ row }) => (
          <Badge
            variant={introductionRequestStatusVariants[row.original.status] ?? 'secondary'}
            appearance="light"
            size="sm"
          >
            {introductionRequestStatusLabels[row.original.status] ?? row.original.status}
          </Badge>
        ),
        size: 130,
        meta: { headerTitle: 'وضعیت', skeleton: <Skeleton className="h-6 w-20 rounded-full" /> },
        enableSorting: true,
        enableHiding: true,
      },
      {
        accessorKey: 'createdAt',
        id: 'createdAt',
        header: ({ column }) => <DataGridColumnHeader title="تاریخ ثبت" visibility={true} column={column} />,
        cell: ({ row }) => (
          <span className="text-sm text-muted-foreground">{toJalali(row.original.createdAt)}</span>
        ),
        size: 115,
        meta: { headerTitle: 'تاریخ ثبت', skeleton: <Skeleton className="h-4 w-20" /> },
        enableSorting: true,
        enableHiding: true,
      },
      {
        id: 'actions',
        header: '',
        cell: ({ row }) => <RequestActions item={row.original} onDelete={setDeleteTarget} />,
        size: 50,
        meta: { skeleton: <Skeleton className="size-7 rounded" /> },
        enableSorting: false,
        enableHiding: false,
        enableResizing: false,
      },
    ],
    [],
  )

  const [columnOrder, setColumnOrder] = useState<string[]>(columns.map((c) => c.id as string))

  const table = useReactTable({
    columns,
    data: items,
    pageCount: Math.ceil(total / pagination.pageSize),
    getRowId: (row: RequestRow) => row.id,
    state: { pagination, sorting, columnOrder },
    columnResizeMode: 'onChange',
    onColumnOrderChange: setColumnOrder,
    onPaginationChange: setPagination,
    onSortingChange: setSorting,
    getCoreRowModel: getCoreRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    manualPagination: true,
    manualSorting: true,
    manualFiltering: true,
  })

  return (
    <>
      <AlertDialog open={!!deleteTarget} onOpenChange={(open) => { if (!open) setDeleteTarget(null) }}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>حذف درخواست معرفی‌نامه</AlertDialogTitle>
            <AlertDialogDescription>آیا مطمئن هستید؟ این عملیات قابل بازگشت نیست.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>انصراف</AlertDialogCancel>
            <AlertDialogAction onClick={async () => {
              if (deleteTarget) {
                await deleteRequest.mutateAsync(deleteTarget.id)
                setDeleteTarget(null)
              }
            }}>حذف</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <DataGrid
        table={table}
        recordCount={total}
        isLoading={isLoading}
        onRowClick={(row) => router.push(`/dashboard/introduction-requests/${row.id}`)}
        tableLayout={{ columnsResizable: true, columnsPinnable: true, columnsMovable: true, columnsVisibility: true }}
        tableClassNames={{ edgeCell: 'px-5' }}
      >
        <Card>
          <CardHeader className="flex-col sm:flex-row items-stretch sm:items-center py-5 gap-2.5">
            <ListToolbar
              search={search}
              onSearch={setSearch}
              searchPlaceholder="جستجو: نام و نام خانوادگی، کد پرسنلی، فروشگاه"
              searchClassName="ps-9 w-full sm:w-72"
              filters={[
                { key: 'status', label: 'وضعیت', options: Object.entries(introductionRequestStatusLabels).map(([k, v]) => ({ value: k, label: v })) },
              ]}
              activeFilters={{ status: selectedStatus !== 'all' ? [selectedStatus] : [] }}
              onFilterChange={(key, values) => {
                if (key === 'status') setSelectedStatus(values[0] ?? 'all')
                setPagination((p) => ({ ...p, pageIndex: 0 }))
              }}
            />
          </CardHeader>
          <CardTable>
            <ScrollArea>
              {!isLoading && items.length === 0 ? (
                <EmptyState
                  title="هیچ درخواستی یافت نشد"
                  description="اولین درخواست معرفی‌نامه را ثبت کنید"
                  illustration="1"
                  actionLabel="درخواست جدید"
                  actionHref="/dashboard/introduction-requests/new"
                />
              ) : (
                <DataGridTable />
              )}
              <ScrollBar orientation="horizontal" />
            </ScrollArea>
          </CardTable>
          <CardFooter>
            <DataGridPagination />
          </CardFooter>
        </Card>
      </DataGrid>
    </>
  )
}
