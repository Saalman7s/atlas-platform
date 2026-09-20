'use client'

import { useState } from 'react'
import { toast } from 'sonner'
import {
  Card, CardHeader, CardTitle, CardContent,
  Button, Badge, Input, Textarea, Label,
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogBody, DialogFooter,
  EmptyState, KeenIcon,
} from '@atlas/ui'
import { JalaliDatePicker, toJalaliDateTime } from '@atlas/persian-date'
import type { CourtSession } from '@/lib/db'

// sessionAt از سرور Date است، از fetch بعدی رشته‌ی ISO — هر دو را می‌پذیریم تا نیازی به
// نگاشت دستی نباشد؛ toJalaliDateTime هر دو نوع را پشتیبانی می‌کند.
type SessionRow = Omit<CourtSession, 'sessionAt'> & { sessionAt: string | Date }

export function CaseSessionsPanel({
  caseId,
  initialSessions,
  canManage,
}: {
  caseId: string
  initialSessions: CourtSession[]
  canManage: boolean
}) {
  const [sessions, setSessions] = useState<SessionRow[]>(initialSessions)
  const [open, setOpen] = useState(false)
  const [busy, setBusy] = useState(false)
  const [date, setDate] = useState('')
  const [time, setTime] = useState('09:00')
  const [location, setLocation] = useState('')
  const [note, setNote] = useState('')

  async function submit() {
    if (!date) {
      toast.error('تاریخ جلسه الزامی است')
      return
    }
    setBusy(true)
    try {
      const sessionAt = new Date(`${date}T${time}:00`).toISOString()
      const res = await fetch(`/api/cases/${caseId}/sessions`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sessionAt, location: location || undefined, note: note || undefined }),
      })
      const json = await res.json()
      if (!json.success) {
        toast.error(json.error || 'خطا در ثبت جلسه')
        return
      }
      toast.success('جلسه ثبت شد')
      setSessions((prev) =>
        [...prev, json.session].sort((a, b) => new Date(a.sessionAt).getTime() - new Date(b.sessionAt).getTime())
      )
      setOpen(false)
      setDate('')
      setLocation('')
      setNote('')
    } finally {
      setBusy(false)
    }
  }

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between">
        <CardTitle className="flex items-center gap-2">
          <KeenIcon icon="calendar" className="text-base" />
          جلسات دادگاه
        </CardTitle>
        {canManage && (
          <Button variant="outline" size="sm" onClick={() => setOpen(true)}>ثبت جلسه</Button>
        )}
      </CardHeader>
      <CardContent>
        {sessions.length === 0 ? (
          <EmptyState art="sessions" title="جلسه‌ای ثبت نشده" description="هنوز جلسه‌ی دادگاهی برای این پرونده ثبت نشده است." />
        ) : (
          <div className="space-y-2">
            {sessions.map((s) => (
              <div key={s.id} className="flex items-center justify-between rounded-md border border-border p-2.5 text-sm">
                <div>
                  <div className="font-medium">{toJalaliDateTime(s.sessionAt)}</div>
                  {s.location && <div className="text-xs text-muted-foreground">{s.location}</div>}
                  {s.note && <div className="text-xs text-muted-foreground">{s.note}</div>}
                </div>
                <Badge variant={s.reminderSent ? 'success' : 'outline'}>
                  {s.reminderSent ? 'یادآوری ارسال شد' : 'یادآوری در انتظار'}
                </Badge>
              </div>
            ))}
          </div>
        )}
      </CardContent>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>ثبت جلسه‌ی دادگاه</DialogTitle></DialogHeader>
          <DialogBody className="space-y-4">
            <div className="space-y-1.5">
              <Label>تاریخ جلسه</Label>
              <JalaliDatePicker value={date} onChange={setDate} />
            </div>
            <div className="space-y-1.5">
              <Label>ساعت</Label>
              <Input type="time" value={time} onChange={(e) => setTime(e.target.value)} dir="ltr" />
            </div>
            <div className="space-y-1.5">
              <Label>محل جلسه (اختیاری)</Label>
              <Input value={location} onChange={(e) => setLocation(e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label>یادداشت (اختیاری)</Label>
              <Textarea rows={2} value={note} onChange={(e) => setNote(e.target.value)} />
            </div>
          </DialogBody>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)}>لغو</Button>
            <Button variant="primary" disabled={busy} onClick={submit}>ثبت</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Card>
  )
}
