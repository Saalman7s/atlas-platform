// Source: apps/bazaar/app/(protected)/brands/components/brand-list.tsx (همان الگو)
// Q23=الف · Q38=الف — گروه‌بندی بر اساس بُعد + نشان «سیستمی» + قفل فیلدها
'use client'

import { useMemo, useState } from 'react'
import {
  ColumnDef,
  getCoreRowModel,
  useReactTable,
} from '@tanstack/react-table'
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
import { Badge } from '@atlas/ui'
import { DataGrid } from '@atlas/ui'
import { DataGridColumnHeader } from '@atlas/ui'
import { DataGridTable } from '@atlas/ui'
import { EmptyState } from '@atlas/ui'
import { KeenIcon } from '@atlas/ui'
import { ListToolbar } from '@atlas/ui'
import { ScrollArea, ScrollBar } from '@atlas/ui'
import { Skeleton } from '@atlas/ui'
import { useDeleteUnit, useUnitList } from '../hooks/use-units'
import type { UnitRow } from '../types'
import { UnitFormSheet } from './unit-form-sheet'
import { DIMENSION_LABELS } from '../lib/validation'

export function UnitList() {
  const [search, setSearch] = useState('')
  const [editingUnit, setEditingUnit] = useState<UnitRow | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<UnitRow | null>(null)

  const { data, isLoading } = useUnitList()
  const deleteUnit = useDeleteUnit()

  const allItems = useMemo(() => data?.data?.items ?? [], [data])

  // جستجوی سمت کلاینت
  const items = useMemo(() => {
    if (!search.trim()) return allItems
    const q = search.trim().toLowerCase()
    return allItems.filter(
      (u) =>
        u.name.toLowerCase().includes(q) ||
        u.code.toLowerCase().includes(q),
    )
  }, [allItems, search])

  const columns = useMemo<ColumnDef<UnitRow>[]>(
    () => [
      {
        accessorKey: 'name',
        id: 'name',
        header: ({ column }) => <DataGridColumnHeader title="نام واحد" visibility column={column} />,
        cell: ({ row }) => (
          <div className="flex items-center gap-2">
            <span className="font-medium text-sm text-foreground">{row.original.name}</span>
            {row.original.isSystem && (
              <Badge variant="secondary" className="text-xs">سیستمی</Badge>
            )}
            {!row.original.isActive && (
              <Badge variant="outline" className="text-xs text-muted-foreground">غیرفعال</Badge>
            )}
          </div>
        ),
        size: 200,
        meta: { headerTitle: 'نام واحد', skeleton: <Skeleton className="h-5 w-32" /> },
        enableSorting: false,
      },
      {
        accessorKey: 'code',
        id: 'code',
        header: ({ column }) => <DataGridColumnHeader title="کد" visibility column={column} />,
        cell: ({ row }) => (
          <span className="text-sm font-mono text-muted-foreground">{row.original.code}</span>
        ),
        size: 100,
        meta: { headerTitle: 'کد', skeleton: <Skeleton className="h-4 w-16" /> },
        enableSorting: false,
      },
      {
        id: 'dimension',
        header: ({ column }) => <DataGridColumnHeader title="بُعد" visibility column={column} />,
        cell: ({ row }) => (
          <span className="text-sm text-muted-foreground">{DIMENSION_LABELS[row.original.dimension]}</span>
        ),
        size: 90,
        meta: { headerTitle: 'بُعد', skeleton: <Skeleton className="h-4 w-14" /> },
        enableSorting: false,
      },
      {
        id: 'factorToBase',
        header: ({ column }) => <DataGridColumnHeader title="ضریب" visibility column={column} />,
        cell: ({ row }) => (
          <span className="text-sm font-mono text-muted-foreground">{row.original.factorToBase.toLocaleString('fa-IR')}</span>
        ),
        size: 90,
        meta: { headerTitle: 'ضریب', skeleton: <Skeleton className="h-4 w-10" /> },
        enableSorting: false,
      },
      {
        id: 'productCount',
        header: ({ column }) => <DataGridColumnHeader title="کالاها" visibility column={column} />,
        cell: ({ row }) => (
          <span className="text-sm text-muted-foreground">{row.original.productCount.toLocaleString('fa-IR')}</span>
        ),
        size: 80,
        meta: { headerTitle: 'کالاها', skeleton: <Skeleton className="h-4 w-10" /> },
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
              onClick={() => setEditingUnit(row.original)}
            >
              <KeenIcon icon="pencil" className="size-3.5" />
            </Button>
            <Button
              variant="outline"
              mode="icon"
              size="icon"
              aria-label="حذف"
              disabled={row.original.isSystem}
              onClick={() => !row.original.isSystem && setDeleteTarget(row.original)}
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
    getRowId: (row: UnitRow) => row.id,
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
            <AlertDialogTitle>حذف واحد</AlertDialogTitle>
            <AlertDialogDescription>
              آیا از حذف «{deleteTarget?.name}» مطمئن هستید؟
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>انصراف</AlertDialogCancel>
            <AlertDialogAction
              onClick={async () => {
                if (deleteTarget) {
                  await deleteUnit.mutateAsync(deleteTarget.id)
                  setDeleteTarget(null)
                }
              }}
            >
              حذف
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <UnitFormSheet
        mode="edit"
        open={!!editingUnit}
        onOpenChange={(open) => { if (!open) setEditingUnit(null) }}
        unit={editingUnit}
      />

      <DataGrid
        table={table}
        recordCount={items.length}
        isLoading={isLoading}
        tableLayout={{ cellBorder: true }}
      >
        <Card>
          <CardHeader className="py-3.5 flex-nowrap">
            <ListToolbar
              search={search}
              onSearch={setSearch}
              searchPlaceholder="جستجو در نام یا کد واحد"
              searchClassName="ps-9 w-full sm:w-80"
            />
          </CardHeader>

          {!isLoading && items.length === 0 ? (
            <div className="p-4">
              <EmptyState
                title="هیچ واحدی یافت نشد"
                description="اولین واحد را ثبت کنید"
                illustration="1"
              />
            </div>
          ) : (
            <>
              {/* دسکتاپ */}
              <CardTable className="hidden lg:grid">
                <ScrollArea>
                  <DataGridTable />
                  <ScrollBar orientation="horizontal" />
                </ScrollArea>
              </CardTable>

              {/* موبایل */}
              <div className="lg:hidden grid grid-cols-1 sm:grid-cols-2 gap-4 p-4">
                {rows.map((row) => {
                  const unit = row.original
                  return (
                    <Card key={unit.id} className="p-4">
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-medium text-sm text-foreground">{unit.name}</span>
                          {unit.isSystem && (
                            <Badge variant="secondary" className="text-xs">سیستمی</Badge>
                          )}
                          {!unit.isActive && (
                            <Badge variant="outline" className="text-xs text-muted-foreground">غیرفعال</Badge>
                          )}
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <Button
                            variant="outline"
                            mode="icon"
                            size="icon"
                            aria-label="ویرایش"
                            onClick={() => setEditingUnit(unit)}
                          >
                            <KeenIcon icon="pencil" className="size-3.5" />
                          </Button>
                          {!unit.isSystem && (
                            <Button
                              variant="outline"
                              mode="icon"
                              size="icon"
                              aria-label="حذف"
                              onClick={() => setDeleteTarget(unit)}
                            >
                              <KeenIcon icon="trash" className="size-3.5" />
                            </Button>
                          )}
                        </div>
                      </div>
                      <div className="mt-3 pt-3 border-t border-border flex items-center gap-3 text-xs text-muted-foreground">
                        <span>{DIMENSION_LABELS[unit.dimension]}</span>
                        <span>ضریب: {unit.factorToBase.toLocaleString('fa-IR')}</span>
                        <span>{unit.productCount} کالا</span>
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
