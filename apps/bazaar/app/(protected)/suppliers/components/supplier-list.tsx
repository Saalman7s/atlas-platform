// Source: apps/bazaar/app/(protected)/purchases/components/purchase-list.tsx (جدول دسکتاپ +
// کارت موبایل + صفحه‌بندی سمت سرور از یک منبع)
'use client'

import { useState } from 'react'
import Link from 'next/link'
import {
  ColumnDef,
  PaginationState,
  getCoreRowModel,
  useReactTable,
} from '@tanstack/react-table'
import {
  Button,
  Card,
  CardFooter,
  CardHeader,
  CardTable,
  CardToolbar,
  DataGrid,
  DataGridColumnHeader,
  DataGridPagination,
  DataGridTable,
  EmptyState,
  KeenIcon,
  ListToolbar,
  ScrollArea,
  ScrollBar,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Skeleton,
  Switch,
} from '@atlas/ui'
import { useMoney } from '@/hooks/use-money'
import { useSupplierList, useToggleSupplierActive } from '../hooks/use-suppliers'
import { SupplierFormSheet } from './supplier-form-sheet'
import type { SupplierRow, SupplierStatusFilter } from '../types'

const STATUS_OPTIONS: Array<{ value: SupplierStatusFilter; label: string }> = [
  { value: 'all', label: 'همه' },
  { value: 'active', label: 'فعال' },
  { value: 'inactive', label: 'غیرفعال' },
]

/** مانده بدهی خرید — Σ PurchaseInvoice.total − Σ PaymentOut.amount (فقط CONFIRMED).
 * محاسبه‌اش این‌جا انجام نمی‌شود (API انجام می‌دهد)، فقط لینک به گزارش تسویه. */
function DebtCell({ supplier }: { supplier: SupplierRow }) {
  const { formatMoney: fmt } = useMoney()
  if (supplier.purchaseInvoiceCount === 0) return <span className="text-muted-foreground">—</span>
  return (
    <Link
      href={`/settlement/suppliers?supplierId=${supplier.id}`}
      className="font-mono text-sm text-primary hover:underline"
      title="مشاهده در تسویه با تأمین‌کننده"
    >
      {fmt(supplier.debtBalance)}
    </Link>
  )
}

export function SupplierList() {
  const [{ pageIndex, pageSize }, setPagination] = useState<PaginationState>({ pageIndex: 0, pageSize: 20 })
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState<SupplierStatusFilter>('all')
  const [editTarget, setEditTarget] = useState<SupplierRow | null>(null)

  const query = useSupplierList({ page: pageIndex + 1, limit: pageSize, search, status })
  const toggleActive = useToggleSupplierActive()

  const items = query.data?.data.items ?? []
  const total = query.data?.data.pagination.total ?? 0
  const pageCount = query.data?.data.pagination.totalPages ?? 1

  const columns: ColumnDef<SupplierRow>[] = [
    {
      accessorKey: 'name',
      size: 200,
      header: ({ column }) => <DataGridColumnHeader column={column} title="نام" />,
      cell: ({ row }) => (
        <div className="flex flex-col gap-0.5 min-w-0">
          <span className="font-medium text-sm text-foreground truncate">{row.original.name}</span>
          {!row.original.isActive && (
            <span className="text-xs text-muted-foreground">غیرفعال</span>
          )}
        </div>
      ),
    },
    {
      id: 'contact',
      size: 160,
      header: ({ column }) => <DataGridColumnHeader column={column} title="تماس" />,
      cell: ({ row }) => (
        <div className="flex flex-col gap-0.5 min-w-0 text-sm">
          <span dir="ltr" className="text-end">{row.original.phone ?? '—'}</span>
          {row.original.contactPerson && (
            <span className="text-xs text-muted-foreground truncate">{row.original.contactPerson}</span>
          )}
        </div>
      ),
    },
    {
      id: 'productCount',
      size: 100,
      header: ({ column }) => <DataGridColumnHeader column={column} title="کالاها" />,
      cell: ({ row }) => <span className="font-mono text-sm">{row.original.productCount.toLocaleString('fa-IR')}</span>,
    },
    {
      id: 'purchaseInvoiceCount',
      size: 100,
      header: ({ column }) => <DataGridColumnHeader column={column} title="فاکتور خرید" />,
      cell: ({ row }) => <span className="font-mono text-sm">{row.original.purchaseInvoiceCount.toLocaleString('fa-IR')}</span>,
    },
    {
      id: 'debtBalance',
      size: 140,
      header: ({ column }) => <DataGridColumnHeader column={column} title="مانده بدهی خرید" />,
      cell: ({ row }) => <DebtCell supplier={row.original} />,
    },
    {
      id: 'isActive',
      size: 90,
      header: ({ column }) => <DataGridColumnHeader column={column} title="فعال" />,
      cell: ({ row }) => (
        <Switch
          checked={row.original.isActive}
          onCheckedChange={(checked) => toggleActive.mutate({ id: row.original.id, isActive: checked })}
        />
      ),
    },
    {
      id: 'actions',
      size: 80,
      header: () => null,
      cell: ({ row }) => (
        <div className="flex items-center justify-end">
          <Button
            type="button"
            variant="outline"
            mode="icon"
            size="sm"
            aria-label="ویرایش"
            title="ویرایش"
            onClick={() => setEditTarget(row.original)}
          >
            <KeenIcon icon="pencil" className="size-3.5" />
          </Button>
        </div>
      ),
    },
  ]

  const table = useReactTable({
    data: items,
    columns,
    pageCount,
    state: { pagination: { pageIndex, pageSize } },
    onPaginationChange: setPagination,
    getCoreRowModel: getCoreRowModel(),
    manualPagination: true,
  })

  const rows = table.getRowModel().rows

  return (
    <>
      <SupplierFormSheet
        mode="edit"
        open={!!editTarget}
        onOpenChange={(open) => { if (!open) setEditTarget(null) }}
        supplier={editTarget}
      />

      <DataGrid table={table} recordCount={total} isLoading={query.isFetching} tableLayout={{ cellBorder: true }}>
        <Card>
          <CardHeader className="py-3.5 flex-nowrap">
            <CardToolbar>
              <div className="flex flex-wrap items-center gap-2">
                <Select
                  value={status}
                  onValueChange={(v) => {
                    setStatus(v as SupplierStatusFilter)
                    setPagination((p) => ({ ...p, pageIndex: 0 }))
                  }}
                >
                  <SelectTrigger className="w-28"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {STATUS_OPTIONS.map((opt) => (
                      <SelectItem key={opt.value} value={opt.value}>{opt.label}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <ListToolbar
                  search={search}
                  onSearch={(value) => {
                    setSearch(value)
                    setPagination((p) => ({ ...p, pageIndex: 0 }))
                  }}
                  searchPlaceholder="جست‌وجو در نام تأمین‌کننده"
                  searchClassName="ps-9 w-full sm:w-72"
                />
              </div>
            </CardToolbar>
          </CardHeader>

          {!query.isLoading && items.length === 0 ? (
            <div className="p-4">
              <EmptyState
                title="تأمین‌کننده‌ای یافت نشد"
                description={search.trim() ? 'با این جست‌وجو چیزی پیدا نشد.' : 'اولین تأمین‌کننده را ثبت کنید'}
                illustration="1"
              />
            </div>
          ) : query.isLoading ? (
            <div className="p-4 space-y-3">
              {Array.from({ length: 5 }).map((_, i) => (
                <Skeleton key={i} className="h-10 w-full" />
              ))}
            </div>
          ) : (
            <>
              {/* دسکتاپ — جدول */}
              <CardTable className="hidden lg:grid">
                <ScrollArea>
                  <DataGridTable />
                  <ScrollBar orientation="horizontal" />
                </ScrollArea>
              </CardTable>

              {/* موبایل — کارت */}
              <div className="lg:hidden grid grid-cols-1 sm:grid-cols-2 gap-4 p-4">
                {rows.map((row) => {
                  const supplier = row.original
                  return (
                    <Card key={supplier.id} className="p-4">
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex flex-col gap-0.5 min-w-0">
                          <span className="font-medium text-sm text-foreground truncate">{supplier.name}</span>
                          {supplier.contactPerson && (
                            <span className="text-xs text-muted-foreground truncate">{supplier.contactPerson}</span>
                          )}
                          {supplier.phone && (
                            <span className="text-xs text-muted-foreground" dir="ltr">{supplier.phone}</span>
                          )}
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <Switch
                            checked={supplier.isActive}
                            onCheckedChange={(checked) => toggleActive.mutate({ id: supplier.id, isActive: checked })}
                          />
                          <Button
                            variant="outline"
                            mode="icon"
                            size="icon"
                            aria-label="ویرایش"
                            onClick={() => setEditTarget(supplier)}
                          >
                            <KeenIcon icon="pencil" className="size-3.5" />
                          </Button>
                        </div>
                      </div>
                      <div className="mt-3 pt-3 border-t border-border flex items-center justify-between text-xs text-muted-foreground">
                        <span>{supplier.productCount} کالا · {supplier.purchaseInvoiceCount} فاکتور</span>
                        <DebtCell supplier={supplier} />
                      </div>
                    </Card>
                  )
                })}
              </div>

              <CardFooter>
                <DataGridPagination />
              </CardFooter>
            </>
          )}
        </Card>
      </DataGrid>
    </>
  )
}
