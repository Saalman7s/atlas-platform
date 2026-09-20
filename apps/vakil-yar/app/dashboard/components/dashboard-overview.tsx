// Source: vendor/metronic/metronic-tailwind-react-demos/app/(protected)/store-admin (بلوک KPI + کارت‌ها)
'use client'

import Link from 'next/link'
import {
  Card, CardContent, CardHeader, CardTitle, Badge, Button, KeenIcon,
  StatTile, SampleDataNotice,
  FadeIn, Stagger, StaggerItem, AnimatedNumber, AnimatedProgress,
} from '@atlas/ui'
import { sampleCalendarEvents, sampleChecklist, sampleDailyPlan } from '@/lib/sample-data'

// رقم فارسی — قالب‌بندی این‌جا می‌ماند، نه داخل @atlas/ui (قاعده‌ی ۱۳: کامپوننت
// مشترک نباید هیچ فرضی درباره‌ی locale بکند).
const faDigits = (n: number) => String(Math.round(n)).replace(/\d/g, (d) => '۰۱۲۳۴۵۶۷۸۹'[Number(d)])

const upcoming = sampleCalendarEvents.slice(0, 4)
const openTasks = sampleChecklist.filter((i) => !i.done).slice(0, 4)

export function DashboardOverview() {
  return (
    <div className="space-y-5">
      <Stagger className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StaggerItem>
          <StatTile label="پرونده‌های در جریان" value={<AnimatedNumber value={59} format={faDigits} />} hint="از مجموع ۹۷ پرونده" />
        </StaggerItem>
        <StaggerItem>
          <StatTile label="جلسات این هفته" value={<AnimatedNumber value={3} format={faDigits} />} tone="warning" hint="نزدیک‌ترین: ۲۳ شهریور، ۱۰:۰۰" />
        </StaggerItem>
        <StaggerItem>
          <StatTile label="اقدامات باز" value={<AnimatedNumber value={4} format={faDigits} />} tone="danger" hint="۲ مورد گذشته از مهلت" />
        </StaggerItem>
        <StaggerItem>
          <StatTile
            label="درآمد شهریور"
            value={<><AnimatedNumber value={445} format={faDigits} /> میلیون ریال</>}
            tone="success"
            hint="+٪۱۱ نسبت به مرداد"
          />
        </StaggerItem>
      </Stagger>

      <SampleDataNotice />

      <FadeIn delay={0.06} className="grid gap-5 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader className="flex-row items-center justify-between">
            <CardTitle className="flex items-center gap-2">
              <KeenIcon icon="flash" className="text-base text-primary" />
              برنامه‌ی امروز
            </CardTitle>
            <Button variant="outline" size="sm" asChild>
              <Link href="/dashboard/assistant">دستیار روزانه</Link>
            </Button>
          </CardHeader>
          <CardContent className="space-y-3">
            <p className="text-sm leading-7 text-muted-foreground">{sampleDailyPlan.summary}</p>
            <div className="space-y-2">
              {sampleDailyPlan.items.map((it, i) => (
                <div key={i} className="flex items-center gap-3 rounded-lg border border-border p-2.5">
                  <span className="w-12 shrink-0 text-xs font-medium text-muted-foreground">{it.time}</span>
                  <p className="grow text-sm">{it.title}</p>
                  <Badge variant="secondary" appearance="light" size="sm">{it.kind}</Badge>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex-row items-center justify-between">
            <CardTitle>پیشرفت اقدامات</CardTitle>
            <Button variant="outline" size="sm" asChild>
              <Link href="/dashboard/checklist">جزئیات</Link>
            </Button>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-1.5">
              <div className="flex justify-between text-xs text-muted-foreground">
                <span>درصد پیشرفت</span><span>٪۴۳</span>
              </div>
              <AnimatedProgress value={43} className="h-2" aria-label="درصد پیشرفت اقدامات" />
            </div>
            <div className="space-y-1.5">
              <div className="flex justify-between text-xs text-muted-foreground">
                <span>درصد عقب‌ماندگی</span><span>٪۲۵</span>
              </div>
              <AnimatedProgress value={25} className="h-2" aria-label="درصد عقب‌ماندگی اقدامات" />
            </div>
            <div className="space-y-2 border-t border-border pt-3">
              {openTasks.map((t) => (
                <div key={t.id} className="flex items-start gap-2">
                  <KeenIcon icon="check-squared" className="mt-0.5 text-sm text-muted-foreground" />
                  <div className="grow">
                    <p className="text-xs font-medium">{t.title}</p>
                    <p className="text-[11px] text-muted-foreground">مهلت {t.due} · {t.caseRef}</p>
                  </div>
                  {t.overdue && <Badge variant="destructive" appearance="light" size="sm">عقب‌افتاده</Badge>}
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        <Card className="lg:col-span-3">
          <CardHeader className="flex-row items-center justify-between">
            <CardTitle className="flex items-center gap-2">
              <KeenIcon icon="calendar" className="text-base" />
              رویدادهای پیش‌رو
            </CardTitle>
            <Button variant="outline" size="sm" asChild>
              <Link href="/dashboard/calendar">تقویم کامل</Link>
            </Button>
          </CardHeader>
          <CardContent>
            <Stagger className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {upcoming.map((e, i) => (
              <StaggerItem key={i} className="kt-card-interactive rounded-lg border border-border p-3">
                <p className="text-sm font-medium">{e.title}</p>
                <p className="mt-1 text-xs text-muted-foreground">
                  {String(e.day).replace(/\d/g, (d) => '۰۱۲۳۴۵۶۷۸۹'[Number(d)])} شهریور · {e.time}
                </p>
                {e.caseRef && <p className="mt-1 text-[11px] text-muted-foreground">پرونده {e.caseRef}</p>}
              </StaggerItem>
            ))}
            </Stagger>
          </CardContent>
        </Card>
      </FadeIn>
    </div>
  )
}
