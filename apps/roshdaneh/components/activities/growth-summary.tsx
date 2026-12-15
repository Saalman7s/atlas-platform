import { Award, Medal, Trophy } from 'lucide-react'
import { Card, CardContent } from '@atlas/ui'
import Link from 'next/link'

export type GrowthSummaryData = {
  awards: { id: string; kind: string; title: string; issuedAt: string }[]
  points: number
  completedTasks: number
  activityCount: number
}

const date = new Intl.DateTimeFormat('fa-IR', { timeZone: 'Asia/Tehran', dateStyle: 'medium' })
export function GrowthSummary({ data }: { data: GrowthSummaryData }) {
  return <Card><CardContent className="space-y-3 p-4">
    <h2 className="font-bold">افتخارات من</h2>
    <p className="text-sm">{data.activityCount.toLocaleString('fa-IR')} فعالیت · {data.completedTasks.toLocaleString('fa-IR')} کار انجام‌شده · {data.points.toLocaleString('fa-IR')} امتیاز</p>
    {!data.awards.length && <p className="text-sm">با ثبت نخستین فعالیت، اولین دستاوردت را دریافت می‌کنی.</p>}
    <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2">{data.awards.map(award => {
      const cup = award.kind === 'TROPHY'
      const Icon = cup ? Trophy : award.kind === 'MEDAL' ? Medal : Award
      return <li key={award.id} className="flex items-center gap-3 rounded-xl bg-muted/50 p-3 text-sm">
        <Icon className="size-6 shrink-0 text-amber-600" />
        <div className="min-w-0 [overflow-wrap:anywhere]"><p className="font-semibold">{award.title}</p>
          <p className="text-xs text-muted-foreground">{cup ? 'جام با تأیید مدیر باشگاه' : award.kind === 'MEDAL' ? 'مدال مطالعه' : 'دستاورد شخصی'} · {date.format(new Date(award.issuedAt))}</p>
        </div></li>
    })}</ul>
    <div className="flex flex-wrap gap-4 text-sm text-primary">
      <Link href="/dashboard/roshdaneh/record-activity">ثبت فعالیت</Link>
      <Link href="/dashboard/roshdaneh/challenges">چالش‌های مطالعه</Link>
      <Link href="/dashboard/roshdaneh/planner">برنامه‌ریز</Link>
    </div>
  </CardContent></Card>
}
