'use client'

import { useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import { Alert, AlertDescription, Button, Card, CardContent } from '@atlas/ui'
import { BarChart3, CalendarDays, ChevronLeft, Download, Loader2 } from 'lucide-react'

type AttendanceStatus = 'PRESENT' | 'ABSENT' | 'LATE' | 'EXCUSED'
type Session = {
  id: string; clubId: string; title: string; sessionDate: string; createdBy: { name: string }; club: { name: string }
  records: { id: string; status: AttendanceStatus; lateMinutes: number | null; membership: { user: { name: string } } }[]
}
type Data = { sessions: Session[]; clubs: { id: string; name: string }[]; error?: string }
const label: Record<AttendanceStatus, string> = { PRESENT: 'حاضر', ABSENT: 'غایب', LATE: 'با تأخیر', EXCUSED: 'موجه' }
const dateLabel = (value: string) => new Date(value).toLocaleDateString('fa-IR', { dateStyle: 'medium', timeZone: 'UTC' })

export default function AttendanceReportPage() {
  const [sessions, setSessions] = useState<Session[]>([])
  const [clubs, setClubs] = useState<Data['clubs']>([])
  const [clubId, setClubId] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true
    fetch('/api/attendance', { cache: 'no-store' }).then(async (response) => {
      const body = await response.json() as Data
      if (!response.ok) throw new Error(body.error || 'دریافت کارنامه ممکن نشد.')
      if (active) { setSessions(body.sessions); setClubs(body.clubs) }
    }).catch((reason: unknown) => { if (active) setError(reason instanceof Error ? reason.message : 'ارتباط با سامانه برقرار نشد.') })
      .finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [])

  const filtered = useMemo(() => sessions.filter((session) => !clubId || session.clubId === clubId), [sessions, clubId])
  const counts = useMemo(() => {
    const total = { PRESENT: 0, ABSENT: 0, LATE: 0, EXCUSED: 0 }
    for (const session of filtered) for (const record of session.records) total[record.status] += 1
    return total
  }, [filtered])

  function downloadCsv() {
    const rows = [['باشگاه', 'جلسه', 'تاریخ', 'نام عضو', 'وضعیت', 'دقیقه تأخیر', 'ثبت‌کننده']]
    for (const session of filtered) for (const record of session.records) rows.push([session.club.name, session.title, dateLabel(session.sessionDate), record.membership.user.name, label[record.status], record.lateMinutes ? String(record.lateMinutes) : '', session.createdBy.name])
    const csv = `\uFEFF${rows.map((row) => row.map((field) => `"${field.replaceAll('"', '""')}"`).join(',')).join('\r\n')}`
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }))
    const anchor = document.createElement('a'); anchor.href = url; anchor.download = 'roshdaneh-attendance.csv'; anchor.click(); URL.revokeObjectURL(url)
  }

  return <div className="mx-auto max-w-4xl space-y-5 p-4 md:p-6" dir="rtl">
    <header className="flex items-center justify-between gap-3"><div className="flex items-center gap-3"><Link href="/dashboard/roshdaneh/attendance" aria-label="بازگشت" className="text-muted-foreground"><ChevronLeft className="size-5" /></Link><div><h1 className="text-xl font-black">کارنامهٔ حضور و غیاب</h1><p className="text-sm text-muted-foreground">بر پایهٔ حضورهای ثبت‌شدهٔ باشگاه‌ها</p></div><BarChart3 className="size-5 text-primary" /></div><Button size="sm" variant="outline" disabled={!filtered.length} onClick={downloadCsv}><Download className="ml-1 size-4" />خروجی CSV</Button></header>
    {error && <Alert variant="destructive"><AlertDescription>{error}</AlertDescription></Alert>}
    {loading ? <div className="flex justify-center py-16"><Loader2 className="size-7 animate-spin text-primary" /></div> : <>
      <label className="block max-w-sm space-y-1 text-sm">باشگاه<select value={clubId} onChange={(event) => setClubId(event.target.value)} className="h-10 w-full rounded-md border bg-background px-3"><option value="">همهٔ باشگاه‌ها</option>{clubs.map((club) => <option key={club.id} value={club.id}>{club.name}</option>)}</select></label>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">{([['PRESENT', 'حاضر'], ['ABSENT', 'غایب'], ['LATE', 'تأخیر'], ['EXCUSED', 'موجه']] as const).map(([key, title]) => <Card key={key}><CardContent className="p-3 text-center"><p className="text-lg font-black">{counts[key]}</p><p className="text-xs text-muted-foreground">{title}</p></CardContent></Card>)}<Card><CardContent className="p-3 text-center"><p className="text-lg font-black">{filtered.length}</p><p className="text-xs text-muted-foreground">جلسه</p></CardContent></Card></div>
      {!filtered.length ? <Card><CardContent className="p-8 text-center text-sm text-muted-foreground">برای این فیلتر هنوز حضور و غیابی ثبت نشده است.</CardContent></Card> : filtered.map((session) => <Card key={session.id}><CardContent className="space-y-3 p-4"><div><h2 className="font-bold">{session.title} · {session.club.name}</h2><p className="mt-1 flex items-center gap-1 text-xs text-muted-foreground"><CalendarDays className="size-3.5" />{dateLabel(session.sessionDate)} · ثبت‌کننده: {session.createdBy.name}</p></div><div className="grid gap-2 sm:grid-cols-2">{session.records.map((record) => <div key={record.id} className="flex items-center justify-between rounded-lg bg-muted/50 px-3 py-2 text-sm"><span>{record.membership.user.name}</span><span className="text-muted-foreground">{label[record.status]}{record.lateMinutes ? ` · ${record.lateMinutes} دقیقه` : ''}</span></div>)}</div></CardContent></Card>)}
    </>}
  </div>
}
