// Source: apps/bazaar/app/(protected)/brands/components/brand-list.tsx (همان الگو، بدون
// درخت) + بج‌های پیش‌فرض/غیرفعال از
// apps/bazaar/app/(protected)/settings/components/card-reader-terminals.tsx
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
import { useBookSetList, useSetDefaultBookSet, useToggleBookSetActive } from '../hooks/use-book-sets'
import type { BookSetRow } from '../types'
import { BookSetFormSheet } from './book-set-form-sheet'

function BookSetBadges({ bookSet }: { bookSet: BookSetRow }) {
  return (
    <div className="flex items-center gap-1.5 flex-wrap">
      <Badge variant={bookSet.isOfficial ? 'success' : 'secondary'} appearance="light" size="sm">
        {bookSet.isOfficial ? 'رسمی' : 'غیررسمی'}
      </Badge>
      {bookSet.isDefault && (
        <Badge variant="primary" appearance="light" size="sm">پیش‌فرض</Badge>
      )}
      {!bookSet.isActive && (
        <Badge variant="destructive" appearance="light" size="sm">غیرفعال</Badge>
      )}
    </div>
  )
}

export function BookSetList({ onCreateClick }: { onCreateClick: () => void }) {
  const [search, setSearch] = useState('')
  const [editingBookSet, setEditingBookSet] = useState<BookSetRow | null>(null)
  const [deactivateTarget, setDeactivateTarget] = useState<BookSetRow | null>(null)

  const { data, isLoading } = useBookSetList()
  const setDefault = useSetDefaultBookSet()
  const toggleActive = useToggleBookSetActive()

  const allItems = useMemo(() => data?.data?.items ?? [], [data])

  // جستجوی سمت کلاینت — واکشی این لیست صفحه‌بندی ندارد (تعداد دفتر هر سازمان کم است)
  const items = useMemo(() => {
    if (!search.trim()) return allItems
    const q = search.trim().toLowerCase()
    return allItems.filter((b) => b.name.toLowerCase().includes(q) || b.code.toLowerCase().includes(q))
  }, [allItems, search])

  const columns = useMemo<ColumnDef<BookSetRow>[]>(
    () => [
      {
        accessorKey: 'name',
        id: 'name',
        header: ({ column }) => <DataGridColumnHeader title="نام دفتر" visibility column={column} />,
        cell: ({ row }) => (
          <div className="flex flex-col gap-1">
            <span className="font-medium text-sm text-foreground">{row.original.name}</span>
            <BookSetBadges bookSet={row.original} />
          </div>
        ),
        size: 320,
        meta: { headerTitle: 'نام دفتر', skeleton: <Skeleton className="h-5 w-40" /> },
        enableSorting: false,
      },
      {
        accessorKey: 'code',
        id: 'code',
        header: ({ column }) => <DataGridColumnHeader title="کد" visibility column={column} />,
        cell: ({ row }) => <span className="text-sm text-muted-foreground font-mono">{row.original.code}</span>,
        size: 140,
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
        cell: ({ row }) => {
          const bookSet = row.original
          return (
            <div className="flex items-center gap-1.5">
              {!bookSet.isDefault && bookSet.isActive && (
                <Button
                  variant="outline"
                  size="sm"
                  disabled={setDefault.isPending}
                  onClick={() => setDefault.mutate(bookSet.id)}
                >
                  تعیین به‌عنوان پیش‌فرض
                </Button>
              )}
              <Button
                variant="outline"
                mode="icon"
                size="icon"
                aria-label="ویرایش"
                onClick={() => setEditingBookSet(bookSet)}
              >
                <KeenIcon icon="pencil" className="size-3.5" />
              </Button>
              {bookSet.isActive ? (
                <Button
                  variant="outline"
                  mode="icon"
                  size="icon"
                  aria-label="غیرفعال‌کردن"
                  onClick={() => setDeactivateTarget(bookSet)}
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
                  onClick={() => toggleActive.mutate({ id: bookSet.id, isActive: true })}
                >
                  <KeenIcon icon="check" className="size-3.5" />
                </Button>
              )}
            </div>
          )
        },
        size: 190,
        meta: { skeleton: <Skeleton className="size-7 rounded" /> },
        enableSorting: false,
        enableHiding: false,
      },
    ],
    [setDefault, toggleActive],
  )

  const table = useReactTable({
    columns,
    data: items,
    getRowId: (row: BookSetRow) => row.id,
    getCoreRowModel: getCoreRowModel(),
  })

  const rows = table.getRowModel().rows

  return (
    <>
      <AlertDialog
        open={!!deactivateTarget}
        onOpenChange={(open) => { if (!open) setDeactivateTarget(null) }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>غیرفعال‌کردن دفتر</AlertDialogTitle>
            <AlertDialogDescription>
              آیا از غیرفعال‌کردن «{deactivateTarget?.name}» مطمئن هستید؟ دفتر حذف نمی‌شود و گزارش‌های
              تاریخی‌اش قابل‌دیدن می‌ماند؛ فقط از سوییچر و لیست دفاتر قابل‌انتخاب کنار می‌رود.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>انصراف</AlertDialogCancel>
            <AlertDialogAction
              onClick={async () => {
                if (deactivateTarget) {
                  await toggleActive.mutateAsync({ id: deactivateTarget.id, isActive: false })
                  setDeactivateTarget(null)
                }
              }}
            >
              غیرفعال کن
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <BookSetFormSheet
        mode="edit"
        open={!!editingBookSet}
        onOpenChange={(open) => { if (!open) setEditingBookSet(null) }}
        bookSet={editingBookSet}
      />

      {!isLoading && allItems.length === 0 ? (
        <EmptyState
          title="هنوز دفتری ثبت نشده"
          description="اولین دفتر را بسازید — مثلاً یک دفتر غیررسمی برای شروع. خودکار دفتر پیش‌فرض سازمان می‌شود."
          actionLabel="دفتر جدید"
          onAction={onCreateClick}
        />
      ) : (
        <DataGrid table={table} recordCount={items.length} isLoading={isLoading} tableLayout={{ cellBorder: true }}>
          <Card>
            <CardHeader className="py-3.5 flex-nowrap">
              <ListToolbar
                search={search}
                onSearch={setSearch}
                searchPlaceholder="جستجو در نام یا کد دفتر"
                searchClassName="ps-9 w-full sm:w-80"
              />
            </CardHeader>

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
                const bookSet = row.original
                return (
                  <Card key={bookSet.id} className="p-4">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex flex-col gap-1 min-w-0">
                        <span className="font-medium text-sm text-foreground truncate">{bookSet.name}</span>
                        <BookSetBadges bookSet={bookSet} />
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <Button
                          variant="outline"
                          mode="icon"
                          size="icon"
                          aria-label="ویرایش"
                          onClick={() => setEditingBookSet(bookSet)}
                        >
                          <KeenIcon icon="pencil" className="size-3.5" />
                        </Button>
                        {bookSet.isActive ? (
                          <Button
                            variant="outline"
                            mode="icon"
                            size="icon"
                            aria-label="غیرفعال‌کردن"
                            onClick={() => setDeactivateTarget(bookSet)}
                          >
                            <KeenIcon icon="cross" className="size-3.5" />
                          </Button>
                        ) : (
                          <Button
                            variant="outline"
                            mode="icon"
                            size="icon"
                            aria-label="فعال‌کردن"
                            onClick={() => toggleActive.mutate({ id: bookSet.id, isActive: true })}
                          >
                            <KeenIcon icon="check" className="size-3.5" />
                          </Button>
                        )}
                      </div>
                    </div>
                    <div className="mt-3 pt-3 border-t border-border flex items-center justify-between">
                      <span className="text-xs text-muted-foreground font-mono">{bookSet.code}</span>
                      <span className="text-xs text-muted-foreground">{toJalali(bookSet.createdAt)}</span>
                    </div>
                    {!bookSet.isDefault && bookSet.isActive && (
                      <Button
                        variant="outline"
                        size="sm"
                        className="w-full mt-3"
                        onClick={() => setDefault.mutate(bookSet.id)}
                      >
                        تعیین به‌عنوان پیش‌فرض
                      </Button>
                    )}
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
