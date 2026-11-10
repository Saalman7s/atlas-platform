// تب «نمای کلی» ی یک پروژه — محتوای تب پیش‌فرض، داخل قالب `layout.tsx`
// (پس خودش `PageShell` نمی‌گذارد؛ ساختار «Detail + Tabs» ی AGENT_TEMPLATE).
//
// Source (شکل بلوک‌ها): vendor/metronic/metronic-tailwind-react-concepts/
// app/crm/company/company-records.tsx + الگوی درون‌مخزنی `DetailList`/`StatTile`.
//
// drift ها: هیچ عدد/نمودار mock ی مترونیک (ARR، Deals، فعالیت‌ها) — تنها
// فیلدهای واقعی ی `Project` ی ERPNext؛ تاریخ‌ها شمسی.
import { Card, CardContent, CardHeader, CardHeading, CardTitle, DetailList, DetailRow, Progress, StatTile } from '@atlas/ui'
import { toJalali } from '@atlas/persian-date'
import { PmErrorCard } from '../_components/pm-error'
import { PROJECT_STATUS_LABELS, formatHours, formatPercent, toPersianDigits } from '../_strings'
import { loadProject } from './_components/load-project'

export const dynamic = 'force-dynamic'

export default async function ProjectOverviewPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const loaded = await loadProject(decodeURIComponent(id))

  // قالب خودش همین خطا را با سربرگ نشان داده است؛ این‌جا فقط کارت، بی تکرار عنوان.
  if (!loaded.ok) return <PmErrorCard error={loaded.error} />

  const { project } = loaded
  const percent = Math.max(0, Math.min(100, project.percent_complete))
  const jalali = (iso: string | null) => (iso ? toPersianDigits(toJalali(iso)) : '—')

  return (
    <>
      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        <StatTile label="درصد پیشرفت" value={formatPercent(percent)} hint="محاسبه‌ی ERP از روی تسک‌ها" />
        <StatTile
          label="ساعت ثبت‌شده"
          value={formatHours(project.actual_time)}
          hint="جمع ساعت‌های Timesheet این پروژه"
        />
        <StatTile label="مهلت پایان" value={jalali(project.expected_end_date)} hint="تاریخ پایان مورد انتظار" />
      </div>

      <Card>
        <CardHeader>
          <CardHeading>
            <CardTitle>مشخصات پروژه</CardTitle>
          </CardHeading>
        </CardHeader>
        <CardContent className="space-y-5">
          <div className="space-y-1.5">
            <Progress value={percent} className="h-2" />
            <p className="text-xs text-muted-foreground">{formatPercent(percent)} انجام‌شده</p>
          </div>
          <DetailList>
            <DetailRow label="شناسه">
              <span className="font-mono" dir="ltr">
                {project.name}
              </span>
            </DetailRow>
            <DetailRow label="نام">{project.project_name}</DetailRow>
            <DetailRow label="وضعیت">{PROJECT_STATUS_LABELS[project.status] ?? project.status}</DetailRow>
            <DetailRow label="مشتری">{project.customer ?? '—'}</DetailRow>
            <DetailRow label="تاریخ شروع">{jalali(project.expected_start_date)}</DetailRow>
            <DetailRow label="مهلت پایان">{jalali(project.expected_end_date)}</DetailRow>
          </DetailList>
          {/* TODO (کارت ۷): خلاصه‌ی تسک‌های همین پروژه (باز/در حال انجام/دیرکرد)
              این‌جا می‌نشیند — تا فرود کارت ۷ هیچ عدد ساختگی گذاشته نمی‌شود. */}
          {/* TODO (کارت ۸): «ساعت‌های ثبت‌شده‌ی این هفته» و دکمه‌ی ثبت ساعت. */}
          {/* TODO: «اعضای پروژه» ی PLAN §۵ کارت ۶ — مدل عضویت پروژه در ERPNext
              (`Project User`) هنوز نه provision شده و نه در کارت ۵ لینک خورده؛
              بی مدل داده، فهرست اعضا ساخته نمی‌شود. */}
        </CardContent>
      </Card>
    </>
  )
}
