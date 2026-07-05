// Source: apps/etebar/app/dashboard/expenses/_components/expenses-table.tsx (الگوی DataGrid) + apps/etebar/app/dashboard/personnel/_components/personnel-table.tsx (ستون نام با UserAvatar)
'use client'

import { useMemo, useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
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
import { EmptyState } from '@/components/common/empty-state'
import { useDebouncedSearch } from '@/hooks/use-debounced-search'
import { usePersonsList } from '@/hooks/use-dashboard'
import { useAdmitGroup } from '@/hooks/use-reception'
import { genderLabels, ageGroupLabels, personStatusLabels } from '@/lib/constants/person'
import { PersonStatusBadge } from '@/components/common/person-status-badge'
import { GuestEditSheet, type GuestEditData } from '@/components/common/guest-edit-sheet'
import { ExitPersonDialog } from '@/components/common/exit-person-dialog'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { UserAvatar } from '@/components/ui/user-avatar'
import { Card, CardFooter, CardHeader, CardTable } from '@/components/ui/card'
import { DataGrid } from '@/components/ui/data-grid'
import { DataGridColumnHeader } from '@/components/ui/data-grid-column-header'
import { DataGridPagination } from '@/components/ui/data-grid-pagination'
import { DataGridTable } from '@/components/ui/data-grid-table'
import { Skeleton } from '@/components/ui/skeleton'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog'

interface PersonRow {
  id: string
  firstName: string
  lastName: string
  nationalCode: string | null
  gender: string
  ageGroup: string
  status: string
  isSupervisor: boolean
  relationToSupervisor: string | null
  province: string | null
  city: string | null
  address: string | null
  idDocType: string | null
  createdAt: string
  photoUrl: string | null
  group: { id: string; code: number }
  card: { number: number } | null
  mobile: string | null
}

function AdmitConfirmDialog({
  groupId,
  open,
  onOpenChange,
}: {
  groupId: string | null
  open: boolean
  onOpenChange: (open: boolean) => void
}) {
  const admitGroup = useAdmitGroup(groupId ?? '')

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>پذیرش گروه</DialogTitle>
          <DialogDescription>
            سرپرست و همه‌ی اعضای ثبت‌نام‌شده‌ی این گروه پذیرش می‌شوند. در صورت نیاز به ویرایش اطلاعات، ابتدا از «ویرایش» استفاده کنید.
          </DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>انصراف</Button>
          <Button
            variant="primary"
            disabled={admitGroup.isPending}
            onClick={() =>
              admitGroup.mutate(undefined, {
                onSuccess: () => onOpenChange(false),
              })
            }
          >
            {admitGroup.isPending ? 'در حال پذیرش...' : 'تایید و پذیرش'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}


export function PersonsTable() {
  const router = useRouter()
  const [pagination, setPagination] = useState<PaginationState>({ pageIndex: 0, pageSize: 10 })
  const { search, debouncedSearch, setSearch } = useDebouncedSearch()
  const [activeFilters, setActiveFilters] = useState<Record<string, string[]>>({})
  const [admitGroupId, setAdmitGroupId] = useState<string | null>(null)
  const [exitPersonId, setExitPersonId] = useState<string | null>(null)
  const [editingGuest, setEditingGuest] = useState<GuestEditData | null>(null)

  const statusFilter = activeFilters.status?.[0]

  useEffect(() => {
    setPagination((p) => ({ ...p, pageIndex: 0 }))
  }, [debouncedSearch, statusFilter])

  const { data, isLoading } = usePersonsList({
    page: pagination.pageIndex + 1,
    pageSize: pagination.pageSize,
    search: debouncedSearch,
    status: statusFilter,
  })

  const items: PersonRow[] = data?.data?.items ?? []
  const total: number = data?.data?.total ?? 0

  function handleFilterChange(key: string, values: string[]) {
    setActiveFilters((prev) => ({ ...prev, [key]: values.slice(-1) }))
  }

  const columns = useMemo<ColumnDef<PersonRow>[]>(() => [
    {
      id: 'name',
      header: ({ column }) => <DataGridColumnHeader title="نام" column={column} />,
      cell: ({ row }) => (
        <div className="flex items-center gap-2">
          <UserAvatar
            name={`${row.original.firstName} ${row.original.lastName}`}
            image={row.original.photoUrl ? `/api/reception/persons/${row.original.id}/photo` : undefined}
            size="sm"
          />
          <span className="font-medium text-sm">{row.original.firstName} {row.original.lastName}</span>
          {row.original.isSupervisor && <Badge variant="outline" className="ms-2">سرپرست</Badge>}
        </div>
      ),
      meta: { skeleton: <Skeleton className="h-4 w-32" /> },
      size: 240,
      enableSorting: false,
    },
    {
      id: 'group',
      header: ({ column }) => <DataGridColumnHeader title="گروه" column={column} />,
      cell: ({ row }) => <span className="font-mono text-xs">#{row.original.group.code}</span>,
      meta: { skeleton: <Skeleton className="h-4 w-12" /> },
      size: 80,
      enableSorting: false,
    },
    {
      accessorKey: 'mobilePhone',
      id: 'mobilePhone',
      header: ({ column }) => <DataGridColumnHeader title="موبایل" column={column} />,
      cell: ({ row }) => <span className="font-mono text-xs">{row.original.mobile ?? '—'}</span>,
      meta: { skeleton: <Skeleton className="h-4 w-24" /> },
      size: 120,
      enableSorting: false,
    },
    {
      accessorKey: 'nationalCode',
      id: 'nationalCode',
      header: ({ column }) => <DataGridColumnHeader title="کد ملی" column={column} />,
      cell: ({ row }) => <span className="font-mono text-xs">{row.original.nationalCode ?? '—'}</span>,
      meta: { skeleton: <Skeleton className="h-4 w-24" /> },
      size: 120,
      enableSorting: false,
    },
    {
      id: 'gender',
      header: ({ column }) => <DataGridColumnHeader title="جنسیت" column={column} />,
      cell: ({ row }) => <Badge variant="secondary">{genderLabels[row.original.gender]}</Badge>,
      meta: { skeleton: <Skeleton className="h-5 w-14" /> },
      size: 90,
      enableSorting: false,
    },
    {
      id: 'ageGroup',
      header: ({ column }) => <DataGridColumnHeader title="رده‌ی سنی" column={column} />,
      cell: ({ row }) => <Badge variant="outline">{ageGroupLabels[row.original.ageGroup]}</Badge>,
      meta: { skeleton: <Skeleton className="h-5 w-20" /> },
      size: 120,
      enableSorting: false,
    },
    {
      id: 'card',
      header: ({ column }) => <DataGridColumnHeader title="کارت" column={column} />,
      cell: ({ row }) =>
        row.original.card ? (
          <Badge variant="primary">کارت #{row.original.card.number}</Badge>
        ) : (
          <Badge variant="outline">بدون کارت</Badge>
        ),
      meta: { skeleton: <Skeleton className="h-5 w-16" /> },
      size: 110,
      enableSorting: false,
    },
    {
      id: 'status',
      header: ({ column }) => <DataGridColumnHeader title="وضعیت" column={column} />,
      cell: ({ row }) => <PersonStatusBadge status={row.original.status} />,
      meta: { skeleton: <Skeleton className="h-5 w-20" /> },
      size: 120,
      enableSorting: false,
    },
    {
      accessorKey: 'createdAt',
      id: 'createdAt',
      header: ({ column }) => <DataGridColumnHeader title="زمان ثبت" column={column} />,
      cell: ({ row }) => <span className="text-xs text-muted-foreground">{toJalaliDateTime(row.original.createdAt)}</span>,
      meta: { skeleton: <Skeleton className="h-4 w-24" /> },
      size: 150,
      enableSorting: false,
    },
    {
      id: 'actions',
      header: '',
      cell: ({ row }) => (
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button
              variant="ghost"
              mode="icon"
              size="sm"
              onClick={(e) => e.stopPropagation()}
            >
              <MoreVertical className="size-4" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" onClick={(e) => e.stopPropagation()}>
            {row.original.status === 'REGISTERED' && row.original.isSupervisor && (
              <DropdownMenuItem onClick={() => setAdmitGroupId(row.original.group.id)}>پذیرش</DropdownMenuItem>
            )}
            <DropdownMenuItem
              onClick={() =>
                setEditingGuest({
                  id: row.original.id,
                  firstName: row.original.firstName,
                  lastName: row.original.lastName,
                  gender: row.original.gender,
                  ageGroup: row.original.ageGroup,
                  relationToSupervisor: row.original.relationToSupervisor,
                  nationalCode: row.original.nationalCode,
                  mobile: row.original.mobile,
                  province: row.original.province,
                  city: row.original.city,
                  address: row.original.address,
                  idDocType: row.original.idDocType,
                  isSupervisor: row.original.isSupervisor,
                })
              }
            >
              ویرایش
            </DropdownMenuItem>
            {row.original.status === 'ADMITTED' && (
              <DropdownMenuItem variant="destructive" onClick={() => setExitPersonId(row.original.id)}>خروج</DropdownMenuItem>
            )}
            <DropdownMenuItem onClick={() => router.push(`/dashboard/guests/groups/${row.original.group.id}`)}>
              مشاهده‌ی گروه
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      ),
      meta: { skeleton: <Skeleton className="h-8 w-8" /> },
      size: 60,
      enableSorting: false,
    },
  ], [router])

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

  if (!isLoading && items.length === 0 && !debouncedSearch) {
    return (
      <EmptyState
        title="هنوز فردی ثبت نشده"
        description="پس از پذیرش گروه‌ها، افراد در اینجا نمایش داده می‌شوند"
        illustration="2"
      />
    )
  }

  return (
    <>
      <DataGrid
        table={table}
        recordCount={total}
        isLoading={isLoading}
        onRowClick={(row) => router.push(`/dashboard/guests/groups/${row.group.id}`)}
      >
        <Card>
          <CardHeader className="flex-col sm:flex-row items-stretch sm:items-center py-5 gap-2.5">
            <ListToolbar
              search={search}
              onSearch={setSearch}
              searchPlaceholder="جستجو با نام، کد ملی یا شماره کارت..."
              searchClassName="ps-9 w-full sm:w-72"
              filters={[
                {
                  key: 'status',
                  label: 'وضعیت',
                  options: Object.entries(personStatusLabels).map(([value, label]) => ({ value, label })),
                },
              ]}
              activeFilters={activeFilters}
              onFilterChange={handleFilterChange}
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

      <AdmitConfirmDialog groupId={admitGroupId} open={admitGroupId !== null} onOpenChange={(o) => !o && setAdmitGroupId(null)} />
      <ExitPersonDialog personId={exitPersonId} open={exitPersonId !== null} onOpenChange={(o) => !o && setExitPersonId(null)} />
      <GuestEditSheet guest={editingGuest} onOpenChange={(o) => !o && setEditingGuest(null)} />
    </>
  )
}
