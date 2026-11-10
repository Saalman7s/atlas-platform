// app/dashboard/projects/timesheets — «ساعت‌های من این هفته»
//
// SMO-M42 کارت ۸.
// سه StatTile (جمع هفته، شمار ردیف‌ها، پروژه‌ی بیشترین ساعت) +
// DataGrid ساده + دکمه‌ی «ثبت ساعت».
//
// پارامترهای جستجو:
//   ?task=TASK-####    → دیالوگ را از پیش پر و باز کند
//   ?project=PROJ-#### → دیالوگ را از پیش پر و باز کند
//
// `force-dynamic` (قاعده‌ی اپ — هیچ revalidateTag).
import { PageShell, StatTile } from '@atlas/ui'
import { toJalali } from '@atlas/persian-date'
import { requirePmContext } from '@/lib/pm/guard'
import { listMyTimesheets, currentJalaliWeek } from '@/lib/pm/timesheets'
import type { ErpTimesheetRow } from '@/lib/pm/types'
import { PmErrorShell } from '@/app/dashboard/projects/_components/pm-error'
import { TimesheetsClient } from './_components/timesheets-client'
import { formatHours, formatCount } from '@/app/dashboard/projects/_strings'

export const metadata = { title: 'ساعت‌های من' }
export const dynamic = 'force-dynamic'

const TITLE = 'ساعت‌های من'
const DESC = 'ساعت‌های کار ثبت‌شده‌ی شما در این هفته‌ی شمسی'

function topProject(rows: ErpTimesheetRow[]): string {
  const map = new Map<string, number>()
  for (const r of rows) {
    if (!r.parent_project) continue
    map.set(r.parent_project, (map.get(r.parent_project) ?? 0) + r.total_hours)
  }
  if (map.size === 0) return '—'
  let top = ''
  let max = 0
  map.forEach((h, p) => {
    if (h > max) {
      max = h
      top = p
    }
  })
  return top || '—'
}

export default async function TimesheetsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}) {
  const sp = await searchParams
  const taskParam = typeof sp['task'] === 'string' ? sp['task'] : null
  const projectParam = typeof sp['project'] === 'string' ? sp['project'] : null

  let rows: ErpTimesheetRow[] = []
  let fromIso = ''
  let toIso = ''

  try {
    const ctx = await requirePmContext()
    const week = currentJalaliWeek()
    fromIso = week.fromIso
    toIso = week.toIso
    rows = await listMyTimesheets(ctx, { fromIso, toIso })
  } catch (e) {
    return <PmErrorShell error={e} title={TITLE} description={DESC} />
  }

  const totalHours = Math.round(rows.reduce((s, r) => s + r.total_hours, 0) * 100) / 100
  const best = topProject(rows)

  const tableRows = rows.map((r) => ({
    name: r.name,
    date: r.start_date ? toJalali(r.start_date) : '—',
    project: r.parent_project || '—',
    hours: formatHours(r.total_hours),
    status: r.docstatus === 1 ? 'ثبت‌شده' : r.docstatus === 2 ? 'لغو‌شده' : 'پیش‌نویس',
    statusTone: r.docstatus === 1 ? ('success' as const) : r.docstatus === 2 ? ('danger' as const) : ('default' as const),
  }))

  return (
    <PageShell
      title={TITLE}
      description={DESC}
    >
      {/* سه StatTile */}
      <div className="grid gap-5 sm:grid-cols-3">
        <StatTile
          label="جمع ساعت هفته"
          value={formatHours(totalHours)}
          hint={`از ${fromIso} تا ${toIso}`}
        />
        <StatTile
          label="تعداد ردیف"
          value={formatCount(rows.length)}
          hint="Timesheet های ثبت‌شده"
        />
        <StatTile
          label="پروژه‌ی بیشترین ساعت"
          value={best}
          hint="پروژه‌ای که این هفته بیشترین ساعت روی آن ثبت کرده‌اید"
        />
      </div>

      {/* DataGrid + دکمه‌ی ثبت ساعت — client component */}
      <TimesheetsClient
        rows={tableRows}
        defaultTask={taskParam}
        defaultProject={projectParam}
        openDialog={!!(taskParam || projectParam)}
      />
    </PageShell>
  )
}
