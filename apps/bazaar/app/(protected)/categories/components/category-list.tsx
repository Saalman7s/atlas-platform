// Source: apps/bazaar/app/products/components/product-list.tsx (جدول دسکتاپ + کارت موبایل از یک منبع)
//       + vendor/metronic/.../store-inventory/tables/category-list.tsx (مفهوم لیست دسته‌بندی)
'use client'

import { useMemo, useState } from 'react'
import {
  ColumnDef,
  getCoreRowModel,
  useReactTable,
} from '@tanstack/react-table'
import { toJalali } from '@atlas/persian-date'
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
import { useDeleteCategory, useCategoryList } from '../hooks/use-categories'
import { buildCategoryTree } from '../lib/tree'
import type { CategoryTreeRow } from '../types'
import { CategoryFormSheet } from './category-form-sheet'

function CategoryNameCell({ row }: { row: CategoryTreeRow }) {
  return (
    <div className="flex items-center gap-1.5" style={{ paddingInlineStart: `${row.depth * 1.25}rem` }}>
      {row.depth > 0 && <KeenIcon icon="arrow-left" className="size-3 text-muted-foreground rotate-180" />}
      <span className="font-medium text-sm text-foreground">{row.name}</span>
    </div>
  )
}

export function CategoryList() {
  const [search, setSearch] = useState('')
  const [editingCategory, setEditingCategory] = useState<CategoryTreeRow | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<CategoryTreeRow | null>(null)

  const { data, isLoading } = useCategoryList()
  const deleteCategory = useDeleteCategory()

  const allItems = useMemo(() => data?.data?.items ?? [], [data])

  // جستجوی سمت کلاینت روی لیست کامل — واکشی این دسته صفحه‌بندی ندارد (بالا در _هوکاش توضیح داده شده)
  const treeItems = useMemo(() => {
    const tree = buildCategoryTree(allItems)
    if (!search.trim()) return tree
    const q = search.trim().toLowerCase()
    return tree.filter((c) => c.name.toLowerCase().includes(q))
  }, [allItems, search])

  const columns = useMemo<ColumnDef<CategoryTreeRow>[]>(
    () => [
      {
        accessorKey: 'name',
        id: 'name',
        header: ({ column }) => <DataGridColumnHeader title="نام دسته‌بندی" visibility column={column} />,
        cell: ({ row }) => <CategoryNameCell row={row.original} />,
        size: 320,
        meta: { headerTitle: 'نام دسته‌بندی', skeleton: <Skeleton className="h-5 w-40" /> },
        enableSorting: false,
      },
      {
        accessorKey: 'skuPrefix',
        id: 'skuPrefix',
        header: ({ column }) => <DataGridColumnHeader title="پیشوند SKU" visibility column={column} />,
        cell: ({ row }) => (
          <span className="font-mono text-sm text-muted-foreground" dir="ltr">
            {row.original.skuPrefix}-00001
          </span>
        ),
        size: 140,
        meta: { headerTitle: 'پیشوند SKU', skeleton: <Skeleton className="h-4 w-16" /> },
        enableSorting: false,
      },
      {
        accessorKey: 'numericCode',
        id: 'numericCode',
        header: ({ column }) => <DataGridColumnHeader title="کد بارکد" visibility column={column} />,
        cell: ({ row }) => (
          <span className="font-mono text-sm text-muted-foreground" dir="ltr">
            {String(row.original.numericCode).padStart(2, '0')}
          </span>
        ),
        size: 100,
        meta: { headerTitle: 'کد بارکد', skeleton: <Skeleton className="h-4 w-10" /> },
        enableSorting: false,
      },
      {
        accessorKey: 'discountPercent',
        id: 'discountPercent',
        header: ({ column }) => <DataGridColumnHeader title="تخفیف فروشگاهی" visibility column={column} />,
        cell: ({ row }) => (
          <span className="font-mono text-sm text-muted-foreground" dir="ltr">
            {row.original.discountPercent > 0 ? `${row.original.discountPercent}٪` : '—'}
          </span>
        ),
        size: 110,
        meta: { headerTitle: 'تخفیف فروشگاهی', skeleton: <Skeleton className="h-4 w-10" /> },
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
              onClick={() => setEditingCategory(row.original)}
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
    data: treeItems,
    getRowId: (row: CategoryTreeRow) => row.id,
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
            <AlertDialogTitle>حذف دسته‌بندی</AlertDialogTitle>
            <AlertDialogDescription>
              آیا از حذف «{deleteTarget?.name}» مطمئن هستید؟
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>انصراف</AlertDialogCancel>
            <AlertDialogAction
              onClick={async () => {
                if (deleteTarget) {
                  await deleteCategory.mutateAsync(deleteTarget.id)
                  setDeleteTarget(null)
                }
              }}
            >
              حذف
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <CategoryFormSheet
        mode="edit"
        open={!!editingCategory}
        onOpenChange={(open) => { if (!open) setEditingCategory(null) }}
        category={editingCategory}
        allCategories={allItems}
      />

      <DataGrid
        table={table}
        recordCount={treeItems.length}
        isLoading={isLoading}
        tableLayout={{ cellBorder: true }}
      >
        {/* Source: vendor/metronic/metronic-tailwind-react-concepts/app/store-inventory/tables/category-list.tsx
            ساختار Metronic یک کارت واحد است: CardHeader (نوار ابزار) + CardTable + CardFooter.
            پیش از این نوار جست‌وجو و جدول دو بلوک جدا بودند و کارت فقط دور جدول بود. */}
        <Card>
          <CardHeader className="py-3.5 flex-nowrap">
            <ListToolbar
              search={search}
              onSearch={setSearch}
              searchPlaceholder="جستجو در نام دسته‌بندی"
              searchClassName="ps-9 w-full sm:w-80"
            />
          </CardHeader>

          {!isLoading && treeItems.length === 0 ? (
            <div className="p-4">
              <EmptyState
                title="هیچ دسته‌بندی یافت نشد"
                description="اولین دسته‌بندی را ثبت کنید"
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
                  const category = row.original
                  return (
                    <Card key={category.id} className="p-4">
                      <div className="flex items-start justify-between gap-2">
                        <CategoryNameCell row={category} />
                        <div className="flex items-center gap-1.5">
                          <Button
                            variant="outline"
                            mode="icon"
                            size="icon"
                            aria-label="ویرایش"
                            onClick={() => setEditingCategory(category)}
                          >
                            <KeenIcon icon="pencil" className="size-3.5" />
                          </Button>
                          <Button
                            variant="outline"
                            mode="icon"
                            size="icon"
                            aria-label="حذف"
                            onClick={() => setDeleteTarget(category)}
                          >
                            <KeenIcon icon="trash" className="size-3.5" />
                          </Button>
                        </div>
                      </div>
                      <div className="mt-3 pt-3 border-t border-border">
                        <span className="text-xs text-muted-foreground">
                          {toJalali(category.createdAt)}
                        </span>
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
