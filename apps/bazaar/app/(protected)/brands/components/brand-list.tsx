// Source: apps/bazaar/app/categories/components/category-list.tsx (همان الگو، بدون درخت)
'use client'

import { useMemo, useState } from 'react'
import {
  ColumnDef,
  getCoreRowModel,
  useReactTable,
} from '@tanstack/react-table'
import { toJalali } from '@atlas/persian-date'
import { Badge } from '@atlas/ui'
import { Button } from '@atlas/ui'
import { Card, CardHeader, CardTable } from '@atlas/ui'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@atlas/ui'
import { DataGrid } from '@atlas/ui'
import { DataGridColumnHeader } from '@atlas/ui'
import { DataGridTable } from '@atlas/ui'
import { EmptyState } from '@atlas/ui'
import { KeenIcon } from '@atlas/ui'
import { ListToolbar } from '@atlas/ui'
import { ScrollArea, ScrollBar } from '@atlas/ui'
import { Skeleton } from '@atlas/ui'
import { useDeleteBrand, useBrandList } from '../hooks/use-brands'
import type { BrandRow } from '../types'
import { BrandFormSheet } from './brand-form-sheet'

export function BrandList() {
  const [search, setSearch] = useState('')
  const [editingBrand, setEditingBrand] = useState<BrandRow | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<BrandRow | null>(null)

  const { data, isLoading } = useBrandList()
  const deleteBrand = useDeleteBrand()

  const allItems = useMemo(() => data?.data?.items ?? [], [data])

  // جستجوی سمت کلاینت — واکشی این لیست صفحه‌بندی ندارد (تعداد برندهای هر سازمان کم است)
  const items = useMemo(() => {
    if (!search.trim()) return allItems
    const q = search.trim().toLowerCase()
    return allItems.filter(
      (b) => b.name.toLowerCase().includes(q) || (b.code ?? '').toLowerCase().includes(q),
    )
  }, [allItems, search])

  const columns = useMemo<ColumnDef<BrandRow>[]>(
    () => [
      {
        accessorKey: 'name',
        id: 'name',
        header: ({ column }) => <DataGridColumnHeader title="نام برند" visibility column={column} />,
        cell: ({ row }) => (
          <div className="flex items-center gap-2">
            <span className="font-medium text-sm text-foreground">{row.original.name}</span>
            {!row.original.isActive && (
              <Badge variant="outline" className="text-xs text-muted-foreground">غیرفعال</Badge>
            )}
          </div>
        ),
        size: 240,
        meta: { headerTitle: 'نام برند', skeleton: <Skeleton className="h-5 w-40" /> },
        enableSorting: false,
      },
      {
        id: 'code',
        header: ({ column }) => <DataGridColumnHeader title="کد" visibility column={column} />,
        cell: ({ row }) => (
          <span className="text-sm font-mono text-muted-foreground">{row.original.code ?? '—'}</span>
        ),
        size: 110,
        meta: { headerTitle: 'کد', skeleton: <Skeleton className="h-4 w-16" /> },
        enableSorting: false,
      },
      {
        id: 'createdAt',
        header: ({ column }) => <DataGridColumnHeader title="تاریخ ثبت" visibility column={column} />,
        cell: ({ row }) => (
          <span className="text-sm text-muted-foreground">{toJalali(row.original.createdAt)}</span>
        ),
        size: 140,
        meta: { headerTitle: 'تاریخ ثبت', skeleton: <Skeleton className="h-4 w-20" /> },
        enableSorting: false,
      },
      {
        id: 'actions',
        header: '',
        cell: ({ row }) => (
          <div className="flex items-center gap-1.5">
            <Button
              variant="outline"
              mode="icon"
              size="icon"
              aria-label="ویرایش"
              onClick={() => setEditingBrand(row.original)}
            >
              <KeenIcon icon="pencil" className="size-3.5" />
            </Button>
            <Button
              variant="outline"
              mode="icon"
              size="icon"
              aria-label="حذف"
              onClick={() => setDeleteTarget(row.original)}
            >
              <KeenIcon icon="trash" className="size-3.5" />
            </Button>
          </div>
        ),
        size: 90,
        meta: { skeleton: <Skeleton className="size-7 rounded" /> },
        enableSorting: false,
        enableHiding: false,
      },
    ],
    [],
  )

  const table = useReactTable({
    columns,
    data: items,
    getRowId: (row: BrandRow) => row.id,
    getCoreRowModel: getCoreRowModel(),
  })

  const rows = table.getRowModel().rows

  return (
    <>
      <AlertDialog
        open={!!deleteTarget}
        onOpenChange={(open) => { if (!open) setDeleteTarget(null) }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>حذف برند</AlertDialogTitle>
            <AlertDialogDescription>
              آیا از حذف «{deleteTarget?.name}» مطمئن هستید؟
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>انصراف</AlertDialogCancel>
            <AlertDialogAction
              onClick={async () => {
                if (deleteTarget) {
                  await deleteBrand.mutateAsync(deleteTarget.id)
                  setDeleteTarget(null)
                }
              }}
            >
              حذف
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <BrandFormSheet
        mode="edit"
        open={!!editingBrand}
        onOpenChange={(open) => { if (!open) setEditingBrand(null) }}
        brand={editingBrand}
      />

      <DataGrid
        table={table}
        recordCount={items.length}
        isLoading={isLoading}
        tableLayout={{ cellBorder: true }}
      >
        {/* Source: vendor/metronic/metronic-tailwind-react-concepts/app/store-inventory/tables/category-list.tsx (همان الگو برای برندها)
            ساختار Metronic یک کارت واحد است: CardHeader (نوار ابزار) + CardTable + CardFooter.
            پیش از این نوار جست‌وجو و جدول دو بلوک جدا بودند و کارت فقط دور جدول بود. */}
        <Card>
          <CardHeader className="py-3.5 flex-nowrap">
            <ListToolbar
              search={search}
              onSearch={setSearch}
              searchPlaceholder="جستجو در نام برند"
              searchClassName="ps-9 w-full sm:w-80"
            />
          </CardHeader>

          {!isLoading && items.length === 0 ? (
            <div className="p-4">
              <EmptyState
                title="هیچ برندی یافت نشد"
                description="اولین برند را ثبت کنید"
                illustration="1"
              />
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

              {/* موبایل — گرید کارت (افزودهٔ بازار؛ Metronic فقط جدول اسکرول‌شونده دارد) */}
              <div className="lg:hidden grid grid-cols-1 sm:grid-cols-2 gap-4 p-4">
                {rows.map((row) => {
                  const brand = row.original
                  return (
                    <Card key={brand.id} className="p-4">
                      <div className="flex items-start justify-between gap-2">
                        <span className="font-medium text-sm text-foreground">{brand.name}</span>
                        <div className="flex items-center gap-1.5">
                          <Button
                            variant="outline"
                            mode="icon"
                            size="icon"
                            aria-label="ویرایش"
                            onClick={() => setEditingBrand(brand)}
                          >
                            <KeenIcon icon="pencil" className="size-3.5" />
                          </Button>
                          <Button
                            variant="outline"
                            mode="icon"
                            size="icon"
                            aria-label="حذف"
                            onClick={() => setDeleteTarget(brand)}
                          >
                            <KeenIcon icon="trash" className="size-3.5" />
                          </Button>
                        </div>
                      </div>
                      <div className="mt-3 pt-3 border-t border-border">
                        <span className="text-xs text-muted-foreground">{toJalali(brand.createdAt)}</span>
                      </div>
                    </Card>
                  )
                })}
              </div>
            </>
          )}
        </Card>
      </DataGrid>
    </>
  )
}
