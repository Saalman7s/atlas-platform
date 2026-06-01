// Source: vendor/metronic/metronic-tailwind-react-demos/app/(protected)/network/user-table/saas-users/
'use client'

import { useCallback, useMemo, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { useRouter } from 'next/navigation'
import {
  ColumnDef,
  getCoreRowModel,
  getPaginationRowModel,
  PaginationState,
  SortingState,
  useReactTable,
} from '@tanstack/react-table'
import { Search, X, EllipsisVertical, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import {
  Badge, Button,
  Card, CardFooter, CardHeader, CardHeading, CardTable, CardToolbar,
  DataGrid, DataGridColumnHeader, DataGridPagination, DataGridTable,
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger,
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
  Input, ScrollArea, ScrollBar, Skeleton,
} from '@atlas/ui'
import { toJalali } from '@atlas/persian-date'
import { PersonnelAvatar } from '@/components/common/personnel-avatar'
import { useContract } from '../../components/contract-context'

interface Personnel {
  id: string
  firstName: string
  lastName: string
  nationalCode: string
  personnelCode: string
  mobile: string
  isActive: boolean
  createdAt: string
}

export default function PersonnelList() {
  const { contract } = useContract()
  const router = useRouter()
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false)
  const [deletePersonnelId, setDeletePersonnelId] = useState<string | undefined>()
  const [pagination, setPagination] = useState<PaginationState>({ pageIndex: 0, pageSize: 10 })
  const [sorting, setSorting] = useState<SortingState>([{ id: 'personnelCode', desc: false }])
  const [searchQuery, setSearchQuery] = useState('')
  const [debouncedSearch, setDebouncedSearch] = useState('')

  const { data, isLoading, refetch } = useQuery({
    queryKey: ['contract-personnel', contract?.id, pagination.pageIndex, pagination.pageSize, debouncedSearch],
    queryFn: async () => {
      const params = new URLSearchParams({
        contractId: contract?.id || '',
        page: String(pagination.pageIndex + 1),
        limit: String(pagination.pageSize),
        ...(debouncedSearch ? { search: debouncedSearch } : {}),
      })
      const response = await fetch(`/api/payroll-personnel?${params}`)
      if (!response.ok) throw new Error('خطا در دریافت پرسنل')
      return response.json()
    },
    enabled: !!contract?.id,
  })

  const personnel: Personnel[] = data?.data || []
  const total: number = data?.pagination?.total || 0
  const pageCount: number = data?.pagination?.totalPages || 0

  const handleSearchChange = useCallback((value: string) => {
    setSearchQuery(value)
    const timer = setTimeout(() => {
      setDebouncedSearch(value)
      setPagination((p) => ({ ...p, pageIndex: 0 }))
    }, 400)
    return () => clearTimeout(timer)
  }, [])

  const openDeleteDialog = (id: string, e: React.MouseEvent) => {
    e.stopPropagation() // Prevent row click
    setDeletePersonnelId(id)
    setDeleteDialogOpen(true)
  }

  const handleDelete = async () => {
    if (!deletePersonnelId) return

    const res = await fetch(`/api/payroll-personnel/${deletePersonnelId}`, {
      method: 'DELETE',
    })

    if (res.ok) {
      toast.success('پرسنل با موفقیت حذف شد')
      setDeleteDialogOpen(false)
      refetch()
    } else {
      toast.error('خطا در حذف پرسنل')
    }
  }

  const columns = useMemo<ColumnDef<Personnel>[]>(
    () => [
      {
        accessorKey: 'personnelCode',
        id: 'personnelCode',
        header: ({ column }) => (
          <DataGridColumnHeader title="کد پرسنلی" visibility={true} column={column} />
        ),
        cell: ({ row }) => (
          <span className="font-mono text-sm font-medium">{row.original.personnelCode}</span>
        ),
        size: 120,
        meta: { headerTitle: 'کد پرسنلی', skeleton: <Skeleton className="h-4 w-20" /> },
        enableSorting: true,
        enableHiding: true,
      },
      {
        accessorKey: 'firstName',
        id: 'name',
        header: ({ column }) => (
          <DataGridColumnHeader title="نام و نام خانوادگی" visibility={true} column={column} />
        ),
        cell: ({ row }) => (
          <div className="flex items-center gap-3">
            <PersonnelAvatar size="sm" />
            <div>
              <div className="font-medium text-sm">
              {row.original.firstName} {row.original.lastName}
            </div>
              <div className="text-xs text-muted-foreground">{row.original.nationalCode}</div>
            </div>
          </div>
        ),
        size: 220,
        meta: {
          headerTitle: 'نام و نام خانوادگی',
          skeleton: (
            <div className="flex items-center gap-3">
              <Skeleton className="size-8 rounded-full" />
              <div className="space-y-1"><Skeleton className="h-4 w-32" /><Skeleton className="h-3 w-24" /></div>
            </div>
          ),
        },
        enableSorting: true,
        enableHiding: false,
      },
      {
        accessorKey: 'mobile',
        id: 'mobile',
        header: ({ column }) => (
          <DataGridColumnHeader title="موبایل" visibility={true} column={column} />
        ),
        cell: ({ row }) => (
          <span className="font-mono text-sm">{row.original.mobile}</span>
        ),
        size: 140,
        meta: { headerTitle: 'موبایل', skeleton: <Skeleton className="h-4 w-28" /> },
        enableSorting: false,
        enableHiding: true,
      },
      {
        accessorKey: 'isActive',
        id: 'isActive',
        header: ({ column }) => (
          <DataGridColumnHeader title="وضعیت" visibility={true} column={column} />
        ),
        cell: ({ row }) => (
          <Badge variant={row.original.isActive ? 'success' : 'secondary'} appearance="light" size="sm">
            {row.original.isActive ? 'فعال' : 'غیرفعال'}
          </Badge>
        ),
        size: 100,
        meta: { headerTitle: 'وضعیت', skeleton: <Skeleton className="h-5 w-16" /> },
        enableSorting: true,
        enableHiding: true,
      },
      {
        accessorKey: 'createdAt',
        id: 'createdAt',
        header: ({ column }) => (
          <DataGridColumnHeader title="تاریخ ثبت" visibility={true} column={column} />
        ),
        cell: ({ row }) => (
          <span className="text-sm">{toJalali(row.original.createdAt)}</span>
        ),
        size: 130,
        meta: { headerTitle: 'تاریخ ثبت', skeleton: <Skeleton className="h-4 w-24" /> },
        enableSorting: true,
        enableHiding: true,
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
                aria-label="عملیات"
                onClick={(e) => e.stopPropagation()}
              >
                <EllipsisVertical className="size-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="min-w-36">
              <DropdownMenuItem 
                onClick={(e) => openDeleteDialog(row.original.id, e)}
                className="text-destructive focus:text-destructive"
              >
                <Trash2 className="size-4 me-2" />
                حذف پرسنل
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        ),
        size: 60,
        meta: { skeleton: <Skeleton className="h-8 w-8" /> },
        enableSorting: false,
        enableHiding: false,
      },
    ],
    [openDeleteDialog]
  )

  const table = useReactTable({
    data: personnel,
    columns,
    pageCount,
    state: { pagination, sorting },
    onPaginationChange: setPagination,
    onSortingChange: setSorting,
    getCoreRowModel: getCoreRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    manualPagination: true,
    manualSorting: true,
  })

  return (
    <>
      <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>حذف پرسنل</AlertDialogTitle>
            <AlertDialogDescription>
              آیا از حذف این پرسنل اطمینان دارید؟ این عملیات قابل بازگشت نیست.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>انصراف</AlertDialogCancel>
            <AlertDialogAction 
              onClick={handleDelete}
              className="bg-destructive hover:bg-destructive/90"
            >
              حذف
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    <DataGrid 
      table={table} 
      recordCount={total}
      isLoading={isLoading}
      tableLayout={{ columnsResizable: true, columnsPinnable: true, columnsMovable: true, columnsVisibility: true }}
      tableClassNames={{ edgeCell: 'px-5' }}
    >
      <Card>
        <CardHeader>
          <CardHeading>
            <span className="text-base font-semibold">پرسنل پیمان</span>
          </CardHeading>
          <CardToolbar>
            <div className="relative flex-1 min-w-64">
              <Search className="absolute start-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
              <Input
                placeholder="جستجو بر اساس نام، کد پرسنلی یا کد ملی..."
                value={searchQuery}
                onChange={(e) => handleSearchChange(e.target.value)}
                className="ps-9 pe-9"
              />
              {searchQuery && (
                <Button
                  variant="ghost"
                  size="icon"
                  className="absolute end-1 top-1/2 -translate-y-1/2 size-7"
                  onClick={() => handleSearchChange('')}
                >
                  <X className="size-4" />
                </Button>
              )}
            </div>
          </CardToolbar>
        </CardHeader>
        <CardTable>
          <ScrollArea className="h-full">
            <DataGridTable />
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
