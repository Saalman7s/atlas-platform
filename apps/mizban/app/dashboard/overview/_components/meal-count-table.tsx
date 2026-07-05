// Source: apps/mizban/app/dashboard/overview/_components/dashboard-stats.tsx (الگوی fetch از useDashboardStats)
'use client'

import { Card, CardContent, CardHeader, CardHeading, CardTitle } from '@/components/ui/card'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Skeleton } from '@/components/ui/skeleton'
import { useDashboardStats } from '@/hooks/use-dashboard'

type MealBucket = { male: number; female: number; total: number }

const MEAL_ORDER: { key: 'BREAKFAST' | 'LUNCH' | 'DINNER'; label: string }[] = [
  { key: 'BREAKFAST', label: 'صبحانه' },
  { key: 'LUNCH', label: 'ناهار' },
  { key: 'DINNER', label: 'شام' },
]

export function MealCountTable() {
  const { data, isLoading } = useDashboardStats()
  const mealCounts: Record<string, MealBucket> | undefined = data?.data?.mealCounts

  if (isLoading) return <Skeleton className="h-48 w-full" />
  if (!mealCounts) return null

  return (
    <Card>
      <CardHeader>
        <CardHeading>
          <CardTitle>تعداد وعده‌ی غذایی</CardTitle>
        </CardHeading>
      </CardHeader>
      <CardContent>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead></TableHead>
              {MEAL_ORDER.map((m) => (
                <TableHead key={m.key} className="text-center">{m.label}</TableHead>
              ))}
            </TableRow>
          </TableHeader>
          <TableBody>
            <TableRow>
              <TableCell className="font-medium">آقایان</TableCell>
              {MEAL_ORDER.map((m) => (
                <TableCell key={m.key} className="text-center">{mealCounts[m.key]?.male ?? 0}</TableCell>
              ))}
            </TableRow>
            <TableRow>
              <TableCell className="font-medium">خانم‌ها</TableCell>
              {MEAL_ORDER.map((m) => (
                <TableCell key={m.key} className="text-center">{mealCounts[m.key]?.female ?? 0}</TableCell>
              ))}
            </TableRow>
            <TableRow>
              <TableCell className="font-medium">جمع کل</TableCell>
              {MEAL_ORDER.map((m) => (
                <TableCell key={m.key} className="text-center font-semibold">{mealCounts[m.key]?.total ?? 0}</TableCell>
              ))}
            </TableRow>
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  )
}
