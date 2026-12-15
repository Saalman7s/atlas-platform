'use client'

import Link from 'next/link'
import { Button, Card, CardContent } from '@atlas/ui'
import { usePersonalList } from '@/components/activities/use-personal-list'
import type { listChallenges } from '@/lib/activities/challenges'

export default function ChallengesPage() {
  const { query, change } = usePersonalList<{ challenges: Awaited<ReturnType<typeof listChallenges>> }>('reading-challenges')
  return <main className="mx-auto max-w-2xl space-y-4 p-4" dir="rtl">
    <Link className="text-sm text-primary" href="/dashboard/roshdaneh">بازگشت به رشدانه+</Link>
    <h1 className="text-xl font-bold">چالش‌های مطالعه</h1>
    <p className="text-sm leading-7">هر روز از تاریخ عضویت در چالش، یک بار شمرده می‌شود. با پیوستن، نام و رسیدن به هدف را برای تأیید جام با مدیر باشگاه به اشتراک می‌گذاری. عنوان کتاب و یادداشت‌ها خصوصی می‌مانند.</p>
    {query.isPending && <p role="status">در حال دریافت چالش‌ها…</p>}
    {query.isError && <p role="alert">{query.error.message}</p>}
    {change.isError && <p role="alert">{change.error.message}</p>}
    {change.isSuccess && <p role="status">تغییر ثبت شد.</p>}
    {query.data?.challenges.length === 0 && <p>در باشگاه‌های شما چالش مطالعه‌ای ثبت نشده است.</p>}
    {query.data?.challenges.map(c => <Card key={c.id}><CardContent className="space-y-3 break-words p-4">
      <h2 className="font-bold">{c.title}</h2>
      <p className="text-sm">{c.club} · {c.target} روز · {c.points} امتیاز</p>
      <p>{c.description}</p>
      {c.mine ? <>
        <progress className="w-full" value={c.mine.count} max={c.target} aria-label="پیشرفت مطالعه" />
        <p>{c.mine.count.toLocaleString('fa-IR')} از {c.target.toLocaleString('fa-IR')} روز مطالعه</p>
        {c.mine.awarded ? <Link href="/dashboard/profile/growth">مشاهدهٔ جام من</Link> : c.mine.count >= c.target ?
          <p role="status">در انتظار تأیید مدیر باشگاه</p> : <Link className="text-primary" href="/dashboard/roshdaneh/record-activity">ثبت مطالعه</Link>}
      </> : c.canJoin && <Button className="min-h-11" disabled={change.isPending} onClick={() => change.mutate({ action: 'join', challengeId: c.id })}>پیوستن به چالش</Button>}
      {c.candidates.map(member => <div key={member.userId} className="flex flex-wrap items-center justify-between gap-2 border-t pt-3">
        <span>{member.name} · هدف تکمیل شد</span>
        <Button disabled={change.isPending} onClick={() => change.mutate({ action: 'award', challengeId: c.id, userId: member.userId })}>تأیید و اهدای جام</Button>
      </div>)}
    </CardContent></Card>)}
    <Button variant="outline" disabled={query.isFetching} onClick={() => void query.refetch()}>به‌روزرسانی</Button>
  </main>
}
