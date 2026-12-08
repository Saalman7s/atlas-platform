// Source: apps/mizban/app/dashboard/overview/_components/meal-count-table.tsx (همان الگو، برای آمار اعلامی گروه‌ها)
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
import { usePlannedAttendance } from '@/bonyad/hooks/use-dashboard'
import type { PlannedDayStats } from '@/bonyad/lib/hosting/services/stats-service'

type MealKey = 'BREAKFAST' | 'LUNCH' | 'DINNER'

const MEAL_ORDER: { key: MealKey; label: string }[] = [
  { key: 'BREAKFAST', label: 'صبحانه' },
  { key: 'LUNCH', label: 'ناهار' },
  { key: 'DINNER', label: 'شام' },
]

export function PlannedAttendanceTable() {
  const { data, isLoading } = usePlannedAttendance()
  const days: PlannedDayStats[] | undefined = data?.data

  const columns = useMemo<ColumnDef<PlannedDayStats>[]>(
    () => [
      {
        accessorKey: 'date',
        id: 'date',
        header: () => null,
        cell: ({ row }) => <span className="font-medium">{toJalali(row.original.date)}</span>,
        enableSorting: false,
      },
      ...MEAL_ORDER.map(
        (m): ColumnDef<PlannedDayStats> => ({
          id: m.key,
          header: ({ column }) => <DataGridColumnHeader title={m.label} column={column} />,
          cell: ({ row }) => {
            const bucket = row.original.meals[m.key]
            const groupList = bucket.groups.map((g) => `گروه ${g.code} (${g.supervisorName}): ${g.personCount} نفر`).join('\n')
            return (
              <span title={groupList || undefined}>
                {bucket.count}
                {bucket.groups.length > 0 && (
                  <span className="text-muted-foreground text-xs"> ({bucket.groups.length} گروه)</span>
                )}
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
            <CardTitle>آمار روزانه‌ی حضور اعلامی (بر اساس بازه‌ی ورود/خروج گروه‌ها)</CardTitle>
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
