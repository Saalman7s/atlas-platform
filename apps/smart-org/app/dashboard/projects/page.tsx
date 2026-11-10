// فهرست پروژه‌ها — SMO-M42 کارت ۶.
//
// شکل صفحه: `PageShell` + `StatTile` (قاعده‌ی ۰ ی docs/core/AGENT_TEMPLATE.md؛
// هیچ Toolbar دست‌ساز) و DataGrid ی `_components/projects-table.tsx`.
//
// قاعده‌ی «فقط عدد واقعی» ی `dashboard/overview`: هر چهار عدد یک `get_count` یا
// جمع واقعی روی ERPNext است با فیلتر `atlas_workspace_id`، نه عدد نمونه.
//
// `force-dynamic` مثل بقیه‌ی صفحه‌های این اپ ⇒ هیچ `revalidateTag`/کش tag دار
// (یافته‌ی §۵.۱ ی PLAN؛ کارت ۹ هم بر همین حساب می‌کند).
import { PageShell, StatTile } from '@atlas/ui'
import { requirePmContext } from '@/lib/pm/guard'
import { getProjectStats } from '@/lib/pm/projects'
import { NewProjectButton } from './_components/new-project-button'
import { PmErrorShell } from './_components/pm-error'
import { ProjectsTable } from './_components/projects-table'
import { formatCount, formatHours } from './_strings'

export const metadata = { title: 'پروژه‌ها' }
export const dynamic = 'force-dynamic'

const TITLE = 'پروژه‌ها'

export default async function ProjectsPage() {
  let canManage = false
  let stats: { open: number; completed: number; overdue: number; loggedHours: number }

  try {
    const ctx = await requirePmContext()
    canManage = ctx.canManage
    stats = await getProjectStats(ctx)
  } catch (e) {
    // ERP پایین، نقش بیننده، یا دسترسی ساخته‌نشده — هر سه پیام خودشان را دارند.
    return <PmErrorShell error={e} title={TITLE} description="پروژه‌های محیط کاری شما در ERP" />
  }

  return (
    <PageShell
      title={TITLE}
      description="پروژه‌های محیط کاری شما در ERP"
      actions={canManage ? <NewProjectButton /> : undefined}
    >
      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
        <StatTile label="پروژه‌های باز" value={formatCount(stats.open)} hint="وضعیت «باز» در ERP" />
        <StatTile
          label="انجام‌شده"
          value={formatCount(stats.completed)}
          hint="وضعیت «انجام‌شده»"
          tone="success"
        />
        <StatTile
          label="دیرکرد"
          value={formatCount(stats.overdue)}
          hint="باز، با مهلت گذشته"
          tone={stats.overdue > 0 ? 'danger' : 'default'}
        />
        <StatTile
          label="ساعت ثبت‌شده"
          value={formatHours(stats.loggedHours)}
          hint="جمع ساعت‌های ثبت‌شده‌ی همه‌ی پروژه‌ها"
        />
      </div>

      <ProjectsTable />
    </PageShell>
  )
}
