'use client'

import { useCallback, useEffect, useState } from 'react'
import Link from 'next/link'
import { Card, CardContent, Button } from '@atlas/ui'
import { ChevronLeft, Loader2, User } from 'lucide-react'

type Session = { id: string; title: string; sessionDate: string; club: { id: string; name: string }; records: { membershipId: string; status: string; lateMinutes: number | null; note: string | null }[] }

const statusLabel: Record<string, string> = { PRESENT: 'حاضر', ABSENT: 'غایب', LATE: 'با تأخیر', EXCUSED: 'موجه' }

export default function MyAttendancePage() {
  const [sessions, setSessions] = useState<Session[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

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

  return (
    <div className="mx-auto max-w-4xl space-y-5 p-4 md:p-6" dir="rtl">
      <header className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-3"><Link href="/dashboard/roshdaneh/attendance" className="text-muted-foreground"><ChevronLeft className="size-5" /></Link><div><h1 className="text-xl font-black">حضور و غیاب من</h1><p className="text-sm text-muted-foreground">تاریخچهٔ حضور شما</p></div></div>
        <Button size="sm" variant="outline" disabled={loading} onClick={() => void load()}>تازه‌سازی</Button>
      </header>
      {error && <p className="text-sm text-red-500">{error}</p>}
      {loading ? <div className="flex justify-center py-16"><Loader2 className="size-7 animate-spin text-primary" /></div> : !sessions.length ? (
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
    </div>
  )
}
