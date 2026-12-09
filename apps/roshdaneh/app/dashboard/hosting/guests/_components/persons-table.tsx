// Source: apps/etebar/app/dashboard/expenses/_components/expenses-table.tsx (الگوی DataGrid) + apps/etebar/app/dashboard/personnel/_components/personnel-table.tsx (ستون نام با UserAvatar)
'use client'

import { useMemo, useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import {
  ColumnDef,
  getCoreRowModel,
  getPaginationRowModel,
  PaginationState,
  SortingState,
  useReactTable,
} from '@tanstack/react-table'
import { MoreVertical } from 'lucide-react'
import { toJalali, toJalaliDateTime } from '@atlas/persian-date'
import { ListToolbar } from '@atlas/ui'
import { EmptyState } from '@atlas/ui'
import { useDebouncedSearch } from '@/bonyad/hooks/use-debounced-search'
import { usePersonsList } from '@/bonyad/hooks/use-dashboard'
import { useAdmitGroup } from '@/bonyad/hooks/use-reception'
import { genderLabels, ageGroupLabels, personStatusLabels, presenceStatusLabels, registrationStatusLabels } from '@/bonyad/lib/hosting/constants/person'
import { mealSlotLabels } from '@/bonyad/lib/hosting/constants/meal'
import { PersonStatusBadge } from '@/bonyad/components/common/person-status-badge'
import { GuestEditSheet, type GuestEditData } from '@/bonyad/components/common/guest-edit-sheet'
import { ExitPersonDialog } from '@/bonyad/components/common/exit-person-dialog'
import { Badge } from '@atlas/ui'
import { Button } from '@atlas/ui'
import { UserAvatar } from '@/bonyad/components/ui/user-avatar'
import { Card, CardFooter, CardHeader, CardTable } from '@atlas/ui'
import { DataGrid } from '@atlas/ui'
import { DataGridColumnHeader } from '@atlas/ui'
import { DataGridPagination } from '@atlas/ui'
import { DataGridTable } from '@atlas/ui'
import { ScrollArea, ScrollBar } from '@atlas/ui'
import { Skeleton } from '@atlas/ui'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@atlas/ui'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@atlas/ui'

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
  exitedAt: string | null
  photoUrl: string | null
  group: {
    id: string
    code: number
    event?: { id: string; name: string }
    entryDate: string | null
    entrySlot: string | null
    exitDate: string | null
    exitSlot: string | null
  }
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


export function PersonsTable({
  eventId,
  initialPresenceFilter,
}: { eventId?: string; initialPresenceFilter?: string } = {}) {
  const router = useRouter()
  const [pagination, setPagination] = useState<PaginationState>({ pageIndex: 0, pageSize: 10 })
  const [sorting, setSorting] = useState<SortingState>([{ id: 'createdAt', desc: true }])
  const { search, debouncedSearch, setSearch } = useDebouncedSearch()
  const [activeFilters, setActiveFilters] = useState<Record<string, string[]>>(() =>
    initialPresenceFilter ? { presence: [initialPresenceFilter] } : ({} as Record<string, string[]>)
  )
  const [admitGroupId, setAdmitGroupId] = useState<string | null>(null)
  const [exitPersonId, setExitPersonId] = useState<string | null>(null)
  const [editingGuest, setEditingGuest] = useState<GuestEditData | null>(null)

  const statusFilter = activeFilters.status?.[0]
  const registrationStatusFilter = activeFilters.registrationStatus?.[0]
  const genderFilter = activeFilters.gender?.[0]
  const ageGroupFilter = activeFilters.ageGroup?.[0]
  const cardFilter = activeFilters.card?.[0]
  const supervisorFilter = activeFilters.supervisor?.[0]
  const presenceFilter = activeFilters.presence?.[0]

  useEffect(() => {
    setPagination((p) => ({ ...p, pageIndex: 0 }))
  }, [debouncedSearch, statusFilter, registrationStatusFilter, genderFilter, ageGroupFilter, cardFilter, supervisorFilter, presenceFilter])

  const { data, isLoading } = usePersonsList({
    eventId,
    page: pagination.pageIndex + 1,
    pageSize: pagination.pageSize,
    search: debouncedSearch,
    status: statusFilter,
    registrationStatus: registrationStatusFilter,
    gender: genderFilter,
    ageGroup: ageGroupFilter,
    hasCard: cardFilter === 'has' ? 'true' : cardFilter === 'none' ? 'false' : undefined,
    isSupervisor: supervisorFilter === 'yes' ? 'true' : supervisorFilter === 'no' ? 'false' : undefined,
    presenceStatus: presenceFilter,
    sortBy: sorting[0]?.id,
    sortOrder: sorting[0]?.desc ? 'desc' : 'asc',
  })

  const items: PersonRow[] = data?.data?.items ?? []
  const total: number = data?.data?.total ?? 0

  function handleFilterChange(key: string, values: string[]) {
    setActiveFilters((prev) => ({ ...prev, [key]: values.slice(-1) }))
  }

  const columns = useMemo<ColumnDef<PersonRow>[]>(() => [
    {
      id: 'name',
      accessorFn: (row) => `${row.firstName} ${row.lastName}`,
      header: ({ column }) => <DataGridColumnHeader title="نام" column={column} />,
      cell: ({ row }) => (
        <div className="flex items-center gap-2">
          <UserAvatar
            name={`${row.original.firstName} ${row.original.lastName}`}
            image={row.original.photoUrl ? `/api/hosting/reception/persons/${row.original.id}/photo` : undefined}
            size="sm"
          />
          <span className="font-medium text-sm">{row.original.firstName} {row.original.lastName}</span>
          {row.original.isSupervisor && <Badge variant="outline" className="ms-2">سرپرست</Badge>}
        </div>
      ),
      meta: { headerTitle: 'نام', skeleton: <Skeleton className="h-4 w-32" /> },
      size: 240,
      enableSorting: true,
      enableHiding: false,
    },
    {
      accessorKey: 'group',
      id: 'group',
      header: ({ column }) => <DataGridColumnHeader title="گروه" visibility column={column} />,
      cell: ({ row }) => <span className="font-mono text-xs">#{row.original.group.code}</span>,
      meta: { headerTitle: 'گروه', skeleton: <Skeleton className="h-4 w-12" /> },
      size: 80,
      enableSorting: true,
    },
    ...(eventId === 'all'
      ? [
          {
            id: 'event',
            header: ({ column }) => <DataGridColumnHeader title="دوره" visibility column={column} />,
            cell: ({ row }) => <span className="text-xs">{row.original.group.event?.name ?? '—'}</span>,
            meta: { headerTitle: 'دوره', skeleton: <Skeleton className="h-4 w-24" /> },
            size: 140,
            enableSorting: false,
          } satisfies ColumnDef<PersonRow>,
        ]
      : []),
    {
      accessorKey: 'mobile',
      id: 'mobile',
      header: ({ column }) => <DataGridColumnHeader title="موبایل" visibility column={column} />,
      cell: ({ row }) => <span className="font-mono text-xs">{row.original.mobile ?? '—'}</span>,
      meta: { headerTitle: 'موبایل', skeleton: <Skeleton className="h-4 w-24" /> },
      size: 120,
      enableSorting: true,
    },
    {
      accessorKey: 'nationalCode',
      id: 'nationalCode',
      header: ({ column }) => <DataGridColumnHeader title="کد ملی" visibility column={column} />,
      cell: ({ row }) => <span className="font-mono text-xs">{row.original.nationalCode ?? '—'}</span>,
      meta: { headerTitle: 'کد ملی', skeleton: <Skeleton className="h-4 w-24" /> },
      size: 120,
      enableSorting: true,
    },
    {
      accessorKey: 'gender',
      id: 'gender',
      header: ({ column }) => <DataGridColumnHeader title="جنسیت" visibility column={column} />,
      cell: ({ row }) => <Badge variant="secondary">{genderLabels[row.original.gender]}</Badge>,
      meta: { headerTitle: 'جنسیت', skeleton: <Skeleton className="h-5 w-14" /> },
      size: 90,
      enableSorting: true,
    },
    {
      accessorKey: 'ageGroup',
      id: 'ageGroup',
      header: ({ column }) => <DataGridColumnHeader title="رده‌ی سنی" visibility column={column} />,
      cell: ({ row }) => <Badge variant="outline">{ageGroupLabels[row.original.ageGroup]}</Badge>,
      meta: { headerTitle: 'رده‌ی سنی', skeleton: <Skeleton className="h-5 w-20" /> },
      size: 120,
      enableSorting: true,
    },
    {
      accessorKey: 'card',
      id: 'card',
      header: ({ column }) => <DataGridColumnHeader title="کارت" visibility column={column} />,
      cell: ({ row }) =>
        row.original.card ? (
          <Badge variant="primary">کارت #{row.original.card.number}</Badge>
        ) : (
          <Badge variant="outline">بدون کارت</Badge>
        ),
      meta: { headerTitle: 'کارت', skeleton: <Skeleton className="h-5 w-16" /> },
      size: 110,
      enableSorting: true,
    },
    {
      accessorKey: 'status',
      id: 'status',
      header: ({ column }) => <DataGridColumnHeader title="وضعیت" visibility column={column} />,
      cell: ({ row }) => <PersonStatusBadge status={row.original.status} />,
      meta: { headerTitle: 'وضعیت', skeleton: <Skeleton className="h-5 w-20" /> },
      size: 120,
      enableSorting: true,
    },
    {
      accessorKey: 'createdAt',
      id: 'createdAt',
      header: ({ column }) => <DataGridColumnHeader title="زمان ثبت" visibility column={column} />,
      cell: ({ row }) => <span className="text-xs text-muted-foreground">{toJalaliDateTime(row.original.createdAt)}</span>,
      meta: { headerTitle: 'زمان ثبت', skeleton: <Skeleton className="h-4 w-24" /> },
      size: 150,
      enableSorting: true,
    },
    {
      accessorKey: 'exitedAt',
      id: 'exitedAt',
      header: ({ column }) => <DataGridColumnHeader title="زمان خروج" visibility column={column} />,
      cell: ({ row }) => (
        <span className="text-xs text-muted-foreground">
          {row.original.exitedAt ? toJalaliDateTime(row.original.exitedAt) : '—'}
        </span>
      ),
      meta: { headerTitle: 'زمان خروج', skeleton: <Skeleton className="h-4 w-24" /> },
      size: 150,
      enableSorting: true,
    },
    {
      id: 'declaredEntry',
      header: ({ column }) => <DataGridColumnHeader title="ورود اعلامی" visibility column={column} />,
      cell: ({ row }) => {
        const g = row.original.group
        return (
          <span className="text-xs text-muted-foreground">
            {g.entryDate && g.entrySlot ? `${toJalali(g.entryDate)} — ${mealSlotLabels[g.entrySlot]}` : '—'}
          </span>
        )
      },
      meta: { headerTitle: 'ورود اعلامی', skeleton: <Skeleton className="h-4 w-28" /> },
      size: 170,
      enableSorting: false,
    },
    {
      id: 'declaredExit',
      header: ({ column }) => <DataGridColumnHeader title="خروج اعلامی" visibility column={column} />,
      cell: ({ row }) => {
        const g = row.original.group
        return (
          <span className="text-xs text-muted-foreground">
            {g.exitDate && g.exitSlot ? `${toJalali(g.exitDate)} — ${mealSlotLabels[g.exitSlot]}` : '—'}
          </span>
        )
      },
      meta: { headerTitle: 'خروج اعلامی', skeleton: <Skeleton className="h-4 w-28" /> },
      size: 170,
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
            <DropdownMenuItem onClick={() => router.push(`/dashboard/hosting/guests/groups/${row.original.group.id}`)}>
              مشاهده‌ی گروه
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      ),
      meta: { skeleton: <Skeleton className="h-8 w-8" /> },
      size: 60,
      enableSorting: false,
      enableHiding: false,
      enableResizing: false,
    },
  ], [router, eventId])

  const [columnOrder, setColumnOrder] = useState<string[]>(() => columns.map((col) => col.id as string))

  const table = useReactTable({
    columns,
    data: items,
    pageCount: Math.ceil(total / pagination.pageSize),
    getRowId: (row) => row.id,
    state: { pagination, sorting, columnOrder },
    columnResizeMode: 'onChange',
    onPaginationChange: setPagination,
    onSortingChange: setSorting,
    onColumnOrderChange: setColumnOrder,
    getCoreRowModel: getCoreRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    manualPagination: true,
    manualSorting: true,
  })

  const hasActiveFilters = Object.values(activeFilters).some((values) => values.length > 0)

  if (!isLoading && items.length === 0 && !debouncedSearch && !hasActiveFilters) {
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
        onRowClick={(row) => router.push(`/dashboard/hosting/guests/groups/${row.group.id}`)}
        tableLayout={{
          columnsResizable: true,
          columnsPinnable: true,
          columnsMovable: true,
          columnsVisibility: true,
        }}
      >
        <Card>
          <CardHeader className="flex-col sm:flex-row items-stretch sm:items-center py-5 gap-2.5">
            <ListToolbar
              search={search}
              onSearch={setSearch}
              searchPlaceholder="جستجو با نام، کد ملی، موبایل یا شماره کارت..."
              searchClassName="ps-9 w-full sm:w-72"
              filters={[
                {
                  key: 'status',
                  label: 'وضعیت',
                  options: [
                    { value: 'REGISTRATION', label: 'ثبت‌نامی' },
                    { value: 'ADMITTED', label: personStatusLabels.ADMITTED },
                    { value: 'EXITED', label: personStatusLabels.EXITED },
                    { value: 'CANCELLED', label: personStatusLabels.CANCELLED },
                  ],
                },
                {
                  key: 'registrationStatus',
                  label: 'وضعیت ثبت‌نام',
                  options: Object.entries(registrationStatusLabels).map(([value, label]) => ({ value, label })),
                },
                {
                  key: 'gender',
                  label: 'جنسیت',
                  options: Object.entries(genderLabels).map(([value, label]) => ({ value, label })),
                },
                {
                  key: 'ageGroup',
                  label: 'رده‌ی سنی',
                  options: Object.entries(ageGroupLabels).map(([value, label]) => ({ value, label })),
                },
                {
                  key: 'card',
                  label: 'کارت',
                  options: [
                    { value: 'has', label: 'دارای کارت' },
                    { value: 'none', label: 'بدون کارت' },
                  ],
                },
                {
                  key: 'supervisor',
                  label: 'سرپرست',
                  options: [
                    { value: 'yes', label: 'سرپرست' },
                    { value: 'no', label: 'غیر سرپرست' },
                  ],
                },
                {
                  key: 'presence',
                  label: 'وضعیت حضور',
                  options: [
                    { value: 'INSIDE', label: presenceStatusLabels.INSIDE },
                    { value: 'TEMP_OUT', label: presenceStatusLabels.TEMP_OUT },
                    { value: 'NOT_ENTERED', label: presenceStatusLabels.NOT_ENTERED },
                  ],
                },
              ]}
              activeFilters={activeFilters}
              onFilterChange={handleFilterChange}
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

      <AdmitConfirmDialog groupId={admitGroupId} open={admitGroupId !== null} onOpenChange={(o) => !o && setAdmitGroupId(null)} />
      <ExitPersonDialog personId={exitPersonId} open={exitPersonId !== null} onOpenChange={(o) => !o && setExitPersonId(null)} />
      <GuestEditSheet guest={editingGuest} onOpenChange={(o) => !o && setEditingGuest(null)} />
    </>
  )
}
