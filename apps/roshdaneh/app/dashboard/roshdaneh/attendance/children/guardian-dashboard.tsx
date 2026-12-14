'use client'

import Link from 'next/link'
import { useQuery } from '@tanstack/react-query'
import { Button, Card, CardContent } from '@atlas/ui'
import { ChevronLeft, Users } from 'lucide-react'
import type { guardianDashboard } from '@/lib/guardians/dashboard'
import { readJson } from '../lists/list-settings'

type Child = Awaited<ReturnType<typeof guardianDashboard>>[number]
type Counts = { label: string; count: number }[]
const formatDate = (value: string | Date) => new Date(value).toLocaleDateString('fa-IR', { timeZone: 'UTC' })
const formatMonth = (value: string) => new Date(value + '-01').toLocaleDateString('fa-IR-u-ca-gregory', { year: 'numeric', month: 'long', timeZone: 'UTC' })
const number = new Intl.NumberFormat('fa-IR')

function StatusCounts({ counts }: { counts: Counts }) {
  return counts.length ? <ul className="flex flex-wrap gap-2 text-sm">{counts.map(({ label, count }) => (
    <li key={label} className="rounded border px-2 py-1">{label} {number.format(count)}</li>
  ))}</ul> : <p className="text-sm text-muted-foreground">در این بازه حضوری ثبت نشده است.</p>
}

export default function GuardianDashboard({ canManage }: { canManage: boolean }) {
  const dashboard = useQuery({
    queryKey: ['guardian-dashboard'],
    queryFn: ({ signal }) => fetch('/api/attendance/children', { signal, cache: 'no-store' }).then(readJson<{ children: Child[] }>),
    staleTime: 0, gcTime: 0, refetchOnWindowFocus: 'always', retry: false,
  })
  const children = dashboard.data?.children ?? []
  return <main className="mx-auto max-w-4xl space-y-5 p-4 md:p-6" dir="rtl">
    <header className="flex flex-wrap items-center justify-between gap-3">
      <div className="flex items-center gap-3">
        <Link href="/dashboard/roshdaneh/attendance" aria-label="بازگشت به حضور و غیاب"><ChevronLeft className="size-5" /></Link>
        <h1 className="text-xl font-black">داشبورد سرپرست</h1>
      </div>
      <div className="flex flex-wrap items-center gap-3">
        {canManage && <Link href="/dashboard/roshdaneh/attendance/children/manage" className="text-sm text-primary underline">مدیریت پیوندها</Link>}
        <Button size="sm" variant="outline" disabled={dashboard.isFetching} onClick={() => void dashboard.refetch()}>تازه‌سازی</Button>
      </div>
    </header>
    {dashboard.isFetching ? <p role="status" className="text-sm text-muted-foreground">در حال دریافت داده‌ها…</p>
      : dashboard.error ? <p role="alert" className="text-sm text-destructive">{dashboard.error.message}</p>
      : !children.length ? <Card><CardContent className="p-6 text-sm text-muted-foreground">پیوند فعالی برای نمایش وجود ندارد. مدیر مجموعه پیوند سرپرستی را تأیید می‌کند.</CardContent></Card>
      : children.map(({ linkId, child, organizationName, sessions, summary, schedule, reports, announcements }) => (
        <Card key={linkId}><CardContent className="space-y-5 p-4">
          <div className="flex items-center gap-2"><Users className="size-4 text-primary" aria-hidden="true" /><h2 className="font-bold">{child.name}</h2><span className="text-sm text-muted-foreground">{organizationName}</span></div>
          {sessions && <section className="space-y-2">
            <h3 className="font-semibold">سوابق حضور</h3>
            {!sessions.length && <p className="text-sm text-muted-foreground">هنوز حضوری ثبت نشده است.</p>}
            {sessions.length > 0 && <ul className="divide-y text-sm">{sessions.map((session) => <li key={session.id} className="flex flex-wrap justify-between gap-1 py-2">
              <span>{session.clubName} · {session.sessionTitle}</span>
              <span className="text-muted-foreground">{formatDate(session.sessionDate)} · {session.statusLabel}{session.lateMinutes ? ` (${number.format(session.lateMinutes)} دقیقه)` : ''}</span>
            </li>)}</ul>}
          </section>}
          {summary && <section className="space-y-2"><h3 className="font-semibold">خلاصهٔ ۳۰ روز</h3><StatusCounts counts={summary.counts} /></section>}
          {schedule && <section className="space-y-2">
            <h3 className="font-semibold">برنامهٔ پیش رو</h3>
            {!schedule.sessions.length && !schedule.clubs.length && <p className="text-sm text-muted-foreground">برنامه‌ای برای نمایش وجود ندارد.</p>}
            <ul className="space-y-1 text-sm">
              {schedule.clubs.map((club) => <li key={club.id}>{club.name} · {club.meetingDay}</li>)}
              {schedule.sessions.map((session) => <li key={session.id}>{session.name} · {session.title} · {formatDate(session.sessionDate)} {session.startTime && <time dir="ltr">{session.startTime}</time>}</li>)}
            </ul>
          </section>}
          {reports && <section className="space-y-2"><h3 className="font-semibold">گزارش ماهانهٔ حضور</h3>
            {!reports.length && <p className="text-sm text-muted-foreground">گزارشی برای نمایش وجود ندارد.</p>}
            {reports.map((report) => <div key={report.month} className="space-y-1"><h4 className="text-sm text-muted-foreground">{formatMonth(report.month)}</h4><StatusCounts counts={report.counts} /></div>)}
          </section>}
          {announcements && <section className="space-y-2"><h3 className="font-semibold">اطلاعیه‌ها</h3>
            {!announcements.length && <p className="text-sm text-muted-foreground">اطلاعیه‌ای برای نمایش وجود ندارد.</p>}
            {announcements.map((item) => <article key={item.id} className="space-y-1 rounded border p-3 text-sm">
              <h4 className="font-medium">{item.title}</h4><p className="whitespace-pre-wrap break-words">{item.body}</p><time className="text-muted-foreground">{formatDate(item.publishedAt)}</time>
            </article>)}
          </section>}
        </CardContent></Card>
      ))}
  </main>
}
