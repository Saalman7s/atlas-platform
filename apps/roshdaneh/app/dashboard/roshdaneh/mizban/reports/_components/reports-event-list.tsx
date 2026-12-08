'use client'

import Link from 'next/link'
import { toJalali } from '@atlas/persian-date'
import { Card, CardContent } from '@atlas/ui'
import { Badge } from '@atlas/ui'
import { Skeleton } from '@atlas/ui'
import { KeenIcon } from '@atlas/ui'
import { useEventList } from '@/hooks/use-events'

interface EventRow {
  id: string
  name: string
  startDate: string
  endDate: string
  status: string
}

export function ReportsEventList() {
  const { data, isLoading } = useEventList()
  const items: EventRow[] = data?.data ?? []

  if (isLoading) return <Skeleton className="h-72 w-full" />

  if (items.length === 0) {
    return <p className="text-sm text-muted-foreground py-8 text-center">هنوز دوره‌ای ثبت نشده است.</p>
  }

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
      {items.map((event) => (
        <Link key={event.id} href={`/dashboard/roshdaneh/mizban/reports/${event.id}`}>
          <Card className={event.status === 'CLOSED' ? 'border-success' : undefined}>
            <CardContent className="p-5 space-y-2">
              <div className="flex items-center justify-between">
                <span className="font-medium text-sm">{event.name}</span>
                {event.status === 'ACTIVE' && <Badge variant="warning">گزارش میان‌دوره</Badge>}
                {event.status === 'CLOSED' && <Badge variant="success">نهایی</Badge>}
              </div>
              <p className="text-xs text-muted-foreground flex items-center gap-1">
                <KeenIcon icon="calendar" className="text-xs" />
                {toJalali(event.startDate)} تا {toJalali(event.endDate)}
              </p>
            </CardContent>
          </Card>
        </Link>
      ))}
    </div>
  )
}
