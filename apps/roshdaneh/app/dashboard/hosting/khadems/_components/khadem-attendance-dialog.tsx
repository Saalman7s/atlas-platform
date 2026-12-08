'use client'

import { toJalali } from '@atlas/persian-date'
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogBody,
} from '@atlas/ui'
import { Badge } from '@atlas/ui'
import { Skeleton } from '@atlas/ui'
import { useKhademAttendance } from '@/bonyad/hooks/use-khadems'

type AttendanceEvent = { at: string; direction: 'IN' | 'OUT' }
type AttendanceDay = { date: string; events: AttendanceEvent[] }

export function KhademAttendanceDialog({
  khademId,
  khademName,
  onOpenChange,
}: {
  khademId: string | null
  khademName?: string
  onOpenChange: (open: boolean) => void
}) {
  const { data, isLoading } = useKhademAttendance(khademId)
  const days: AttendanceDay[] = data?.data ?? []

  return (
    <Dialog open={!!khademId} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>تاریخچه‌ی تردد {khademName ? `— ${khademName}` : ''}</DialogTitle>
        </DialogHeader>
        <DialogBody className="space-y-4 max-h-96 overflow-y-auto">
          {isLoading ? (
            <Skeleton className="h-40 w-full" />
          ) : days.length === 0 ? (
            <p className="text-sm text-muted-foreground py-4">هنوز تردی برای این خادم ثبت نشده است.</p>
          ) : (
            days.map((day) => (
              <div key={day.date} className="space-y-1.5">
                <p className="text-sm font-medium">{toJalali(day.date)}</p>
                <div className="flex flex-wrap gap-1.5">
                  {day.events.map((e, i) => (
                    <Badge key={i} variant={e.direction === 'IN' ? 'success' : 'warning'}>
                      {e.direction === 'IN' ? 'ورود' : 'خروج'} —{' '}
                      {new Date(e.at).toLocaleTimeString('fa-IR', { hour: '2-digit', minute: '2-digit' })}
                    </Badge>
                  ))}
                </div>
              </div>
            ))
          )}
        </DialogBody>
      </DialogContent>
    </Dialog>
  )
}
