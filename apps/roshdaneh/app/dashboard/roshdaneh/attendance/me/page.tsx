'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import { Card, CardContent, Button } from '@atlas/ui'
import { ChevronLeft, Loader2, User, ChevronRight } from 'lucide-react'

type Session = { id: string; title: string; sessionDate: string; club: { id: string; name: string }; records: { membershipId: string; status: string; lateMinutes: number | null; note: string | null }[] }

const statusLabel: Record<string, string> = { PRESENT: 'حاضر', ABSENT: 'غایب', LATE: 'با تأخیر', EXCUSED: 'موجه' }
const statusColor: Record<string, string> = { PRESENT: 'bg-emerald-500', ABSENT: 'bg-red-500', LATE: 'bg-amber-500', EXCUSED: 'bg-sky-500' }

export default function MyAttendancePage() {
  const [sessions, setSessions] = useState<Session[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [viewMonth, setViewMonth] = useState(() => { const d = new Date(); return { y: d.getFullYear(), m: d.getMonth() } })

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const res = await fetch('/api/attendance/me', { cache: 'no-store' })
      const body = await res.json()
      if (!res.ok) throw new Error(body.error || 'دریافت نشد.')
      setSessions(body.sessions ?? [])
      setError('')
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'ارتباط برقرار نشد.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { const t = window.setTimeout(() => void load(), 0); return () => window.clearTimeout(t) }, [load])

  const byDate = useMemo(() => {
    const map = new Map<string, string>()
    for (const s of sessions) {
      const rec = s.records[0]
      if (rec) map.set(s.sessionDate.slice(0, 10), rec.status)
    }
    return map
  }, [sessions])

  const calendarDays = useMemo(() => {
    const { y, m } = viewMonth
    const first = new Date(y, m, 1)
    const last = new Date(y, m + 1, 0)
    const startWeekday = first.getDay() // 0=Sun
    const days: (number | null)[] = []
    for (let i = 0; i < startWeekday; i++) days.push(null)
    for (let d = 1; d <= last.getDate(); d++) days.push(d)
    return days
  }, [viewMonth])

  const monthLabel = new Date(viewMonth.y, viewMonth.m, 1).toLocaleDateString('fa-IR', { year: 'numeric', month: 'long' })

  return (
    <div className="mx-auto max-w-4xl space-y-5 p-4 md:p-6" dir="rtl">
      <header className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-3"><Link href="/dashboard/roshdaneh/attendance" className="text-muted-foreground"><ChevronLeft className="size-5" /></Link><div><h1 className="text-xl font-black">حضور و غیاب من</h1><p className="text-sm text-muted-foreground">تاریخچهٔ حضور شما</p></div></div>
        <Button size="sm" variant="outline" disabled={loading} onClick={() => void load()}>تازه‌سازی</Button>
      </header>
      {error && <p className="text-sm text-red-500">{error}</p>}
      {loading ? <div className="flex justify-center py-16"><Loader2 className="size-7 animate-spin text-primary" /></div> : (
        <>
          <Card><CardContent className="p-4 space-y-3">
            <div className="flex items-center justify-between">
              <button onClick={() => setViewMonth((v) => v.m === 0 ? { y: v.y - 1, m: 11 } : { y: v.y, m: v.m - 1 })} className="p-1"><ChevronRight className="size-5" /></button>
              <p className="font-bold">{monthLabel}</p>
              <button onClick={() => setViewMonth((v) => v.m === 11 ? { y: v.y + 1, m: 0 } : { y: v.y, m: v.m + 1 })} className="p-1"><ChevronLeft className="size-5" /></button>
            </div>
            <div className="grid grid-cols-7 gap-1 text-center text-xs text-muted-foreground">
              {['ش', 'ی', 'د', 'س', 'چ', 'پ', 'ج'].map((d) => <div key={d} className="py-1">{d}</div>)}
            </div>
            <div className="grid grid-cols-7 gap-1">
              {calendarDays.map((d, i) => {
                if (d === null) return <div key={`e-${i}`} />
                const dateStr = `${viewMonth.y}-${String(viewMonth.m + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`
                const status = byDate.get(dateStr)
                return (
                  <div key={dateStr} className={`aspect-square flex items-center justify-center rounded-md text-sm ${status ? statusColor[status] + ' text-white' : 'bg-muted/40 text-muted-foreground'}`}>
                    {d}
                  </div>
                )
              })}
            </div>
            <div className="flex flex-wrap gap-3 text-xs">
              {Object.entries(statusLabel).map(([k, v]) => (
                <span key={k} className="flex items-center gap-1"><span className={`inline-block size-3 rounded ${statusColor[k]}`} />{v}</span>
              ))}
            </div>
          </CardContent></Card>

          {!sessions.length ? (
            <Card><CardContent className="p-6 text-center text-sm text-muted-foreground">هنوز جلسه‌ای ثبت نشده است.</CardContent></Card>
          ) : (
            <ul className="space-y-2">
              {sessions.map((s) => {
                const rec = s.records[0]
                return (
                  <li key={s.id}>
                    <Card><CardContent className="p-4 flex items-center justify-between gap-3">
                      <div className="flex items-center gap-2"><User className="size-4 text-primary" /><div><p className="font-bold">{s.title}</p><p className="text-xs text-muted-foreground">{s.club.name}</p></div></div>
                      <div className="text-sm text-muted-foreground text-left">{new Date(s.sessionDate).toLocaleDateString('fa-IR')} · {statusLabel[rec?.status ?? ''] ?? rec?.status ?? '—'}{rec?.lateMinutes ? ` (${rec.lateMinutes} دقیقه)` : ''}</div>
                    </CardContent></Card>
                  </li>
                )
              })}
            </ul>
          )}
        </>
      )}
    </div>
  )
}
