// app/dashboard/projects/overview — داشبورد عددی مدیریت پروژه.
//
// SMO-M42 کارت ۸.
// قاعده‌ی «فقط عدد واقعی»: هر StatTile یک get_count یا جمع واقعی از ERPNext است.
// هیچ KPI نمایشی، هیچ نمودار با داده‌ی ساختگی.
//
// `force-dynamic` (قاعده‌ی اپ — هیچ revalidateTag).
import { PageShell, StatTile } from '@atlas/ui'
import { toJalali } from '@atlas/persian-date'
import { tehranDayIso } from '@atlas/persian-date'
import { requirePmContext } from '@/lib/pm/guard'
import { currentJalaliWeek, listMyTimesheets } from '@/lib/pm/timesheets'
import type { ErpTaskRow, ErpTimesheetRow } from '@/lib/pm/types'
import { erpDateToIso, TASK_STATUS_LABELS } from '@/lib/pm/types'
import { PmErrorShell } from '@/app/dashboard/projects/_components/pm-error'
import { formatCount, formatHours, toPersianDigits } from '@/app/dashboard/projects/_strings'
import { Card, CardHeader, CardHeading, CardTitle, CardContent } from '@atlas/ui'
import Link from 'next/link'

export const metadata = { title: 'نمای کلی پروژه‌ها' }
export const dynamic = 'force-dynamic'

const TITLE = 'نمای کلی'
const DESC = 'وضعیت پروژه‌ها و تسک‌های محیط کاری'

type Filter = [string, string, unknown]

type RawTask = Record<string, unknown>

function str(v: unknown): string {
  return typeof v === 'string' ? v : ''
}
function num(v: unknown): number {
  const n = typeof v === 'number' ? v : Number(str(v))
  return Number.isFinite(n) ? n : 0
}

function rawToTaskRow(raw: RawTask): Pick<ErpTaskRow, 'name' | 'subject' | 'project' | 'status' | 'exp_end_date'> {
  return {
    name: str(raw['name']),
    subject: str(raw['subject']),
    project: str(raw['project']) || null,
    status: (str(raw['status']) || 'Open') as ErpTaskRow['status'],
    exp_end_date: erpDateToIso(str(raw['exp_end_date']) || null),
  }
}

export default async function ProjectsOverviewPage() {
  try {
    const ctx = await requirePmContext()
    const today = tehranDayIso()
    const { fromIso, toIso } = currentJalaliWeek()

    const openTaskFilters: Filter[] = [
      ['status', 'not in', ['Completed', 'Cancelled', 'Template']],
    ]
    const overdueTaskFilters: Filter[] = [
      ['status', 'not in', ['Completed', 'Cancelled', 'Template']],
      ['exp_end_date', 'is', 'set'], // ifnull(…,'0001-01-01') would count no-deadline tasks
      ['exp_end_date', '<', today],
    ]
    const completedThisWeekFilters: Filter[] = [
      ['status', '=', 'Completed'],
      ['modified', '>=', fromIso],
      ['modified', '<=', `${toIso} 23:59:59`],
    ]
    const nearDeadlineFilters: Filter[] = [
      ['status', 'not in', ['Completed', 'Cancelled', 'Template']],
      ['exp_end_date', '!=', ''],
      ['exp_end_date', '>=', today],
    ]

    const [openTasks, overdueTasks, completedThisWeek, nearDeadlineRaw, myTimesheets] = await Promise.all([
      ctx.client.getCount('Task', openTaskFilters),
      ctx.client.getCount('Task', overdueTaskFilters),
      ctx.client.getCount('Task', completedThisWeekFilters),
      ctx.client.getList<RawTask>('Task', {
        fields: ['name', 'subject', 'project', 'status', 'exp_end_date'],
        filters: nearDeadlineFilters,
        orderBy: 'exp_end_date asc',
        limit: 5,
      }),
      listMyTimesheets(ctx, { fromIso, toIso }),
    ])

    const weekHours = Math.round(myTimesheets.reduce((s: number, r: ErpTimesheetRow) => s + r.total_hours, 0) * 100) / 100
    const nearDeadlineTasks = nearDeadlineRaw.map(rawToTaskRow)

    // ۵ ردیف آخر ساعت (مرتب‌شده‌ی desc از listMyTimesheets)
    const recentTimesheets = myTimesheets.slice(0, 5)

    return (
      <PageShell title={TITLE} description={DESC}>
        {/* چهار StatTile */}
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          <StatTile
            label="تسک‌های باز"
            value={formatCount(openTasks)}
            hint="تسک‌هایی که هنوز انجام نشده‌اند"
          />
          <StatTile
            label="دیرکرد"
            value={formatCount(overdueTasks)}
            hint={`مهلت گذشته و ناتمام (تا امروز ${toPersianDigits(today)})`}
            tone="danger"
          />
          <StatTile
            label="انجام‌شده‌ی این هفته"
            value={formatCount(completedThisWeek)}
            hint="تسک‌های Completed در هفته‌ی جاری شمسی"
            tone="success"
          />
          <StatTile
            label="ساعت ثبت‌شده‌ی من"
            value={formatHours(weekHours)}
            hint="جمع ساعت‌های خودِ شما در این هفته"
          />
        </div>

        {/* ۵ تسک نزدیک‌ترین مهلت */}
        <Card>
          <CardHeader>
            <CardHeading>
              <CardTitle>۵ تسک نزدیک‌ترین مهلت</CardTitle>
            </CardHeading>
          </CardHeader>
          <CardContent className="p-0">
            {nearDeadlineTasks.length === 0 ? (
              <p className="px-4 py-6 text-center text-sm text-muted-foreground">
                تسکی با مهلت آینده یافت نشد
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-border">
                      <th className="whitespace-nowrap px-4 py-3 text-start text-xs font-medium text-muted-foreground">
                        موضوع
                      </th>
                      <th className="whitespace-nowrap px-4 py-3 text-start text-xs font-medium text-muted-foreground">
                        پروژه
                      </th>
                      <th className="whitespace-nowrap px-4 py-3 text-start text-xs font-medium text-muted-foreground">
                        وضعیت
                      </th>
                      <th className="whitespace-nowrap px-4 py-3 text-start text-xs font-medium text-muted-foreground">
                        مهلت
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {nearDeadlineTasks.map((t) => (
                      <tr key={t.name} className="border-b border-border last:border-0 hover:bg-muted/30">
                        <td className="px-4 py-3">
                          <Link
                            href={`/dashboard/projects/${encodeURIComponent(t.project ?? '')}`}
                            className="font-medium hover:text-primary"
                          >
                            {t.subject || t.name}
                          </Link>
                        </td>
                        <td className="whitespace-nowrap px-4 py-3 text-muted-foreground">
                          {t.project || '—'}
                        </td>
                        <td className="whitespace-nowrap px-4 py-3 text-muted-foreground">
                          {TASK_STATUS_LABELS[t.status] ?? t.status}
                        </td>
                        <td className="whitespace-nowrap px-4 py-3 font-medium">
                          {t.exp_end_date ? toPersianDigits(toJalali(t.exp_end_date)) : '—'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </CardContent>
        </Card>

        {/* ۵ ردیف آخر ساعت */}
        <Card>
          <CardHeader>
            <CardHeading>
              <CardTitle>۵ ردیف آخر ساعت من</CardTitle>
            </CardHeading>
          </CardHeader>
          <CardContent className="p-0">
            {recentTimesheets.length === 0 ? (
              <p className="px-4 py-6 text-center text-sm text-muted-foreground">
                این هفته ساعتی ثبت نشده است
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-border">
                      <th className="whitespace-nowrap px-4 py-3 text-start text-xs font-medium text-muted-foreground">
                        تاریخ
                      </th>
                      <th className="whitespace-nowrap px-4 py-3 text-start text-xs font-medium text-muted-foreground">
                        پروژه
                      </th>
                      <th className="whitespace-nowrap px-4 py-3 text-start text-xs font-medium text-muted-foreground">
                        ساعت
                      </th>
                      <th className="whitespace-nowrap px-4 py-3 text-start text-xs font-medium text-muted-foreground">
                        وضعیت
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {recentTimesheets.map((r: ErpTimesheetRow) => (
                      <tr key={r.name} className="border-b border-border last:border-0 hover:bg-muted/30">
                        <td className="whitespace-nowrap px-4 py-3">
                          {r.start_date ? toPersianDigits(toJalali(r.start_date)) : '—'}
                        </td>
                        <td className="px-4 py-3 text-muted-foreground">
                          {r.parent_project || '—'}
                        </td>
                        <td className="whitespace-nowrap px-4 py-3 font-medium">
                          {formatHours(r.total_hours)}
                        </td>
                        <td className="whitespace-nowrap px-4 py-3 text-muted-foreground">
                          {r.docstatus === 1 ? 'ثبت‌شده' : r.docstatus === 2 ? 'لغو‌شده' : 'پیش‌نویس'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </CardContent>
        </Card>
      </PageShell>
    )
  } catch (e) {
    return <PmErrorShell error={e} title={TITLE} description={DESC} />
  }
}
