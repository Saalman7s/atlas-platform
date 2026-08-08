// Source: apps/mizban/app/dashboard/overview/_components/dashboard-stats.tsx (الگوی fetch از useDashboardStats)
'use client'

import { useMemo } from 'react'
import { ColumnDef, getCoreRowModel, useReactTable } from '@tanstack/react-table'
import { Card, CardHeader, CardHeading, CardTitle, CardTable } from '@atlas/ui'
import { DataGrid } from '@atlas/ui'
import { DataGridColumnHeader } from '@atlas/ui'
import { DataGridTable } from '@atlas/ui'
import { ScrollArea, ScrollBar } from '@atlas/ui'
import { Skeleton } from '@atlas/ui'
import { useDashboardStats } from '@/hooks/use-dashboard'

type MealBucket = { male: number; female: number; total: number }
type MealKey = 'BREAKFAST' | 'LUNCH' | 'DINNER'

const MEAL_ORDER: { key: MealKey; label: string }[] = [
  { key: 'BREAKFAST', label: 'صبحانه' },
  { key: 'LUNCH', label: 'ناهار' },
  { key: 'DINNER', label: 'شام' },
]

interface MealCountRow extends Record<MealKey, number> {
  label: string
  emphasize?: boolean
}

export function MealCountTable() {
  const { data, isLoading } = useDashboardStats()
  const mealCounts: Record<string, MealBucket> | undefined = data?.data?.mealCounts

  const rows = useMemo<MealCountRow[]>(() => {
    if (!mealCounts) return []
    const forGender = (gender: 'male' | 'female' | 'total') =>
      Object.fromEntries(MEAL_ORDER.map((m) => [m.key, mealCounts[m.key]?.[gender] ?? 0])) as Record<MealKey, number>
    return [
      { label: 'آقایان', ...forGender('male') },
      { label: 'خانم‌ها', ...forGender('female') },
      { label: 'جمع کل', emphasize: true, ...forGender('total') },
    ]
  }, [mealCounts])

  const columns = useMemo<ColumnDef<MealCountRow>[]>(
    () => [
      {
        accessorKey: 'label',
        id: 'label',
        header: () => null,
        cell: ({ row }) => (
          <span className={row.original.emphasize ? 'font-semibold' : 'font-medium'}>{row.original.label}</span>
        ),
        enableSorting: false,
      },
      ...MEAL_ORDER.map(
        (m): ColumnDef<MealCountRow> => ({
          accessorKey: m.key,
          id: m.key,
          header: ({ column }) => <DataGridColumnHeader title={m.label} column={column} />,
          cell: ({ row }) => (
            <span className={row.original.emphasize ? 'font-semibold' : undefined}>{row.original[m.key]}</span>
          ),
          meta: { headerClassName: 'text-center', cellClassName: 'text-center' },
          enableSorting: false,
        }),
      ),
    ],
    [],
  )

  const table = useReactTable({
    columns,
    data: rows,
    getRowId: (row) => row.label,
    getCoreRowModel: getCoreRowModel(),
  })

  if (isLoading) return <Skeleton className="h-48 w-full" />
  if (!mealCounts) return null

  return (
    <DataGrid table={table} recordCount={rows.length}>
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
