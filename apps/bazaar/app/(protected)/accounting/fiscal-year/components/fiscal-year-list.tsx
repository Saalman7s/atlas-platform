// Source: apps/bazaar/app/(protected)/accounting/books/components/book-set-list.tsx
// (فاز ۲۴ کارت ۴، همان الگو — بدون درخت، بدون غیرفعال‌سازی چون FiscalYear در این کارت
// نه ویرایش دارد نه حذف/غیرفعال، فقط تعریف + انتخاب دورهٔ جاری، ت۱۰ در pack).
'use client'

import { useMemo, useState } from 'react'
import { ColumnDef, getCoreRowModel, useReactTable } from '@tanstack/react-table'
import { toJalali } from '@atlas/persian-date'
import { Badge } from '@atlas/ui'
import { Button } from '@atlas/ui'
import { Card, CardHeader, CardTable } from '@atlas/ui'
import { DataGrid } from '@atlas/ui'
import { DataGridColumnHeader } from '@atlas/ui'
import { DataGridTable } from '@atlas/ui'
import { EmptyState } from '@atlas/ui'
import { KeenIcon } from '@atlas/ui'
import { ListToolbar } from '@atlas/ui'
import { ScrollArea, ScrollBar } from '@atlas/ui'
import { Skeleton } from '@atlas/ui'
import { useFiscalYearList, useSetCurrentFiscalYear } from '../hooks/use-fiscal-years'
import type { FiscalYearRow } from '../types'

function FiscalYearBadges({ fiscalYear }: { fiscalYear: FiscalYearRow }) {
  return (
    <div className="flex items-center gap-1.5 flex-wrap">
      <Badge variant={fiscalYear.status === 'OPEN' ? 'success' : 'destructive'} appearance="light" size="sm">
        {fiscalYear.status === 'OPEN' ? 'باز' : 'بسته'}
      </Badge>
      {fiscalYear.isActive && (
        <Badge variant="primary" appearance="light" size="sm">دورهٔ جاری</Badge>
      )}
    </div>
  )
}

export function FiscalYearList({ onCreateClick }: { onCreateClick: () => void }) {
  const [search, setSearch] = useState('')

  const { data, isLoading } = useFiscalYearList()
  const setCurrent = useSetCurrentFiscalYear()

  const allItems = useMemo(() => data?.data?.items ?? [], [data])

  // جستجوی سمت کلاینت — واکشی این لیست صفحه‌بندی ندارد (تعداد دورهٔ هر دفتر کم است)
  const items = useMemo(() => {
    if (!search.trim()) return allItems
    const q = search.trim().toLowerCase()
    return allItems.filter((f) => f.title.toLowerCase().includes(q))
  }, [allItems, search])

  const columns = useMemo<ColumnDef<FiscalYearRow>[]>(
    () => [
      {
        accessorKey: 'title',
        id: 'title',
        header: ({ column }) => <DataGridColumnHeader title="عنوان دوره" visibility column={column} />,
        cell: ({ row }) => (
          <div className="flex flex-col gap-1">
            <span className="font-medium text-sm text-foreground">{row.original.title}</span>
            <FiscalYearBadges fiscalYear={row.original} />
          </div>
        ),
        size: 260,
        meta: { headerTitle: 'عنوان دوره', skeleton: <Skeleton className="h-5 w-32" /> },
        enableSorting: false,
      },
      {
        id: 'range',
        header: ({ column }) => <DataGridColumnHeader title="بازهٔ دوره" visibility column={column} />,
        cell: ({ row }) => (
          <span className="text-sm text-muted-foreground font-mono">
            {toJalali(row.original.startDate)} تا {toJalali(row.original.endDate)}
          </span>
        ),
        size: 260,
        meta: { headerTitle: 'بازهٔ دوره', skeleton: <Skeleton className="h-4 w-40" /> },
        enableSorting: false,
      },
      {
        id: 'actions',
        header: '',
        cell: ({ row }) => {
          const fiscalYear = row.original
          if (fiscalYear.isActive) return null
          return (
            <Button
              variant="outline"
              size="sm"
              disabled={setCurrent.isPending}
              onClick={() => setCurrent.mutate(fiscalYear.id)}
            >
              انتخاب به‌عنوان دورهٔ جاری
            </Button>
          )
        },
        size: 190,
        meta: { skeleton: <Skeleton className="h-8 w-36" /> },
        enableSorting: false,
        enableHiding: false,
      },
    ],
    [setCurrent],
  )

  const table = useReactTable({
    columns,
    data: items,
    getRowId: (row: FiscalYearRow) => row.id,
    getCoreRowModel: getCoreRowModel(),
  })

  const rows = table.getRowModel().rows

  return (
    <>
      {!isLoading && allItems.length === 0 ? (
        <EmptyState
          title="هنوز دورهٔ مالی‌ای برای این دفتر ثبت نشده"
          description="اولین دوره را بسازید — مثلاً «۱۴۰۵» از ۱ فروردین تا پایان اسفند. خودکار دورهٔ جاری این دفتر می‌شود."
          actionLabel="دورهٔ مالی جدید"
          onAction={onCreateClick}
        />
      ) : (
        <DataGrid table={table} recordCount={items.length} isLoading={isLoading} tableLayout={{ cellBorder: true }}>
          <Card>
            <CardHeader className="py-3.5 flex-nowrap">
              <ListToolbar
                search={search}
                onSearch={setSearch}
                searchPlaceholder="جستجو در عنوان دوره"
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
                const fiscalYear = row.original
                return (
                  <Card key={fiscalYear.id} className="p-4">
                    <div className="flex flex-col gap-1">
                      <span className="font-medium text-sm text-foreground truncate">{fiscalYear.title}</span>
                      <FiscalYearBadges fiscalYear={fiscalYear} />
                    </div>
                    <div className="mt-3 pt-3 border-t border-border flex items-center justify-between text-xs text-muted-foreground font-mono">
                      <span>{toJalali(fiscalYear.startDate)}</span>
                      <KeenIcon icon="arrow-left" className="size-3" />
                      <span>{toJalali(fiscalYear.endDate)}</span>
                    </div>
                    {!fiscalYear.isActive && (
                      <Button
                        variant="outline"
                        size="sm"
                        className="w-full mt-3"
                        disabled={setCurrent.isPending}
                        onClick={() => setCurrent.mutate(fiscalYear.id)}
                      >
                        انتخاب به‌عنوان دورهٔ جاری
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
