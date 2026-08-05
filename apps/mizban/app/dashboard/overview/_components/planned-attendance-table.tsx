// Source: apps/mizban/app/dashboard/overview/_components/meal-count-table.tsx (همان الگو، برای آمار اعلامی گروه‌ها)
'use client'

import { toJalali } from '@atlas/persian-date'
import { Card, CardContent, CardHeader, CardHeading, CardTitle } from '@atlas/ui'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@atlas/ui'
import { Skeleton } from '@atlas/ui'
import { usePlannedAttendance } from '@/hooks/use-dashboard'
import type { PlannedDayStats } from '@/lib/services/stats-service'

const MEAL_ORDER: { key: 'BREAKFAST' | 'LUNCH' | 'DINNER'; label: string }[] = [
  { key: 'BREAKFAST', label: 'صبحانه' },
  { key: 'LUNCH', label: 'ناهار' },
  { key: 'DINNER', label: 'شام' },
]

export function PlannedAttendanceTable() {
  const { data, isLoading } = usePlannedAttendance()
  const days: PlannedDayStats[] | undefined = data?.data

  if (isLoading) return <Skeleton className="h-48 w-full" />
  if (!days || days.length === 0) return null

  return (
    <Card>
      <CardHeader>
        <CardHeading>
          <CardTitle>آمار روزانه‌ی حضور اعلامی (بر اساس بازه‌ی ورود/خروج گروه‌ها)</CardTitle>
        </CardHeading>
      </CardHeader>
      <CardContent>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>روز</TableHead>
              {MEAL_ORDER.map((m) => (
                <TableHead key={m.key} className="text-center">{m.label}</TableHead>
              ))}
            </TableRow>
          </TableHeader>
          <TableBody>
            {days.map((day) => (
              <TableRow key={day.date}>
                <TableCell className="font-medium">{toJalali(day.date)}</TableCell>
                {MEAL_ORDER.map((m) => {
                  const bucket = day.meals[m.key]
                  const groupList = bucket.groups.map((g) => `گروه ${g.code} (${g.supervisorName}): ${g.personCount} نفر`).join('\n')
                  return (
                    <TableCell key={m.key} className="text-center" title={groupList || undefined}>
                      {bucket.count}
                      {bucket.groups.length > 0 && (
                        <span className="text-muted-foreground text-xs"> ({bucket.groups.length} گروه)</span>
                      )}
                    </TableCell>
                  )
                })}
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  )
}
