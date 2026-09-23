'use client'

import { useMemo, useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import {
  ColumnDef, getCoreRowModel, getFilteredRowModel,
  getPaginationRowModel, getSortedRowModel,
  PaginationState, SortingState, useReactTable,
} from '@tanstack/react-table'
import { Plus, Search, X, EllipsisVertical, UserCircle2, Upload, Trash2, RotateCcw } from 'lucide-react'
import { useQuery } from '@tanstack/react-query'
import { toast } from 'sonner'
import {
  Badge, Button,
  Card, CardFooter, CardHeader, CardHeading, CardTable, CardToolbar,
  DataGrid, DataGridColumnHeader, DataGridPagination, DataGridTable,
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger,
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
  Input, ScrollArea, ScrollBar, Skeleton,
  Tabs, TabsList, TabsTrigger,
} from '@atlas/ui'
import { Container } from '@atlas/ui'
import { Toolbar, ToolbarHeading, ToolbarTitle, ToolbarActions } from '@atlas/ui'
import { toJalali } from '@atlas/persian-date'
import { PersonnelFormSheet } from './components/personnel-form-sheet'
import { PersonnelAvatar } from '@/components/common/personnel-avatar'

interface IPersonnel {
  id: string
  firstName: string
  lastName: string
  nationalCode: string
  mobile: string
  personnelCode: string
  isActive: boolean
  deletedAt?: string | null
  contract?: { name: string; city: string; province?: string | null } | null
  _count?: { payrollItems: number }
}

export default function PersonnelPage() {
  const router = useRouter()
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false)
  const [deletePersonnelId, setDeletePersonnelId] = useState<string | undefined>()
  const [sheetOpen, setSheetOpen] = useState(false)
  const [editPersonnelId, setEditPersonnelId] = useState<string | undefined>()
  const [sheetMode, setSheetMode] = useState<'new' | 'edit'>('new')
  const [pagination, setPagination] = useState<PaginationState>({ pageIndex: 0, pageSize: 10 })
  const [sorting, setSorting] = useState<SortingState>([])
  const [searchQuery, setSearchQuery] = useState('')
  const [inputValue, setInputValue] = useState('')
  const [view, setView] = useState<'active' | 'deleted'>('active')
  const [restoreDialogOpen, setRestoreDialogOpen] = useState(false)
  const [restorePersonnelId, setRestorePersonnelId] = useState<string | undefined>()
  const [permanentDeleteDialogOpen, setPermanentDeleteDialogOpen] = useState(false)
  const [permanentDeletePersonnelId, setPermanentDeletePersonnelId] = useState<string | undefined>()

  const { data, isLoading, refetch } = useQuery({
    queryKey: ['payroll-personnel', pagination, sorting, searchQuery, view],
    queryFn: async () => {
      const params = new URLSearchParams({
        page: String(pagination.pageIndex + 1),
        limit: String(pagination.pageSize),
        ...(searchQuery ? { search: searchQuery } : {}),
        ...(view === 'deleted' ? { deleted: 'true' } : {}),
      })
      const res = await fetch(`/api/payroll-personnel?${params}`)
      return res.json()
    },
    staleTime: 30000,
  })

  const toggleActive = async (id: string, isActive: boolean) => {
    const res = await fetch(`/api/payroll-personnel/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ isActive: !isActive }),
    })
    if (res.ok) {
      toast.success(!isActive ? 'پرسنل فعال شد' : 'پرسنل غیرفعال شد')
      refetch()
    }
  }

  const openDeleteDialog = (id: string) => {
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

  const openRestoreDialog = (id: string) => {
    setRestorePersonnelId(id)
    setRestoreDialogOpen(true)
  }

  const handleRestore = async () => {
    if (!restorePersonnelId) return

    const res = await fetch(`/api/payroll-personnel/${restorePersonnelId}/restore`, {
      method: 'PATCH',
    })
    const body = await res.json()

    if (res.ok) {
      toast.success('پرسنل با موفقیت بازگردانی شد')
      setRestoreDialogOpen(false)
      refetch()
    } else {
      toast.error(body.error || 'خطا در بازگردانی پرسنل')
    }
  }

  const openPermanentDeleteDialog = (id: string) => {
    setPermanentDeletePersonnelId(id)
    setPermanentDeleteDialogOpen(true)
  }

  const handlePermanentDelete = async () => {
    if (!permanentDeletePersonnelId) return

    const res = await fetch(`/api/payroll-personnel/${permanentDeletePersonnelId}/permanent`, {
      method: 'DELETE',
    })
    const body = await res.json()

    if (res.ok) {
      toast.success('پرسنل برای همیشه حذف شد')
      setPermanentDeleteDialogOpen(false)
      refetch()
    } else {
      toast.error(body.error || 'خطا در حذف قطعی پرسنل')
    }
  }

  const openNewSheet = () => {
    setSheetMode('new')
    setEditPersonnelId(undefined)
    setSheetOpen(true)
  }

  const openEditSheet = (id: string) => {
    setSheetMode('edit')
    setEditPersonnelId(id)
    setSheetOpen(true)
  }

  const columns = useMemo<ColumnDef<IPersonnel>[]>(() => [
    {
      accessorKey: 'firstName',
      id: 'name',
      header: ({ column }) => <DataGridColumnHeader title="نام پرسنل" visibility column={column} />,
      cell: ({ row }) => (
        <div className="flex items-center gap-3">
          <PersonnelAvatar size="sm" />
          <div className="flex flex-col gap-0.5 min-w-0">
            <span className="font-medium text-sm">{row.original.firstName} {row.original.lastName}</span>
            <span className="text-xs text-muted-foreground font-mono">{row.original.personnelCode}</span>
          </div>
        </div>
      ),
      size: 240,
      meta: { headerTitle: 'نام', skeleton: <div className="flex items-center gap-3"><Skeleton className="size-8 rounded-full" /><div className="space-y-1"><Skeleton className="h-4 w-36" /><Skeleton className="h-3 w-20" /></div></div> },
      enableSorting: true,
    },
    {
      accessorKey: 'nationalCode',
      id: 'nationalCode',
      header: ({ column }) => <DataGridColumnHeader title="کد ملی" visibility column={column} />,
      cell: ({ row }) => (
        <span className="text-sm font-mono text-muted-foreground" dir="ltr">{row.original.nationalCode}</span>
      ),
      size: 130,
      meta: { headerTitle: 'کد ملی', skeleton: <Skeleton className="h-4 w-24" /> },
      enableSorting: false,
    },
    {
      accessorKey: 'mobile',
      id: 'mobile',
      header: ({ column }) => <DataGridColumnHeader title="موبایل" visibility column={column} />,
      cell: ({ row }) => (
        <span className="text-sm font-mono" dir="ltr">{row.original.mobile}</span>
      ),
      size: 130,
      meta: { headerTitle: 'موبایل', skeleton: <Skeleton className="h-4 w-24" /> },
      enableSorting: false,
    },
    {
      accessorKey: 'contract',
      id: 'contract',
      header: ({ column }) => <DataGridColumnHeader title="پیمان" visibility column={column} />,
      cell: ({ row }) => (
        <div className="flex flex-col gap-0.5">
          <span className="text-sm">{row.original.contract?.name ?? '—'}</span>
          {(row.original.contract?.province || row.original.contract?.city) && (
            <span className="text-xs text-muted-foreground">
              {row.original.contract.province ? `${row.original.contract.province}` : ''}{row.original.contract.city ? `${row.original.contract.province ? '، ' : ''}${row.original.contract.city}` : ''}
            </span>
          )}
        </div>
      ),
      size: 180,
      meta: { headerTitle: 'پیمان', skeleton: <Skeleton className="h-4 w-28" /> },
      enableSorting: false,
    },
    {
      accessorKey: '_count',
      id: 'payrollItems',
      header: ({ column }) => <DataGridColumnHeader title="فیش‌ها" visibility column={column} />,
      cell: ({ row }) => (
        <Badge variant="info" appearance="light" size="sm">
          {row.original._count?.payrollItems ?? 0} فیش
        </Badge>
      ),
      size: 90,
      meta: { headerTitle: 'فیش‌ها', skeleton: <Skeleton className="h-6 w-14" /> },
      enableSorting: false,
    },
    view === 'deleted'
      ? {
          accessorKey: 'deletedAt',
          id: 'deletedAt',
          header: ({ column }) => <DataGridColumnHeader title="تاریخ حذف" visibility column={column} />,
          cell: ({ row }) => (
            <span className="text-sm text-muted-foreground">
              {row.original.deletedAt ? toJalali(row.original.deletedAt) : '—'}
            </span>
          ),
          size: 120,
          meta: { headerTitle: 'تاریخ حذف', skeleton: <Skeleton className="h-4 w-24" /> },
          enableSorting: false,
        }
      : {
          accessorKey: 'isActive',
          id: 'isActive',
          header: ({ column }) => <DataGridColumnHeader title="وضعیت" visibility column={column} />,
          cell: ({ row }) => (
            <Badge variant={row.original.isActive ? 'success' : 'secondary'} appearance="light" size="sm">
              {row.original.isActive ? 'فعال' : 'غیرفعال'}
            </Badge>
          ),
          size: 90,
          meta: { headerTitle: 'وضعیت', skeleton: <Skeleton className="h-6 w-14" /> },
          enableSorting: false,
        },
    {
      id: 'actions',
      header: '',
      cell: ({ row }) =>
        view === 'deleted' ? (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" mode="icon" size="sm" aria-label="عملیات">
                <EllipsisVertical className="size-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="min-w-36">
              <DropdownMenuItem onClick={() => openRestoreDialog(row.original.id)}>
                <RotateCcw className="size-4 me-2" />
                بازگردانی
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem
                onClick={() => openPermanentDeleteDialog(row.original.id)}
                className="text-destructive focus:text-destructive"
              >
                <Trash2 className="size-4 me-2" />
                حذف قطعی
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        ) : (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" mode="icon" size="sm" aria-label="عملیات">
                <EllipsisVertical className="size-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="min-w-36">
              <DropdownMenuItem onClick={() => openEditSheet(row.original.id)}>
                ویرایش پرسنل
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem onClick={() => toggleActive(row.original.id, row.original.isActive)}>
                {row.original.isActive ? 'غیرفعال کردن' : 'فعال کردن'}
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem
                onClick={() => openDeleteDialog(row.original.id)}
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
  ], [view])

  const table = useReactTable({
    columns,
    data: data?.data || [],
    pageCount: Math.ceil((data?.pagination?.total || 0) / pagination.pageSize),
    getRowId: (row: IPersonnel) => row.id,
    state: { pagination, sorting },
    columnResizeMode: 'onChange',
    onPaginationChange: setPagination,
    onSortingChange: setSorting,
    getCoreRowModel: getCoreRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    getSortedRowModel: getSortedRowModel(),
    manualPagination: true,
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
      <AlertDialog open={restoreDialogOpen} onOpenChange={setRestoreDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>بازگردانی پرسنل</AlertDialogTitle>
            <AlertDialogDescription>
              آیا از بازگردانی این پرسنل اطمینان دارید؟ پرسنل مجدداً فعال و در لیست اصلی نمایش داده می‌شود.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>انصراف</AlertDialogCancel>
            <AlertDialogAction onClick={handleRestore}>
              بازگردانی
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
      <AlertDialog open={permanentDeleteDialogOpen} onOpenChange={setPermanentDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>حذف قطعی پرسنل</AlertDialogTitle>
            <AlertDialogDescription>
              این عملیات غیرقابل بازگشت است و تمام اطلاعات این پرسنل برای همیشه حذف می‌شود. آیا مطمئن هستید؟
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>انصراف</AlertDialogCancel>
            <AlertDialogAction
              onClick={handlePermanentDelete}
              className="bg-destructive hover:bg-destructive/90"
            >
              حذف قطعی
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
      <PersonnelFormSheet
        mode={sheetMode}
        open={sheetOpen}
        onOpenChange={setSheetOpen}
        personnelId={editPersonnelId}
      />
      <Container>
        <Toolbar>
          <ToolbarHeading>
            <ToolbarTitle>پرسنل</ToolbarTitle>
            <p className="text-sm text-muted-foreground">
              مدیریت پرسنل پیمان‌ها، کد ملی و شماره موبایل آن‌ها
            </p>
          </ToolbarHeading>
          <ToolbarActions>
            <Link href="/dashboard/personnel/bulk-import">
              <Button variant="outline" size="sm">
                <Upload className="size-4" />
                ورود دسته‌ای
              </Button>
            </Link>
            <Link href="/dashboard/personnel/new"><Button variant="primary" size="sm">
              <Plus className="size-4" />
              پرسنل جدید
            </Button></Link>
          </ToolbarActions>
        </Toolbar>
      </Container>
      <Container>
        <Tabs
          value={view}
          onValueChange={(v) => {
            setView(v as 'active' | 'deleted')
            setPagination((p) => ({ ...p, pageIndex: 0 }))
          }}
          className="mb-5"
        >
          <TabsList>
            <TabsTrigger value="active">پرسنل فعال</TabsTrigger>
            <TabsTrigger value="deleted">پرسنل حذف‌شده</TabsTrigger>
          </TabsList>
        </Tabs>
      </Container>
      <Container>
        <DataGrid table={table} recordCount={data?.pagination?.total || 0} isLoading={isLoading}
          tableLayout={{ columnsResizable: true, columnsPinnable: true, columnsMovable: true, columnsVisibility: true }}
          tableClassNames={{ edgeCell: 'px-5' }}>
          <Card>
            <CardHeader>
              <CardHeading>
                {/* عنوان صفحه به Toolbar رفت؛ چیزی که به داده وابسته است این‌جا می‌ماند */}
                <span className="text-sm text-muted-foreground">
                  {isLoading
                    ? 'در حال بارگذاری...'
                    : `${(data?.pagination?.total ?? 0).toLocaleString('fa-IR')} پرسنل`}
                </span>
              </CardHeading>
              <CardToolbar>
                <div className="relative">
                  <Search className="size-4 text-muted-foreground absolute start-3 top-1/2 -translate-y-1/2" />
                  <Input
                    placeholder="جستجو (نام، کد ملی، موبایل)..."
                    value={inputValue}
                    onChange={(e) => setInputValue(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        setSearchQuery(inputValue)
                        setPagination(p => ({ ...p, pageIndex: 0 }))
                      }
                    }}
                    className="ps-9 w-64"
                  />
                  {inputValue.length > 0 && (
                    <Button mode="icon" variant="dim" className="absolute end-1.5 top-1/2 -translate-y-1/2 h-6 w-6"
                      onClick={() => { setSearchQuery(''); setInputValue('') }}>
                      <X />
                    </Button>
                  )}
                </div>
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
