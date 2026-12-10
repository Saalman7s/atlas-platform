'use client'

import { useCallback, useEffect, useState } from 'react'
import Link from 'next/link'
import { Card, CardContent, Button } from '@atlas/ui'
import { ChevronLeft, Loader2, Users } from 'lucide-react'

type Session = { id: string; status: string; lateMinutes: number | null; note: string | null; createdAt: string; sessionTitle: string; sessionDate: string; clubName: string }
type Child = { child: { id: string; name: string }; sessions: Session[] }

const statusLabel: Record<string, string> = { PRESENT: 'حاضر', ABSENT: 'غایب', LATE: 'با تأخیر', EXCUSED: 'موجه' }

export default function ChildrenAttendancePage() {
  const [children, setChildren] = useState<Child[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const res = await fetch('/api/attendance/children', { cache: 'no-store' })
      const body = await res.json()
      if (!res.ok) throw new Error(body.error || 'دریافت نشد.')
      setChildren(body.children ?? [])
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
        <div className="flex items-center gap-3"><Link href="/dashboard/roshdaneh/attendance" className="text-muted-foreground"><ChevronLeft className="size-5" /></Link><div><h1 className="text-xl font-black">حضور و غیاب فرزندان</h1><p className="text-sm text-muted-foreground">تاریخچهٔ حضور فرزندان شما</p></div></div>
        <Button size="sm" variant="outline" disabled={loading} onClick={() => void load()}>تازه‌سازی</Button>
      </header>
      {error && <p className="text-sm text-red-500">{error}</p>}
      {loading ? <div className="flex justify-center py-16"><Loader2 className="size-7 animate-spin text-primary" /></div> : !children.length ? (
        <Card><CardContent className="p-6 text-center text-sm text-muted-foreground">فرزندی با حضور ثبت‌شده یافت نشد. (فرزند باید در پروفایل شما به‌عنوان فرزند ثبت شده باشد.)</CardContent></Card>
      ) : children.map((c) => (
        <Card key={c.child.id}>
          <CardContent className="p-4 space-y-3">
            <div className="flex items-center gap-2"><Users className="size-4 text-primary" /><p className="font-bold">{c.child.name}</p></div>
            {!c.sessions.length ? <p className="text-sm text-muted-foreground">هنوز جلسه‌ای ثبت نشده است.</p> : (
              <ul className="space-y-1 text-sm">
                {c.sessions.map((s) => (
                  <li key={s.id} className="flex items-center justify-between gap-2 border-b py-1 last:border-0">
                    <span>{s.clubName} — {s.sessionTitle}</span>
                    <span className="text-muted-foreground">{new Date(s.sessionDate).toLocaleDateString('fa-IR')} · {statusLabel[s.status] ?? s.status}</span>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      ))}
    </div>
  )
}
