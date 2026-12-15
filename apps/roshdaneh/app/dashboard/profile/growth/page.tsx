'use client'

import Link from 'next/link'
import { GrowthSummary, type GrowthSummaryData } from '@/components/activities/growth-summary'
import { useSession } from 'next-auth/react'
import { useQuery } from '@tanstack/react-query'
import { Button, Card, CardContent } from '@atlas/ui'
import { ActivityDiscovery, ActivityTimeline } from '@/components/activities/activity-timeline'

type Growth = {
  summary: GrowthSummaryData
  days: { date: string; read: boolean }[]
  monthlyGoal: number | null
  shelf: { id: string; pagesRead: number; status: string; book: { title: string; pages: number | null } }[]
  memberships: { id: string; role: keyof typeof roleLabels; club: { name: string; slug: string }; subdivisionMemberships: { subdivision: { id: string; name: string } }[] }[]
  completed: { id: string; completedAt: string; step: { title: string; track: { title: string } } }[]
}

const roleLabels = { OWNER: 'مالک', MANAGER: 'مدیر', MEMBER: 'عضو' }
const dateFormat = new Intl.DateTimeFormat('fa-IR', { dateStyle: 'medium', timeZone: 'Asia/Tehran' })
const numberFormat = new Intl.NumberFormat('fa-IR')

export default function PersonalGrowthPage() {
  const { data: session, status } = useSession()
  const userId = session?.user?.id
  const query = useQuery({
    queryKey: ['private-profile-growth', userId], enabled: Boolean(userId),
    async queryFn({ signal }): Promise<Growth> {
      const response = await fetch('/api/profile/growth', { signal, cache: 'no-store' })
      if (!response.ok) throw new Error('دریافت اطلاعات مسیر رشد انجام نشد.')
      return response.json()
    },
  })
  const growth = userId ? query.data : undefined
  const loading = status === 'loading' || Boolean(userId && query.isPending)

  return <main className="mx-auto max-w-4xl space-y-4 p-4 sm:p-6">
    <header className="flex flex-wrap items-center justify-between gap-3">
      <h1 className="text-xl font-bold">مطالعه و مسیر رشد من</h1>
      <Link href="/dashboard/profile" className="text-sm text-primary">بازگشت به پروفایل</Link>
    </header>
    {loading && <p role="status">در حال بارگذاری…</p>}
    {query.isError && <p role="alert" className="text-destructive">{query.error.message}</p>}
    {userId && <><ActivityTimeline userId={userId} /><ActivityDiscovery userId={userId} /></>}
    {growth && <>
      <GrowthSummary data={growth.summary} />
      <Card><CardContent className="space-y-3 p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-bold">ثبت مطالعه در ۱۲ هفتهٔ اخیر</h2>
          <Button size="sm" variant="outline" asChild><Link href="/dashboard/goals">تنظیم هدف مطالعه</Link></Button>
        </div>
        <p className="text-sm text-muted-foreground">
          {numberFormat.format(growth.days.filter((day) => day.read).length)} روز ثبت‌شده
          {growth.monthlyGoal !== null && `، هدف ماهانه ${numberFormat.format(growth.monthlyGoal)} روز`}
        </p>
        <ul aria-label="تقویم ثبت مطالعه" className="grid max-w-md auto-cols-fr grid-flow-col grid-rows-7 gap-1">
          {growth.days.map((day) => {
            const label = `${dateFormat.format(new Date(day.date))}، ${day.read ? 'مطالعه ثبت شد' : 'ثبت ندارد'}`
            return <li key={day.date} title={label} aria-label={label} className={`aspect-square rounded-sm ${day.read ? 'bg-primary' : 'bg-muted'}`} />
          })}
        </ul>
      </CardContent></Card>
      <Card><CardContent className="space-y-3 p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-bold">باشگاه‌های من در مجموعهٔ جاری</h2>
          {growth.memberships.length > 0 && <Link className="text-sm text-primary" href="/dashboard/roshdaneh/attendance/me">حضور و غیاب من</Link>}
        </div>
        {growth.memberships.length ? <ul className="divide-y">
          {growth.memberships.map((member) => <li key={member.id} className="space-y-2 py-2 text-sm">
            <div className="flex flex-wrap items-center gap-2">
              <Link className="font-medium text-primary" href={`/dashboard/clubs/${encodeURIComponent(member.club.slug)}`}>{member.club.name}</Link>
              <span className="text-muted-foreground">{roleLabels[member.role]}</span>
            </div>
            {member.subdivisionMemberships.length > 0 && <ul aria-label="بخش‌های عضویت" className="flex flex-wrap gap-2">
              {member.subdivisionMemberships.map(({ subdivision }) => <li key={subdivision.id} className="rounded-md bg-muted px-2 py-1">{subdivision.name}</li>)}
            </ul>}
          </li>)}
        </ul> : <p className="text-sm text-muted-foreground">عضویت فعالی در مجموعهٔ جاری ثبت نشده است.</p>}
      </CardContent></Card>
      <div className="grid gap-4 sm:grid-cols-2">
        <Card><CardContent className="space-y-3 p-4 sm:p-5">
          <h2 className="font-bold">آخرین کتاب‌های کتابخانه</h2>
          {growth.shelf.length ? <ul className="divide-y">
            {growth.shelf.map((item) => <li key={item.id} className="flex flex-wrap justify-between gap-2 py-2 text-sm">
              <span>{item.book.title}</span><span className="text-muted-foreground">{item.status === 'read' ? 'خوانده شده' : `${numberFormat.format(item.pagesRead)} صفحهٔ خوانده‌شده`}</span>
            </li>)}
          </ul> : <p className="text-sm text-muted-foreground">کتابی در حال مطالعه یا خوانده‌شده ثبت نشده است.</p>}
          <Link className="text-sm text-primary" href="/dashboard/library">مشاهدهٔ کتابخانه</Link>
        </CardContent></Card>
        <Card><CardContent className="space-y-3 p-4 sm:p-5">
          <h2 className="font-bold">گام‌های تکمیل‌شدهٔ مجموعهٔ جاری</h2>
          {growth.completed.length ? <ol className="divide-y">
            {growth.completed.map((item) => <li key={item.id} className="space-y-1 py-2 text-sm">
              <p>{item.step.title}</p><p className="text-muted-foreground">{item.step.track.title} · {dateFormat.format(new Date(item.completedAt))}</p>
            </li>)}
          </ol> : <p className="text-sm text-muted-foreground">گام تکمیل‌شده‌ای در مجموعهٔ جاری ثبت نشده است.</p>}
        </CardContent></Card>
      </div>
    </>}
  </main>
}
