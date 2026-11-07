// Source: apps/bazaar/app/(protected)/accounting/fiscal-year/components/fiscal-year-list.tsx
// (نزدیک‌ترین نمونهٔ مشابه — دورهٔ تاریخ‌دار با یک وضعیت) + الگوی تولبار-با-Sheet-ساخت از
// apps/bazaar/app/(protected)/stakeholders/components/stakeholders-toolbar.tsx — چون کارت
// ۰۹ فایل تولبار جدا ندارد، آن تفکیک این‌جا، داخل همین فایل، نگه داشته شده.
//
// 🔴 هیچ دکمهٔ بستن این‌جا نیست — بستن دوره پیش‌شرط دارد و روی صفحهٔ جزئیات (کارت ۱۰) است؛
// یک کلیک غیرقابل‌برگشت از ردیف لیست همان راهی است که فصل اشتباه بسته می‌شود.
'use client'

import { useMemo, useState } from 'react'
import Link from 'next/link'
import { ColumnDef, getCoreRowModel, useReactTable } from '@tanstack/react-table'
import { toJalali } from '@atlas/persian-date'
import {
  Badge,
  Button,
  Card,
  CardTable,
  DataGrid,
  DataGridColumnHeader,
  DataGridTable,
  EmptyState,
  KeenIcon,
  ScrollArea,
  ScrollBar,
  Skeleton,
} from '@atlas/ui'
import { usePeriodList } from '../hooks/use-periods'
import { PeriodFormSheet } from './period-form-sheet'
import { formatPeriodLabel, type PeriodRow } from '../types'

function PeriodStatusBadge({ status }: { status: PeriodRow['status'] }) {
  // 🔴 هرگز OPEN/CLOSED خام — همیشه «باز»/«بسته» (کارت ۰۹).
  return (
    <Badge variant={status === 'OPEN' ? 'success' : 'destructive'} appearance="light" size="sm">
      {status === 'OPEN' ? 'باز' : 'بسته'}
    </Badge>
  )
}

export function PeriodList() {
  const [isCreateOpen, setIsCreateOpen] = useState(false)
  const { data, isLoading } = usePeriodList()

  const items = useMemo(() => data?.data?.items ?? [], [data])

  const columns = useMemo<ColumnDef<PeriodRow>[]>(
    () => [
      {
        id: 'period',
        header: ({ column }) => <DataGridColumnHeader title="دوره" visibility column={column} />,
        cell: ({ row }) => (
          <div className="flex flex-col gap-1">
            <span className="font-medium text-sm text-foreground">
              {formatPeriodLabel(row.original.jalaliYear, row.original.quarter)}
            </span>
            <PeriodStatusBadge status={row.original.status} />
          </div>
        ),
        size: 280,
        meta: { headerTitle: 'دوره', skeleton: <Skeleton className="h-5 w-40" /> },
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
        size: 240,
        meta: { headerTitle: 'بازهٔ دوره', skeleton: <Skeleton className="h-4 w-40" /> },
        enableSorting: false,
      },
      {
        id: 'actions',
        header: '',
        cell: ({ row }) => (
          <Button variant="outline" size="sm" asChild>
            <Link href={`/periods/${row.original.id}`}>مشاهده و سود دوره</Link>
          </Button>
        ),
        size: 190,
        meta: { skeleton: <Skeleton className="h-8 w-36" /> },
        enableSorting: false,
        enableHiding: false,
      },
    ],
    [],
  )

  const table = useReactTable({
    columns,
    data: items,
    getRowId: (row: PeriodRow) => row.id,
    getCoreRowModel: getCoreRowModel(),
  })

  const rows = table.getRowModel().rows

  return (
    <>
      <div className="flex items-center flex-wrap gap-2.5 justify-between">
        <div className="flex flex-col gap-1">
          <h1 className="text-xl font-bold text-foreground">دوره‌های مالی</h1>
          <span className="text-sm text-muted-foreground">
            بستن فصل جلالی و انتشار سود دوره — سود دوره بر مبنای میانگین موزون دوره‌ای
            است، نه سود ناخالص لحظه‌ای فروش
          </span>
        </div>
        <Button variant="mono" onClick={() => setIsCreateOpen(true)}>
          <KeenIcon icon="plus" className="size-4" />
          دورهٔ مالی جدید
        </Button>
      </div>

      {!isLoading && items.length === 0 ? (
        <EmptyState
          title="هنوز دورهٔ مالی‌ای ثبت نشده"
          description="اولین فصل جلالی را بسازید — تاریخ شروع و پایانش خودکار محاسبه می‌شود."
          actionLabel="دورهٔ مالی جدید"
          onAction={() => setIsCreateOpen(true)}
        />
      ) : (
        <DataGrid table={table} recordCount={items.length} isLoading={isLoading} tableLayout={{ cellBorder: true }}>
          <Card>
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
                const period = row.original
                return (
                  <Card key={period.id} className="p-4">
                    <div className="flex flex-col gap-1">
                      <span className="font-medium text-sm text-foreground truncate">
                        {formatPeriodLabel(period.jalaliYear, period.quarter)}
                      </span>
                      <PeriodStatusBadge status={period.status} />
                    </div>
                    <div className="mt-3 pt-3 border-t border-border flex items-center justify-between text-xs text-muted-foreground font-mono">
                      <span>{toJalali(period.startDate)}</span>
                      <KeenIcon icon="arrow-left" className="size-3" />
                      <span>{toJalali(period.endDate)}</span>
                    </div>
                    <Button variant="outline" size="sm" className="w-full mt-3" asChild>
                      <Link href={`/periods/${period.id}`}>مشاهده و سود دوره</Link>
                    </Button>
                  </Card>
                )
              })}
            </div>
          </Card>
        </DataGrid>
      )}

      <PeriodFormSheet open={isCreateOpen} onOpenChange={setIsCreateOpen} />
    </>
  )
}
