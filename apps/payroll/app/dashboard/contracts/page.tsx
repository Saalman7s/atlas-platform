'use client'

import { useMemo, useState } from 'react'
import Link from 'next/link'
import {
  ColumnDef, getCoreRowModel, getFilteredRowModel,
  getPaginationRowModel, getSortedRowModel,
  PaginationState, SortingState, useReactTable,
} from '@tanstack/react-table'
import { Plus, Search, X, EllipsisVertical, Building2 } from 'lucide-react'
import { useQuery } from '@tanstack/react-query'
import { toast } from 'sonner'
import {
  Badge, Button,
  Card, CardFooter, CardHeader, CardHeading, CardTable, CardToolbar,
  DataGrid, DataGridColumnHeader, DataGridPagination, DataGridTable,
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger,
  Input, ScrollArea, ScrollBar, Skeleton,
} from '@atlas/ui'
import { Container } from '@atlas/ui'
import { Toolbar, ToolbarHeading, ToolbarTitle, ToolbarActions } from '@atlas/ui'
import { ContractFormSheet } from './components/contract-form-sheet'

interface IContract {
  id: string
  name: string
  contractNumber?: string | null
  province?: string | null
  city: string
  isActive: boolean
  startDate: string
  endDate?: string | null
  _count: { personnel: number }
  managerUser?: { name: string } | null
}

export default function ContractsPage() {
  const [sheetOpen, setSheetOpen] = useState(false)
  const [editContractId, setEditContractId] = useState<string | undefined>()
  const [sheetMode, setSheetMode] = useState<'new' | 'edit'>('new')
  const [pagination, setPagination] = useState<PaginationState>({ pageIndex: 0, pageSize: 10 })
  const [sorting, setSorting] = useState<SortingState>([])
  const [searchQuery, setSearchQuery] = useState('')
  const [inputValue, setInputValue] = useState('')

  const { data, isLoading, refetch } = useQuery({
    queryKey: ['payroll-contracts', pagination, sorting, searchQuery],
    queryFn: async () => {
      const params = new URLSearchParams({
        page: String(pagination.pageIndex + 1),
        limit: String(pagination.pageSize),
        ...(searchQuery ? { search: searchQuery } : {}),
      })
      const res = await fetch(`/api/payroll-contracts?${params}`)
      return res.json()
    },
    staleTime: 30000,
  })

  const toggleActive = async (id: string, isActive: boolean) => {
    const res = await fetch(`/api/payroll-contracts/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ isActive: !isActive }),
    })
    if (res.ok) {
      toast.success(!isActive ? 'پیمان فعال شد' : 'پیمان غیرفعال شد')
      refetch()
    }
  }

  const openNewSheet = () => {
    setSheetMode('new')
    setEditContractId(undefined)
    setSheetOpen(true)
  }

  const openEditSheet = (id: string) => {
    setSheetMode('edit')
    setEditContractId(id)
    setSheetOpen(true)
  }

  const columns = useMemo<ColumnDef<IContract>[]>(() => [
    {
      accessorKey: 'name',
      id: 'name',
      header: ({ column }) => <DataGridColumnHeader title="نام پیمان" visibility column={column} />,
      cell: ({ row }) => (
        <div className="flex items-center gap-3">
          <div className="size-8 rounded-lg bg-primary/10 flex items-center justify-center shrink-0">
            <Building2 className="size-4 text-primary" />
          </div>
          <div className="flex flex-col gap-0.5 min-w-0">
            <span className="font-medium text-sm truncate">{row.original.name}</span>
            <span className="text-xs text-muted-foreground">
              {row.original.contractNumber ? `شماره ${row.original.contractNumber}` : '—'}
            </span>
          </div>
        </div>
      ),
      size: 260,
      meta: { headerTitle: 'نام پیمان', skeleton: <div className="flex items-center gap-3"><Skeleton className="size-8 rounded-lg" /><div className="space-y-1"><Skeleton className="h-4 w-36" /><Skeleton className="h-3 w-20" /></div></div> },
      enableSorting: true,
    },
    {
      accessorKey: 'province',
      id: 'province',
      header: ({ column }) => <DataGridColumnHeader title="استان" visibility column={column} />,
      cell: ({ row }) => (
        <span className="text-sm text-muted-foreground">{row.original.province ?? '—'}</span>
      ),
      size: 180,
      meta: { headerTitle: 'استان', skeleton: <Skeleton className="h-4 w-28" /> },
      enableSorting: false,
    },
    {
      accessorKey: '_count',
      id: 'personnel',
      header: ({ column }) => <DataGridColumnHeader title="پرسنل" visibility column={column} />,
      cell: ({ row }) => (
        <Badge variant="secondary" appearance="light" size="sm">
          {row.original._count.personnel} نفر
        </Badge>
      ),
      size: 100,
      meta: { headerTitle: 'پرسنل', skeleton: <Skeleton className="h-6 w-16" /> },
      enableSorting: false,
    },
    {
      accessorKey: 'startDate',
      id: 'startDate',
      header: ({ column }) => <DataGridColumnHeader title="تاریخ شروع" visibility column={column} />,
      cell: ({ row }) => (
        <span className="text-sm text-muted-foreground">
          {new Date(row.original.startDate).toLocaleDateString('fa-IR')}
        </span>
      ),
      size: 130,
      meta: { headerTitle: 'تاریخ شروع', skeleton: <Skeleton className="h-4 w-24" /> },
      enableSorting: true,
    },
    {
      accessorKey: 'isActive',
      id: 'isActive',
      header: ({ column }) => <DataGridColumnHeader title="وضعیت" visibility column={column} />,
      cell: ({ row }) => (
        <Badge variant={row.original.isActive ? 'success' : 'secondary'} appearance="light" size="sm">
          {row.original.isActive ? 'فعال' : 'غیرفعال'}
        </Badge>
      ),
      size: 90,
      meta: { headerTitle: 'وضعیت', skeleton: <Skeleton className="h-6 w-16" /> },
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
            <DropdownMenuItem asChild>
              <Link href={`/dashboard/contracts/${row.original.id}`}>مشاهده جزئیات</Link>
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => openEditSheet(row.original.id)}>
              ویرایش پیمان
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => toggleActive(row.original.id, row.original.isActive)}>
              {row.original.isActive ? 'غیرفعال کردن' : 'فعال کردن'}
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      ),
      size: 60,
      meta: { skeleton: <Skeleton className="h-8 w-8" /> },
      enableSorting: false,
      enableHiding: false,
    },
  ], [])

  const table = useReactTable({
    columns,
    data: data?.data || [],
    pageCount: Math.ceil((data?.total || data?.data?.length || 0) / pagination.pageSize),
    getRowId: (row: IContract) => row.id,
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
      <ContractFormSheet
        mode={sheetMode}
        open={sheetOpen}
        onOpenChange={setSheetOpen}
        contractId={editContractId}
      />
      <Container>
        <Toolbar>
          <ToolbarHeading>
            <ToolbarTitle>پیمان‌ها</ToolbarTitle>
            <p className="text-sm text-muted-foreground">
              پیمان‌های فعال و پرسنل و لیست‌های حقوق هر پیمان
            </p>
          </ToolbarHeading>
          <ToolbarActions>
            <Link href="/dashboard/contracts/new"><Button variant="primary" size="sm">
              <Plus className="size-4" />
              پیمان جدید
            </Button></Link>
          </ToolbarActions>
        </Toolbar>
      </Container>
      <Container>
        <DataGrid table={table} recordCount={data?.data?.length || 0} isLoading={isLoading}
          tableLayout={{ columnsResizable: true, columnsPinnable: true, columnsMovable: true, columnsVisibility: true }}
          tableClassNames={{ edgeCell: 'px-5' }}>
          <Card>
            <CardHeader>
              <CardHeading>
                {/* عنوان صفحه به Toolbar رفت؛ چیزی که به داده وابسته است این‌جا می‌ماند */}
                <span className="text-sm text-muted-foreground">
                  {isLoading
                    ? 'در حال بارگذاری...'
                    : `${(data?.data?.length ?? 0).toLocaleString('fa-IR')} پیمان`}
                </span>
              </CardHeading>
              <CardToolbar>
                <div className="relative">
                  <Search className="size-4 text-muted-foreground absolute start-3 top-1/2 -translate-y-1/2" />
                  <Input
                    placeholder="جستجوی پیمان..."
                    value={inputValue}
                    onChange={(e) => setInputValue(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && setSearchQuery(inputValue)}
                    className="ps-9 w-52"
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
