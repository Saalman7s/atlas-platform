// Source: apps/bazaar/app/products/components/product-list.tsx (جدول دسکتاپ + کارت موبایل از یک منبع)
//       + vendor/metronic/.../store-inventory/tables/category-list.tsx (مفهوم لیست دسته‌بندی)
'use client'

import { useEffect, useMemo, useState } from 'react'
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
import {
  useDeleteCategory,
  useCategoryList,
  useTransferItems,
  fetchSubtreeCounts,
} from '../hooks/use-categories'
import type { SubtreeCounts } from '../types'
import { buildCategoryTree } from '../lib/tree'
import type { CategoryTreeRow } from '../types'
import { CategoryFormSheet } from './category-form-sheet'
import { CategoryTransferDialog } from './category-transfer-dialog'

function CategoryNameCell({ row }: { row: CategoryTreeRow }) {
  return (
    <div
      className="flex items-center gap-1.5"
      style={{ paddingInlineStart: `${row.depth * 1.25}rem` }}
    >
      {row.depth > 0 && (
        <KeenIcon icon="arrow-left" className="size-3 text-muted-foreground rotate-180" />
      )}
      <span
        className={`font-medium text-sm ${row.isActive ? 'text-foreground' : 'text-muted-foreground line-through'}`}
      >
        {row.name}
      </span>
      {/* Q17=ج: گروه غیرفعال در لیست می‌ماند — badge نمایش می‌دهد */}
      {!row.isActive && (
        <Badge variant="secondary" className="text-xs py-0 px-1.5">
          غیرفعال
        </Badge>
      )}
    </div>
  )
}

export function CategoryList() {
  const [search, setSearch] = useState('')
  const [editingCategory, setEditingCategory] = useState<CategoryTreeRow | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<CategoryTreeRow | null>(null)
  const [transferSource, setTransferSource] = useState<CategoryTreeRow | null>(null)
  // شمارش واقعی زیردرخت — واکشی از GET /api/categories/[id]/subtree وقتی دیالوگ باز می‌شود
  const [transferCounts, setTransferCounts] = useState<SubtreeCounts | null>(null)
  const [isLoadingTransferCounts, setIsLoadingTransferCounts] = useState(false)

  // Q40=ج: وقتی دیالوگ انتقال باز می‌شود، شمارش واقعی کالاها و زیرگروه‌ها را واکشی کن.
  // productCount={0} ثابت مشکل اصلی کارت بود — بدون این، submit همیشه فعال بود.
  useEffect(() => {
    if (!transferSource) {
      setTransferCounts(null)
      setIsLoadingTransferCounts(false)
      return
    }
    setIsLoadingTransferCounts(true)
    setTransferCounts(null)
    fetchSubtreeCounts(transferSource.id)
      .then(setTransferCounts)
      .catch(() => {
        // در صورت خطا: با شمارش صفر نمایش می‌دهیم تا کاربر بتواند ادامه دهد
        setTransferCounts({ categoryCount: 0, productCount: 0 })
      })
      .finally(() => setIsLoadingTransferCounts(false))
  }, [transferSource])

  const { data, isLoading } = useCategoryList()
  const deleteCategory = useDeleteCategory()
  const transferItems = useTransferItems()

  const allItems = useMemo(() => data?.data?.items ?? [], [data])

  // جستجوی سمت کلاینت روی لیست کامل — واکشی این دسته صفحه‌بندی ندارد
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
        header: ({ column }) => (
          <DataGridColumnHeader title="نام دسته‌بندی" visibility column={column} />
        ),
        cell: ({ row }) => <CategoryNameCell row={row.original} />,
        size: 320,
        meta: { headerTitle: 'نام دسته‌بندی', skeleton: <Skeleton className="h-5 w-40" /> },
        enableSorting: false,
      },
      {
        accessorKey: 'skuPrefix',
        id: 'skuPrefix',
        header: ({ column }) => (
          <DataGridColumnHeader title="پیشوند SKU" visibility column={column} />
        ),
        cell: ({ row }) =>
          row.original.skuPrefix ? (
            <span className="font-mono text-sm text-muted-foreground" dir="ltr">
              {row.original.skuPrefix}-00001
            </span>
          ) : (
            <span className="text-xs text-muted-foreground">از بالادست</span>
          ),
        size: 140,
        meta: { headerTitle: 'پیشوند SKU', skeleton: <Skeleton className="h-4 w-16" /> },
        enableSorting: false,
      },
      {
        accessorKey: 'numericCode',
        id: 'numericCode',
        header: ({ column }) => (
          <DataGridColumnHeader title="کد بارکد" visibility column={column} />
        ),
        cell: ({ row }) =>
          row.original.numericCode != null ? (
            <span className="font-mono text-sm text-muted-foreground" dir="ltr">
              {String(row.original.numericCode).padStart(2, '0')}
            </span>
          ) : (
            <span className="text-xs text-muted-foreground">از بالادست</span>
          ),
        size: 100,
        meta: { headerTitle: 'کد بارکد', skeleton: <Skeleton className="h-4 w-10" /> },
        enableSorting: false,
      },
      {
        accessorKey: 'discountPercent',
        id: 'discountPercent',
        header: ({ column }) => (
          <DataGridColumnHeader title="تخفیف فروشگاهی" visibility column={column} />
        ),
        cell: ({ row }) =>
          row.original.discountPercent != null ? (
            <span className="font-mono text-sm text-muted-foreground" dir="ltr">
              {row.original.discountPercent > 0 ? `${row.original.discountPercent}٪` : '—'}
            </span>
          ) : (
            <span className="text-xs text-muted-foreground">از بالادست</span>
          ),
        size: 110,
        meta: {
          headerTitle: 'تخفیف فروشگاهی',
          skeleton: <Skeleton className="h-4 w-10" />,
        },
        enableSorting: false,
      },
      {
        id: 'createdAt',
        header: ({ column }) => (
          <DataGridColumnHeader title="تاریخ ثبت" visibility column={column} />
        ),
        cell: ({ row }) => (
          <span className="text-sm text-muted-foreground">
            {toJalali(row.original.createdAt)}
          </span>
        ),
        size: 140,
        meta: { headerTitle: 'تاریخ ثبت', skeleton: <Skeleton className="h-4 w-20" /> },
        enableSorting: false,
      },
      {
        id: 'actions',
        header: '',
        cell: ({ row }) => {
          const cat = row.original
          return (
            <div className="flex items-center gap-1">
              <Button
                variant="outline"
                mode="icon"
                size="icon"
                aria-label="ویرایش"
                onClick={() => setEditingCategory(cat)}
                disabled={!cat.isActive}
                title={!cat.isActive ? 'گروه غیرفعال قابل ویرایش نیست' : undefined}
              >
                <KeenIcon icon="pencil" className="size-3.5" />
              </Button>
              {/* Q40=ج: انتقال کالاها و غیرفعال‌سازی (فقط برای گروه‌های فعال) */}
              {cat.isActive && (
                <Button
                  variant="outline"
                  mode="icon"
                  size="icon"
                  aria-label="انتقال کالاها و غیرفعال‌سازی"
                  title="انتقال کالاها و غیرفعال‌سازی"
                  onClick={() => setTransferSource(cat)}
                >
                  <KeenIcon icon="exit-right" className="size-3.5" />
                </Button>
              )}
              {/* حذف فقط برای گروه‌های فاقد کالا/زیرگروه/سابقه — Q17=الف+ج */}
              {cat.isActive && (
                <Button
                  variant="outline"
                  mode="icon"
                  size="icon"
                  aria-label="حذف"
                  onClick={() => setDeleteTarget(cat)}
                >
                  <KeenIcon icon="trash" className="size-3.5" />
                </Button>
              )}
            </div>
          )
        },
        size: 110,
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
      {/* دیالوگ حذف */}
      <AlertDialog
        open={!!deleteTarget}
        onOpenChange={(open) => {
          if (!open) setDeleteTarget(null)
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>حذف دسته‌بندی</AlertDialogTitle>
            <AlertDialogDescription>
              آیا از حذف «{deleteTarget?.name}» مطمئن هستید؟ این عملیات در صورت وجود
              کالا، زیرگروه، یا سابقهٔ فروش/خرید امکان‌پذیر نیست.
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

      {/* Q40=ج: دیالوگ انتقال کالاها و غیرفعال‌سازی */}
      {transferSource && (
        <CategoryTransferDialog
          open={!!transferSource}
          onOpenChange={(open) => {
            if (!open) setTransferSource(null)
          }}
          source={transferSource}
          counts={transferCounts}
          isLoadingCounts={isLoadingTransferCounts}
          allCategories={allItems}
          isPending={transferItems.isPending}
          onConfirm={async (targetCategoryId) => {
            await transferItems.mutateAsync({
              sourceId: transferSource.id,
              targetCategoryId,
            })
            setTransferSource(null)
          }}
        />
      )}

      <CategoryFormSheet
        mode="edit"
        open={!!editingCategory}
        onOpenChange={(open) => {
          if (!open) setEditingCategory(null)
        }}
        category={editingCategory}
        allCategories={allItems}
      />

      <DataGrid
        table={table}
        recordCount={treeItems.length}
        isLoading={isLoading}
        tableLayout={{ cellBorder: true }}
      >
        {/* Source: vendor/metronic/metronic-tailwind-react-concepts/app/store-inventory/tables/category-list.tsx */}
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

              {/* موبایل — گرید کارت */}
              <div className="lg:hidden grid grid-cols-1 sm:grid-cols-2 gap-4 p-4">
                {rows.map((row) => {
                  const category = row.original
                  return (
                    <Card
                      key={category.id}
                      className={`p-4 ${!category.isActive ? 'opacity-60' : ''}`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <CategoryNameCell row={category} />
                        <div className="flex items-center gap-1">
                          <Button
                            variant="outline"
                            mode="icon"
                            size="icon"
                            aria-label="ویرایش"
                            onClick={() => setEditingCategory(category)}
                            disabled={!category.isActive}
                          >
                            <KeenIcon icon="pencil" className="size-3.5" />
                          </Button>
                          {category.isActive && (
                            <Button
                              variant="outline"
                              mode="icon"
                              size="icon"
                              aria-label="انتقال کالاها و غیرفعال‌سازی"
                              onClick={() => setTransferSource(category)}
                            >
                              <KeenIcon icon="exit-right" className="size-3.5" />
                            </Button>
                          )}
                          {category.isActive && (
                            <Button
                              variant="outline"
                              mode="icon"
                              size="icon"
                              aria-label="حذف"
                              onClick={() => setDeleteTarget(category)}
                            >
                              <KeenIcon icon="trash" className="size-3.5" />
                            </Button>
                          )}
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
