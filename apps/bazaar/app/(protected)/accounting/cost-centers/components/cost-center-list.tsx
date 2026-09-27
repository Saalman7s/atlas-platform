// Source: apps/bazaar/app/(protected)/accounting/books/components/book-set-list.tsx
// (همان الگوی DataGrid + Card + درخت با تورفتگی بصری از depth کارت ۱۴).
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
import { Card, CardHeader, CardTable } from '@atlas/ui'
import { DataGrid } from '@atlas/ui'
import { DataGridColumnHeader } from '@atlas/ui'
import { DataGridTable } from '@atlas/ui'
import { EmptyState } from '@atlas/ui'
import { KeenIcon } from '@atlas/ui'
import { ListToolbar } from '@atlas/ui'
import { ScrollArea, ScrollBar } from '@atlas/ui'
import { Skeleton } from '@atlas/ui'
import { useCostCenterList, useDeleteCostCenter, useToggleCostCenterActive } from '../hooks/use-cost-centers'
import type { CostCenterRow } from '../types'
import { CostCenterFormSheet } from './cost-center-form-sheet'

export function CostCenterList({ onCreateClick }: { onCreateClick: () => void }) {
  const [search, setSearch] = useState('')
  const [editingItem, setEditingItem] = useState<CostCenterRow | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<CostCenterRow | null>(null)

  const { data, isLoading } = useCostCenterList()
  const deleteMutation = useDeleteCostCenter()
  const toggleActive = useToggleCostCenterActive()

  const allItems = useMemo(() => data?.data?.items ?? [], [data])

  // جستجوی سمت کلاینت — مراکز هزینه هر سازمان معمولاً کم است
  const items = useMemo(() => {
    if (!search.trim()) return allItems
    const q = search.trim().toLowerCase()
    return allItems.filter(
      (c) => c.name.toLowerCase().includes(q) || c.code.toLowerCase().includes(q),
    )
  }, [allItems, search])

  const columns = useMemo<ColumnDef<CostCenterRow>[]>(
    () => [
      {
        id: 'name',
        header: ({ column }) => <DataGridColumnHeader title="نام مرکز هزینه" visibility column={column} />,
        cell: ({ row }) => {
          const item = row.original
          return (
            <div
              className="flex flex-col gap-1"
              style={{ paddingInlineStart: `${item.depth * 1.25}rem` }}
            >
              <div className="flex items-center gap-2">
                {item.depth > 0 && (
                  <span className="text-muted-foreground text-xs">└</span>
                )}
                <span className="font-medium text-sm text-foreground">{item.name}</span>
                {!item.isActive && (
                  <Badge variant="destructive" appearance="light" size="sm">غیرفعال</Badge>
                )}
              </div>
            </div>
          )
        },
        size: 320,
        meta: { headerTitle: 'نام', skeleton: <Skeleton className="h-5 w-40" /> },
        enableSorting: false,
      },
      {
        accessorKey: 'code',
        id: 'code',
        header: ({ column }) => <DataGridColumnHeader title="کد" visibility column={column} />,
        cell: ({ row }) => (
          <span className="text-sm text-muted-foreground font-mono">{row.original.code}</span>
        ),
        size: 120,
        meta: { headerTitle: 'کد', skeleton: <Skeleton className="h-4 w-16" /> },
        enableSorting: false,
      },
      {
        id: 'description',
        header: ({ column }) => <DataGridColumnHeader title="توضیحات" visibility column={column} />,
        cell: ({ row }) => (
          <span className="text-sm text-muted-foreground line-clamp-1">
            {row.original.description ?? '—'}
          </span>
        ),
        size: 220,
        meta: { headerTitle: 'توضیحات', skeleton: <Skeleton className="h-4 w-32" /> },
        enableSorting: false,
      },
      {
        id: 'createdAt',
        header: ({ column }) => <DataGridColumnHeader title="تاریخ ثبت" visibility column={column} />,
        cell: ({ row }) => (
          <span className="text-sm text-muted-foreground">{toJalali(row.original.createdAt)}</span>
        ),
        size: 130,
        meta: { headerTitle: 'تاریخ ثبت', skeleton: <Skeleton className="h-4 w-20" /> },
        enableSorting: false,
      },
      {
        id: 'actions',
        header: '',
        cell: ({ row }) => {
          const item = row.original
          return (
            <div className="flex items-center gap-1.5">
              <Button
                variant="outline"
                mode="icon"
                size="icon"
                aria-label="ویرایش"
                onClick={() => setEditingItem(item)}
              >
                <KeenIcon icon="pencil" className="size-3.5" />
              </Button>
              {item.isActive ? (
                <Button
                  variant="outline"
                  mode="icon"
                  size="icon"
                  aria-label="غیرفعال‌کردن"
                  disabled={toggleActive.isPending}
                  onClick={() => toggleActive.mutate({ id: item.id, isActive: false })}
                >
                  <KeenIcon icon="cross" className="size-3.5" />
                </Button>
              ) : (
                <Button
                  variant="outline"
                  mode="icon"
                  size="icon"
                  aria-label="فعال‌کردن"
                  disabled={toggleActive.isPending}
                  onClick={() => toggleActive.mutate({ id: item.id, isActive: true })}
                >
                  <KeenIcon icon="check" className="size-3.5" />
                </Button>
              )}
              <Button
                variant="outline"
                mode="icon"
                size="icon"
                aria-label="حذف"
                onClick={() => setDeleteTarget(item)}
              >
                <KeenIcon icon="trash" className="size-3.5" />
              </Button>
            </div>
          )
        },
        size: 140,
        meta: { skeleton: <Skeleton className="size-7 rounded" /> },
        enableSorting: false,
        enableHiding: false,
      },
    ],
    [toggleActive],
  )

  const table = useReactTable({
    columns,
    data: items,
    getRowId: (row: CostCenterRow) => row.id,
    getCoreRowModel: getCoreRowModel(),
  })

  return (
    <>
      <AlertDialog
        open={!!deleteTarget}
        onOpenChange={(open) => { if (!open) setDeleteTarget(null) }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>حذف مرکز هزینه</AlertDialogTitle>
            <AlertDialogDescription>
              آیا از حذف «{deleteTarget?.name}» مطمئن هستید؟ این عمل برگشت‌پذیر نیست.
              اگر مرکز هزینه در ردیف سند یا زیرمجموعه‌ای استفاده شده باشد، حذف ممنوع است.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>انصراف</AlertDialogCancel>
            <AlertDialogAction
              onClick={async () => {
                if (deleteTarget) {
                  await deleteMutation.mutateAsync(deleteTarget.id)
                  setDeleteTarget(null)
                }
              }}
            >
              حذف کن
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <CostCenterFormSheet
        mode="edit"
        open={!!editingItem}
        onOpenChange={(open) => { if (!open) setEditingItem(null) }}
        costCenter={editingItem}
        allItems={allItems}
      />

      {!isLoading && allItems.length === 0 ? (
        <EmptyState
          title="هنوز مرکز هزینه‌ای ثبت نشده"
          description="مراکز هزینه هزینه‌های مشترک (اجاره، حقوق) را روی بخش‌های مختلف سرشکن می‌کنند."
          actionLabel="مرکز هزینهٔ جدید"
          onAction={onCreateClick}
        />
      ) : (
        <DataGrid table={table} recordCount={items.length} isLoading={isLoading} tableLayout={{ cellBorder: true }}>
          <Card>
            <CardHeader className="py-3.5 flex-nowrap">
              <ListToolbar
                search={search}
                onSearch={setSearch}
                searchPlaceholder="جستجو در نام یا کد مرکز هزینه"
                searchClassName="ps-9 w-full sm:w-80"
              />
            </CardHeader>
            <CardTable className="hidden lg:grid">
              <ScrollArea>
                <DataGridTable />
                <ScrollBar orientation="horizontal" />
              </ScrollArea>
            </CardTable>

            {/* موبایل — کارت */}
            <div className="lg:hidden grid grid-cols-1 gap-4 p-4">
              {table.getRowModel().rows.map((row) => {
                const item = row.original
                return (
                  <Card key={item.id} className="p-4">
                    <div
                      className="flex items-start justify-between gap-2"
                      style={{ paddingInlineStart: `${item.depth}rem` }}
                    >
                      <div className="flex flex-col gap-1 min-w-0">
                        <div className="flex items-center gap-2">
                          {item.depth > 0 && <span className="text-muted-foreground text-xs">└</span>}
                          <span className="font-medium text-sm text-foreground truncate">{item.name}</span>
                        </div>
                        {!item.isActive && (
                          <Badge variant="destructive" appearance="light" size="sm">غیرفعال</Badge>
                        )}
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <Button variant="outline" mode="icon" size="icon" aria-label="ویرایش"
                          onClick={() => setEditingItem(item)}>
                          <KeenIcon icon="pencil" className="size-3.5" />
                        </Button>
                        <Button variant="outline" mode="icon" size="icon" aria-label="حذف"
                          onClick={() => setDeleteTarget(item)}>
                          <KeenIcon icon="trash" className="size-3.5" />
                        </Button>
                      </div>
                    </div>
                    <div className="mt-3 pt-3 border-t border-border flex items-center justify-between">
                      <span className="text-xs text-muted-foreground font-mono">{item.code}</span>
                      <span className="text-xs text-muted-foreground">{toJalali(item.createdAt)}</span>
                    </div>
                  </Card>
                )
              })}
            </div>
          </Card>
        </DataGrid>
      )}
    </>
  )
}
