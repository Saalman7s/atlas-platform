// Source: apps/mizban/app/dashboard/overview/_components/planned-attendance-table.tsx (همان الگو، برای آمار واقعیِ حضور بر اساس تردد گیت)
'use client'

import { useMemo } from 'react'
import { ColumnDef, getCoreRowModel, useReactTable } from '@tanstack/react-table'
import { toJalali } from '@atlas/persian-date'
import { Card, CardHeader, CardHeading, CardTitle, CardTable } from '@atlas/ui'
import { DataGrid } from '@atlas/ui'
import { DataGridColumnHeader } from '@atlas/ui'
import { DataGridTable } from '@atlas/ui'
import { ScrollArea, ScrollBar } from '@atlas/ui'
import { Skeleton } from '@atlas/ui'
import { useMealCountsByDay } from '@/bonyad/hooks/use-dashboard'
import type { MealCountDayStats } from '@/bonyad/lib/hosting/services/stats-service'

type MealKey = 'BREAKFAST' | 'LUNCH' | 'DINNER'

const MEAL_ORDER: { key: MealKey; label: string }[] = [
  { key: 'BREAKFAST', label: 'صبحانه' },
  { key: 'LUNCH', label: 'ناهار' },
  { key: 'DINNER', label: 'شام' },
]

export function MealCountTable() {
  const { data, isLoading } = useMealCountsByDay()
  const days: MealCountDayStats[] | undefined = data?.data

  const columns = useMemo<ColumnDef<MealCountDayStats>[]>(
    () => [
      {
        accessorKey: 'date',
        id: 'date',
        header: () => null,
        cell: ({ row }) => <span className="font-medium">{toJalali(row.original.date)}</span>,
        enableSorting: false,
      },
      ...MEAL_ORDER.map(
        (m): ColumnDef<MealCountDayStats> => ({
          id: m.key,
          header: ({ column }) => <DataGridColumnHeader title={m.label} column={column} />,
          cell: ({ row }) => {
            const bucket = row.original.meals[m.key]
            return (
              <span title={`آقایان: ${bucket.male} | خانم‌ها: ${bucket.female}`}>
                {bucket.total}
                <span className="text-muted-foreground text-xs">
                  {' '}
                  ({bucket.male}/{bucket.female})
                </span>
              </span>
            )
          },
          meta: { headerClassName: 'text-center', cellClassName: 'text-center' },
          enableSorting: false,
        }),
      ),
    ],
    [],
  )

  const table = useReactTable({
    columns,
    data: days ?? [],
    getRowId: (row) => row.date,
    getCoreRowModel: getCoreRowModel(),
  })

  if (isLoading) return <Skeleton className="h-48 w-full" />
  if (!days || days.length === 0) return null

  return (
    <DataGrid table={table} recordCount={days.length}>
      <Card>
        <CardHeader>
          <CardHeading>
            <CardTitle>تعداد وعده‌ی غذایی</CardTitle>
          </CardHeading>
        </CardHeader>
        <CardTable>
          <ScrollArea>
            <DataGridTable />
            <ScrollBar orientation="horizontal" />
          </ScrollArea>
        </CardTable>
      </Card>
    </DataGrid>
  )
}
