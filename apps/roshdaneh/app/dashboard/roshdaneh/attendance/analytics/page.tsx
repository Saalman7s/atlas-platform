'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { Card, CardContent } from '@atlas/ui'
import { ChevronLeft, Loader2 } from 'lucide-react'

type ClubStat = { clubId: string; clubName: string; sessions: number; totals: { present: number; absent: number; late: number; excused: number }; rate: number; atRisk: { id: string; name: string; absences: number }[] }

export default function AttendanceAnalyticsPage() {
  const [clubs, setClubs] = useState<ClubStat[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetch('/api/attendance/analytics?weeks=8').then((r) => r.ok ? r.json() : null).then((d) => { if (d) setClubs(d.clubs ?? []) }).catch(() => {}).finally(() => setLoading(false))
  }, [])

  return (
    <div className="mx-auto max-w-4xl space-y-5 p-4 md:p-6" dir="rtl">
      <header className="flex items-center gap-3">
        <Link href="/dashboard/roshdaneh/attendance" className="text-muted-foreground"><ChevronLeft className="size-5" /></Link>
        <h1 className="text-xl font-black">تحلیل حضور و غیاب (۸ هفته)</h1>
      </header>
      {loading ? <div className="flex justify-center py-16"><Loader2 className="size-7 animate-spin text-primary" /></div> : (
        <div className="space-y-3">
          {clubs.map((c) => (
            <Card key={c.clubId}><CardContent className="space-y-3 p-4">
              <div className="flex items-center justify-between"><h2 className="font-bold">{c.clubName}</h2><span className="text-sm text-muted-foreground">{c.sessions} جلسه · {c.rate}% حاضر</span></div>
              <div className="flex flex-wrap gap-2 text-xs">
                <span className="rounded-full bg-emerald-500/10 px-2 py-1 text-emerald-700">حاضر {c.totals.present}</span>
                <span className="rounded-full bg-destructive/10 px-2 py-1 text-destructive">غایب {c.totals.absent}</span>
                <span className="rounded-full bg-amber-500/10 px-2 py-1 text-amber-700">تأخیر {c.totals.late}</span>
                <span className="rounded-full bg-sky-500/10 px-2 py-1 text-sky-700">موجه {c.totals.excused}</span>
              </div>
              {c.atRisk.length > 0 && <div><p className="text-xs font-bold text-destructive">در معرض خطر:</p><ul className="mt-1 list-disc pr-5 text-xs">{c.atRisk.map((m) => <li key={m.id}>{m.name} — {m.absences} غیبت</li>)}</ul></div>}
            </CardContent></Card>
          ))}
        </div>
      )}
    </div>
  )
}
